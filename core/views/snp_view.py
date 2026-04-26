from django.utils import timezone
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from core.models import SNP
from core.serializers import SNPSerializer
from rest_framework.decorators import action
from rest_framework.response import Response

class SNPViewSet(viewsets.ModelViewSet):
    queryset = SNP.objects.all()
    serializer_class = SNPSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return SNP.objects.filter(is_active=True)

    def _ensure_admin(self, request):
        if request.user.role != 'admin':
            return Response(
                {'error': 'Only administrators can manage SNP records.'},
                status=403
            )
        return None

    def create(self, request, *args, **kwargs):
        admin_error = self._ensure_admin(request)
        if admin_error:
            return admin_error
        return super().create(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        admin_error = self._ensure_admin(request)
        if admin_error:
            return admin_error
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        admin_error = self._ensure_admin(request)
        if admin_error:
            return admin_error
        return super().partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        admin_error = self._ensure_admin(request)
        if admin_error:
            return admin_error
        instance = self.get_object()
        instance.is_active = False
        instance.deleted_at = timezone.now()
        instance.save(update_fields=['is_active', 'deleted_at'])
        return Response(status=204)

    @action(detail=False, methods=['get'])
    def history(self, request):
        queryset = SNP.objects.filter(is_active=False)
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
