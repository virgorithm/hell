from core.models import ActivityLog


class ActivityLogService:
    @classmethod
    def log(cls, actor, action, summary, target_type='', target_id=None, metadata=None):
        ActivityLog.objects.create(
            actor=actor if getattr(actor, 'is_authenticated', False) else None,
            actor_role=getattr(actor, 'role', '') or '',
            action=action,
            summary=summary,
            target_type=target_type,
            target_id=target_id,
            metadata=metadata or {},
        )

    @classmethod
    def get_queryset_for_user(cls, user):
        queryset = ActivityLog.objects.select_related('actor')
        if getattr(user, 'role', '') in ['admin', 'staff']:
            return queryset
        return queryset.filter(actor=user)
