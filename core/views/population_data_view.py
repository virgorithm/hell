from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from core.models import PopulationDataSubmission
from core.serializers.population_data_serializer import PopulationDataSubmissionSerializer
from core.services.population_analytics_service import PopulationAnalyticsService
from core.services.data_integration_service import DataIntegrationService

class PopulationDataViewSet(viewsets.ModelViewSet):
    serializer_class = PopulationDataSubmissionSerializer
    permission_classes = [IsAuthenticated]
    queryset = PopulationDataSubmission.objects.all()  # Required for DRF router basename generation

    def get_queryset(self):
        user = self.request.user
        if user.role == 'cho':
            # CHO can only see their own submissions
            return PopulationDataSubmission.objects.filter(submitted_by=user)
        elif user.role == 'planning':
            # City Planning can see all submissions that haven't been sent to CSWDO yet
            return PopulationDataSubmission.objects.filter(status__in=['submitted', 'received'])
        elif user.role in ['admin', 'staff']:
            # CSWDO can see everything
            return PopulationDataSubmission.objects.all()
        return PopulationDataSubmission.objects.none()

    def create(self, request, *args, **kwargs):
        if request.user.role != 'cho':
            return Response(
                {'error': 'Only CHO users can submit new population data files.'},
                status=status.HTTP_403_FORBIDDEN
            )
        return super().create(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        return Response(
            {'error': 'Population submissions cannot be edited after upload.'},
            status=status.HTTP_405_METHOD_NOT_ALLOWED
        )

    def partial_update(self, request, *args, **kwargs):
        return Response(
            {'error': 'Population submissions cannot be edited after upload.'},
            status=status.HTTP_405_METHOD_NOT_ALLOWED
        )

    def destroy(self, request, *args, **kwargs):
        if request.user.role != 'admin':
            return Response(
                {'error': 'Only administrators can delete population submissions.'},
                status=status.HTTP_403_FORBIDDEN
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=False, methods=['post'])
    def preview_upload(self, request):
        """Preview an uploaded population file before it is submitted"""
        if request.user.role != 'cho':
            return Response({'error': 'Only CHO users can preview upload files.'}, status=status.HTTP_403_FORBIDDEN)
        uploaded_file = request.FILES.get('data_file')
        if not uploaded_file:
            return Response({'error': 'No file was provided for preview.'}, status=status.HTTP_400_BAD_REQUEST)

        preview = PopulationAnalyticsService.preview_upload_file(uploaded_file)
        if not preview.get('valid'):
            return Response(preview, status=status.HTTP_400_BAD_REQUEST)

        return Response(preview, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'])
    def mark_received(self, request, pk=None):
        """City Planning marks a submission as received"""
        if request.user.role != 'planning':
            return Response({'error': 'Only City Planning can perform this action'},
                          status=status.HTTP_403_FORBIDDEN)

        submission = self.get_object()
        if submission.status != 'submitted':
            return Response({'error': 'Submission is not in submitted status'},
                          status=status.HTTP_400_BAD_REQUEST)

        submission.status = 'received'
        submission.processed_by_planning = request.user
        submission.processed_on = timezone.now()
        submission.save()

        serializer = self.get_serializer(submission)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def send_to_cswdo(self, request, pk=None):
        """City Planning sends submission to CSWDO"""
        if request.user.role != 'planning':
            return Response({'error': 'Only City Planning can perform this action'},
                          status=status.HTTP_403_FORBIDDEN)

        submission = self.get_object()
        if submission.status not in ['submitted', 'received']:
            return Response({'error': 'Submission must be received first'},
                          status=status.HTTP_400_BAD_REQUEST)

        submission.status = 'sent_to_cswdo'
        submission.sent_to_cswdo_by = request.user
        submission.sent_to_cswdo_on = timezone.now()
        submission.save()

        serializer = self.get_serializer(submission)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def mark_received_by_cswdo(self, request, pk=None):
        """CSWDO marks submission as received and performs automatic analysis and integration"""
        if request.user.role not in ['admin', 'staff']:
            return Response({'error': 'Only CSWDO can perform this action'},
                          status=status.HTTP_403_FORBIDDEN)

        submission = self.get_object()
        if submission.status != 'sent_to_cswdo':
            return Response({'error': 'Submission must be sent to CSWDO first'},
                          status=status.HTTP_400_BAD_REQUEST)

        submission.status = 'received_by_cswdo'
        submission.received_by_cswdo_on = timezone.now()
        submission.save()

        # Step 1: Perform automatic analysis
        analysis_success = PopulationAnalyticsService.perform_analysis(submission.id)

        # Step 2: Trigger data integration across all departments
        # This cascades the population data to barangay metrics, enrollment gap analysis,
        # and SNP planning recommendations
        integration_result = DataIntegrationService.process_population_submission(submission.id)

        # Prepare response
        response_data = self.get_serializer(submission).data
        response_data['analysis_status'] = 'completed' if analysis_success else 'failed'
        response_data['integration_result'] = integration_result

        if not analysis_success:
            return Response({
                'warning': 'Data received and integrated, but analysis had issues.',
                'data': response_data
            }, status=status.HTTP_207_MULTI_STATUS)

        return Response({
            'message': 'Population data successfully integrated across all departments',
            'data': response_data
        }, status=status.HTTP_200_OK)
