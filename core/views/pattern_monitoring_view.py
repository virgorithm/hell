from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.services.pattern_monitoring_service import PatternMonitoringService


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def pattern_monitoring_report(request):
    if request.user.role not in ['admin', 'staff']:
        return Response({'error': 'Only CSWDO users can access pattern monitoring.'}, status=403)

    return Response(PatternMonitoringService.generate_monitoring_report())
