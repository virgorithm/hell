from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.db.models import Q
from core.models import Report
from core.report_definitions import get_quarterly_report_definition
from core.serializers import ReportSerializer
from core.services.activity_log_service import ActivityLogService
from core.services.report_file_service import ReportFileService

class ReportViewSet(viewsets.ModelViewSet):
    queryset = Report.objects.all()
    serializer_class = ReportSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def _ensure_role_allowed(self, allowed_roles, message):
        if self.request.user.role not in allowed_roles:
            raise PermissionDenied(message)

    def get_queryset(self):
        queryset = Report.objects.select_related('cdc', 'cdc__barangay', 'submitted_by').order_by('-submitted_on')
        user = self.request.user

        if user.role == 'cdw':
            queryset = queryset.filter(submitted_by=user)

        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(summary__icontains=search)
                | Q(cdc__name__icontains=search)
                | Q(cdc__barangay__name__icontains=search)
                | Q(submitted_by__username__icontains=search)
            )

        report_type = self.request.query_params.get('report_type')
        if report_type:
            queryset = queryset.filter(report_type=report_type)

        cdc = self.request.query_params.get('cdc')
        if cdc:
            if str(cdc).isdigit():
                queryset = queryset.filter(cdc_id=cdc)
            else:
                queryset = queryset.filter(cdc__name__icontains=cdc)

        barangay = self.request.query_params.get('barangay')
        if barangay:
            if str(barangay).isdigit():
                queryset = queryset.filter(cdc__barangay_id=barangay)
            else:
                queryset = queryset.filter(cdc__barangay__name__icontains=barangay)

        year = self.request.query_params.get('year')
        if year:
            queryset = queryset.filter(year=year)

        quarter = self.request.query_params.get('quarter')
        if quarter:
            queryset = queryset.filter(quarter=quarter)

        status_filter = self.request.query_params.get('status')
        if status_filter == 'complete':
            queryset = queryset.filter(is_complete=True)
        elif status_filter == 'incomplete':
            queryset = queryset.filter(is_complete=False)
        elif status_filter == 'on_time':
            queryset = queryset.filter(is_on_time=True)
        elif status_filter == 'late':
            queryset = queryset.filter(is_on_time=False)

        return queryset

    def _log_report_activity(self, action, report):
        ActivityLogService.log(
            self.request.user,
            action,
            f"{report.get_report_type_display()} for {report.cdc.name} (Q{report.quarter} {report.year}) was {action.replace('_', ' ')}.",
            target_type='report',
            target_id=report.id,
            metadata={
                'report_type': report.report_type,
                'cdc_name': report.cdc.name,
                'quarter': report.quarter,
                'year': report.year,
            },
        )

    def perform_create(self, serializer):
        user = self.request.user
        self._ensure_role_allowed(
            ['cdw', 'admin'],
            'Only assigned CDWs or administrators can submit reports.',
        )
        cdc = serializer.validated_data['cdc']

        if user.role == 'cdw' and cdc.assigned_cdw_id != user.id:
            raise PermissionDenied('You can only submit reports for your assigned CDC.')

        report_type = serializer.validated_data.get('report_type', 'form6')
        title = serializer.validated_data.get('title')
        summary = serializer.validated_data.get('summary')

        if not title:
            quarterly_definition = get_quarterly_report_definition(report_type)
            if report_type == 'form6':
                title = 'CDW Profile Report'
            elif report_type == 'form7':
                title = 'CDC Profile Form'
            elif quarterly_definition:
                title = quarterly_definition['label']
            else:
                title = 'Submitted Report'

        if not summary and get_quarterly_report_definition(report_type):
            summary = f'{title} was submitted to CSWDO for Q{serializer.validated_data.get("quarter")} {serializer.validated_data.get("year")}.'

        report = serializer.save(submitted_by=user, title=title, summary=summary or '')

        if get_quarterly_report_definition(report.report_type):
            ReportFileService.attach_generated_report_file(report)
            report.save(update_fields=['attachment', 'pdf_attachment'])
        self._log_report_activity('report_submitted', report)

    def perform_update(self, serializer):
        self._ensure_role_allowed(
            ['admin'],
            'Only administrators can edit submitted reports.',
        )
        report = serializer.save()
        if get_quarterly_report_definition(report.report_type):
            ReportFileService.attach_generated_report_file(report)
            report.save(update_fields=['attachment', 'pdf_attachment'])
        self._log_report_activity('report_updated', report)

    def perform_destroy(self, instance):
        self._ensure_role_allowed(
            ['admin'],
            'Only administrators can delete submitted reports.',
        )
        self._log_report_activity('report_deleted', instance)
        instance.delete()
