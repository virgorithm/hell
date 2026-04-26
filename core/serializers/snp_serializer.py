from django.db.models import Sum
from rest_framework import serializers
from core.models import SNP, CDC

class SNPSerializer(serializers.ModelSerializer):
    barangay_name = serializers.CharField(source='barangay.name', read_only=True)
    barangay_population = serializers.IntegerField(source='barangay.population_children_2_4', read_only=True)
    current_enrollment = serializers.SerializerMethodField()
    remaining_children = serializers.SerializerMethodField()
    public_cdc_gap_basis = serializers.SerializerMethodField()
    planning_note = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()
    deleted_at = serializers.DateTimeField(read_only=True)
    is_active = serializers.BooleanField(read_only=True)

    class Meta:
        model = SNP
        fields = '__all__'

    def get_current_enrollment(self, obj):
        enrollment = CDC.objects.filter(barangay=obj.barangay).aggregate(total=Sum('current_enrollment'))
        return enrollment.get('total') or 0

    def get_status(self, obj):
        return 'Active' if obj.is_active else 'Archived'

    def get_remaining_children(self, obj):
        population = obj.barangay.population_children_2_4 or 0
        enrolled = self.get_current_enrollment(obj)
        if obj.estimated_unenrolled_children is not None:
            return obj.estimated_unenrolled_children
        return max(population - enrolled, 0)

    def get_public_cdc_gap_basis(self, obj):
        return self.get_remaining_children(obj)

    def get_planning_note(self, obj):
        return (
            'This gap compares barangay population ages 2-4 with public CDC enrollment only. '
            'Some children in the gap may already be enrolled in private institutions.'
        )
