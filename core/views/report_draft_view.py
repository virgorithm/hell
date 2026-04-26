from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.models import ReportDraft
from core.serializers import ReportDraftSerializer
from core.services.activity_log_service import ActivityLogService


class ReportDraftViewSet(viewsets.ModelViewSet):
    serializer_class = ReportDraftSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = ReportDraft.objects.select_related('cdc', 'cdc__barangay').filter(user=self.request.user)

        report_type = self.request.query_params.get('report_type')
        if report_type:
            queryset = queryset.filter(report_type=report_type)

        cdc = self.request.query_params.get('cdc')
        if cdc:
            queryset = queryset.filter(cdc_id=cdc)

        year = self.request.query_params.get('year')
        if year:
            queryset = queryset.filter(year=year)

        quarter = self.request.query_params.get('quarter')
        if quarter:
            queryset = queryset.filter(quarter=quarter)

        return queryset.order_by('-updated_at')

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        draft, created = ReportDraft.objects.update_or_create(
            user=request.user,
            cdc=validated['cdc'],
            report_type=validated['report_type'],
            quarter=validated['quarter'],
            year=validated['year'],
            defaults={
                'title': validated.get('title', ''),
                'payload': validated.get('payload', {}),
            },
        )

        ActivityLogService.log(
            request.user,
            'draft_saved',
            f"Saved a draft for {draft.get_report_type_display()} ({draft.cdc.name}, Q{draft.quarter} {draft.year}).",
            target_type='report_draft',
            target_id=draft.id,
            metadata={
                'report_type': draft.report_type,
                'cdc_name': draft.cdc.name,
                'quarter': draft.quarter,
                'year': draft.year,
                'created': created,
            },
        )

        response_serializer = self.get_serializer(draft)
        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def perform_destroy(self, instance):
        ActivityLogService.log(
            self.request.user,
            'draft_deleted',
            f"Deleted a draft for {instance.get_report_type_display()} ({instance.cdc.name}, Q{instance.quarter} {instance.year}).",
            target_type='report_draft',
            target_id=instance.id,
            metadata={
                'report_type': instance.report_type,
                'cdc_name': instance.cdc.name,
                'quarter': instance.quarter,
                'year': instance.year,
            },
        )
        instance.delete()
