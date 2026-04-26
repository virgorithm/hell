from typing import Any, Dict, List

from django.utils import timezone

from core.models import CDC, FeedingProgram, Notification, PopulationDataSubmission, Report
from core.services.feeding_program_service import FeedingProgramService


class NotificationService:
    @classmethod
    def sync_user_notifications(cls, user) -> None:
        generated = cls._build_generated_notifications(user)
        active_keys = set()

        for item in generated:
            source_key = item['source_key']
            active_keys.add(source_key)
            notification, created = Notification.objects.get_or_create(
                user=user,
                source_key=source_key,
                defaults={
                    'title': item['title'],
                    'message': item['message'],
                    'priority': item['priority'],
                    'category': item['category'],
                    'link': item['link'],
                    'is_active': True,
                },
            )

            changed = False
            for field in ['title', 'message', 'priority', 'category', 'link']:
                if getattr(notification, field) != item[field]:
                    setattr(notification, field, item[field])
                    changed = True
            if not notification.is_active:
                notification.is_active = True
                changed = True
            if changed:
                notification.save()

        Notification.objects.filter(user=user, is_active=True).exclude(source_key__in=active_keys).update(is_active=False)

    @classmethod
    def get_notification_summary(cls, user) -> Dict[str, Any]:
        cls.sync_user_notifications(user)
        queryset = Notification.objects.filter(user=user, is_active=True).order_by('is_read', '-created_at')
        return {
            'total': queryset.count(),
            'unread_count': queryset.filter(is_read=False).count(),
            'notifications': list(queryset[:8].values(
                'id', 'title', 'message', 'priority', 'category', 'link', 'is_read', 'is_active', 'read_at', 'created_at'
            )),
        }

    @classmethod
    def get_notification_list(cls, user, status_filter: str = 'all', category: str = ''):
        cls.sync_user_notifications(user)
        queryset = Notification.objects.filter(user=user).order_by('is_read', '-created_at')

        if status_filter == 'unread':
            queryset = queryset.filter(is_read=False, is_active=True)
        elif status_filter == 'read':
            queryset = queryset.filter(is_read=True)
        elif status_filter == 'active':
            queryset = queryset.filter(is_active=True)

        if category:
            queryset = queryset.filter(category=category)

        return queryset

    @classmethod
    def mark_read(cls, notification: Notification) -> Notification:
        notification.is_read = True
        notification.read_at = timezone.now()
        notification.save(update_fields=['is_read', 'read_at'])
        return notification

    @classmethod
    def mark_unread(cls, notification: Notification) -> Notification:
        notification.is_read = False
        notification.read_at = None
        notification.save(update_fields=['is_read', 'read_at'])
        return notification

    @classmethod
    def mark_all_read(cls, user) -> int:
        return Notification.objects.filter(user=user, is_read=False).update(is_read=True, read_at=timezone.now())

    @classmethod
    def _build_notification(cls, source_key: str, title: str, message: str, priority: str, category: str, link: str) -> Dict[str, Any]:
        return {
            'source_key': source_key,
            'title': title,
            'message': message,
            'priority': priority,
            'category': category,
            'link': link,
        }

    @classmethod
    def _build_generated_notifications(cls, user) -> List[Dict[str, Any]]:
        if user.role in ['admin', 'staff']:
            return cls._get_cswdo_notifications()
        if user.role == 'planning':
            return cls._get_planning_notifications()
        if user.role == 'cho':
            return cls._get_cho_notifications(user)
        if user.role == 'cdw':
            return cls._get_cdw_notifications(user)
        return []

    @classmethod
    def _get_cswdo_notifications(cls) -> List[Dict[str, Any]]:
        notifications = []

        pending_population = PopulationDataSubmission.objects.filter(status='sent_to_cswdo').count()
        if pending_population:
            notifications.append(cls._build_notification(
                'cswdo_population_waiting',
                'Population Files Waiting',
                f'{pending_population} population file(s) are waiting for CSWDO receiving action.',
                'high',
                'population',
                '/admin/population-data',
            ))

        pending_accreditation = CDC.objects.filter(accreditation_status__in=['pending', 'under_review', 'expired']).count()
        if pending_accreditation:
            notifications.append(cls._build_notification(
                'cswdo_accreditation_queue',
                'Accreditation Queue',
                f'{pending_accreditation} CDC accreditation case(s) need review.',
                'high',
                'accreditation',
                '/admin/accreditation',
            ))

        feeding_summary = FeedingProgramService().get_monitoring_summary()
        if feeding_summary['summary']['total_missed_days'] > 0:
            notifications.append(cls._build_notification(
                'cswdo_missed_feeding_days',
                'Missed Feeding Days',
                f"{feeding_summary['summary']['total_missed_days']} feeding day(s) were missed across active programs.",
                'high',
                'feeding',
                '/admin/regular-programs',
            ))

        if feeding_summary['watchlist']:
            notifications.append(cls._build_notification(
                'cswdo_feeding_watchlist',
                'Feeding Watchlist',
                f"{len(feeding_summary['watchlist'])} feeding program(s) need attention or are nearing completion.",
                'medium',
                'feeding',
                '/admin/regular-programs',
            ))

        recent_reports = Report.objects.order_by('-submitted_on')[:3]
        if recent_reports:
            notifications.append(cls._build_notification(
                'cswdo_recent_reports',
                'Recent Report Activity',
                f'{recent_reports.count()} recent report submission(s) were recorded.',
                'low',
                'reports',
                '/admin/reports',
            ))

        return notifications

    @classmethod
    def _get_planning_notifications(cls) -> List[Dict[str, Any]]:
        notifications = []

        submitted = PopulationDataSubmission.objects.filter(status='submitted').count()
        if submitted:
            notifications.append(cls._build_notification(
                'planning_submitted_population',
                'New CHO Uploads',
                f'{submitted} submitted population file(s) are waiting for Planning review.',
                'high',
                'population',
                '/planning',
            ))

        received = PopulationDataSubmission.objects.filter(status='received').count()
        if received:
            notifications.append(cls._build_notification(
                'planning_ready_to_send',
                'Ready to Send to CSWDO',
                f'{received} reviewed population file(s) can now be forwarded to CSWDO.',
                'medium',
                'population',
                '/planning',
            ))

        return notifications

    @classmethod
    def _get_cho_notifications(cls, user) -> List[Dict[str, Any]]:
        notifications = []

        own_uploads = PopulationDataSubmission.objects.filter(submitted_by=user).order_by('-submitted_on')
        pending_review = own_uploads.filter(status='submitted').count()
        if pending_review:
            notifications.append(cls._build_notification(
                'cho_pending_review',
                'Uploads Pending Review',
                f'{pending_review} of your submitted file(s) are still waiting for Planning review.',
                'medium',
                'population',
                '/cho',
            ))

        forwarded = own_uploads.filter(status__in=['sent_to_cswdo', 'received_by_cswdo']).count()
        if forwarded:
            notifications.append(cls._build_notification(
                'cho_forwarded_uploads',
                'Uploads Forwarded',
                f'{forwarded} of your file(s) already moved forward in the workflow.',
                'low',
                'population',
                '/cho',
            ))

        return notifications

    @classmethod
    def _get_cdw_notifications(cls, user) -> List[Dict[str, Any]]:
        notifications = []

        assigned_cdcs = CDC.objects.filter(assigned_cdw=user)
        if not assigned_cdcs.exists():
            notifications.append(cls._build_notification(
                'cdw_missing_assignment',
                'No Assigned CDC',
                'Your account does not yet have an assigned CDC. Contact the administrator.',
                'high',
                'assignment',
                '/cdw/profile',
            ))
            return notifications

        assigned_ids = list(assigned_cdcs.values_list('id', flat=True))
        assigned_names = list(assigned_cdcs.values_list('name', flat=True))

        under_review = assigned_cdcs.filter(accreditation_status__in=['pending', 'under_review', 'expired']).count()
        if under_review:
            notifications.append(cls._build_notification(
                'cdw_accreditation_followup',
                'Accreditation Follow-up',
                f'{under_review} assigned CDC record(s) need accreditation follow-up.',
                'medium',
                'accreditation',
                '/cdw/accreditation',
            ))

        if FeedingProgram.objects.filter(cdc_id__in=assigned_ids).exists():
            feeding_summary = FeedingProgramService().get_monitoring_summary()
            own_watchlist = [item for item in feeding_summary['watchlist'] if item['cdc_name'] in assigned_names]
            if own_watchlist:
                notifications.append(cls._build_notification(
                    'cdw_feeding_alert',
                    'Feeding Program Alert',
                    f'{len(own_watchlist)} of your feeding program(s) need attention.',
                    'high',
                    'feeding',
                    '/cdw/regular-programs',
                ))

        recent_reports = Report.objects.filter(submitted_by=user).count()
        notifications.append(cls._build_notification(
            'cdw_report_history',
            'Report History',
            f'You have {recent_reports} submitted report file(s) in your account.',
            'low',
            'reports',
            '/cdw/reports',
        ))

        return notifications
