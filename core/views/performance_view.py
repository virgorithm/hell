from rest_framework import viewsets
from core.models import CDC, Performance
from core.serializers import PerformanceSerializer
from core.services.analytics_service import compute_performance_score

class PerformanceViewSet(viewsets.ModelViewSet):
    queryset = Performance.objects.all()
    serializer_class = PerformanceSerializer

    def list(self, request, *args, **kwargs):
        for cdc in CDC.objects.all():
            compute_performance_score(cdc)
        return super().list(request, *args, **kwargs)