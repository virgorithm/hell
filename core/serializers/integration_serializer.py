"""
Serializers for Integration Models
Handles data serialization for BarangayPopulationMetrics, ChildrenGapAnalysis, 
SNPPlanningRecommendation, and other integration-related models.
"""
from rest_framework import serializers
from core.models import (
    BarangayPopulationMetrics,
    EnrollmentData,
    ChildrenGapAnalysis,
    SNPPlanningRecommendation,
    DataIntegrationLog,
)


class BarangayPopulationMetricsSerializer(serializers.ModelSerializer):
    barangay_name = serializers.CharField(source='barangay.name', read_only=True)
    total_children_0_5 = serializers.SerializerMethodField()
    total_school_age = serializers.SerializerMethodField()
    vulnerable_children = serializers.SerializerMethodField()
    
    def get_total_children_0_5(self, obj):
        return obj.total_children_0_5
    
    def get_total_school_age(self, obj):
        return obj.total_school_age_children
    
    def get_vulnerable_children(self, obj):
        return obj.vulnerable_children_count
    
    class Meta:
        model = BarangayPopulationMetrics
        fields = [
            'id', 'barangay', 'barangay_name', 'total_population',
            'children_0_2', 'children_3_5', 'children_6_12',
            'adolescents_13_17', 'adults_18_64', 'elderly_65_plus',
            'total_children_0_5', 'total_school_age',
            'male_population', 'female_population',
            'single_parent_households', 'families_below_poverty_line',
            'children_with_disabilities', 'working_children', 'vulnerable_children',
            'malnourished_children', 'normal_nutrition_children',
            'last_updated', 'data_quality_score',
        ]
        read_only_fields = [
            'id', 'last_updated', 'data_quality_score',
            'total_children_0_5', 'total_school_age', 'vulnerable_children'
        ]


class EnrollmentDataSerializer(serializers.ModelSerializer):
    barangay_name = serializers.CharField(source='barangay.name', read_only=True)
    total_enrolled_0_5 = serializers.SerializerMethodField()
    total_enrolled = serializers.SerializerMethodField()
    
    def get_total_enrolled_0_5(self, obj):
        return obj.total_enrolled_0_5
    
    def get_total_enrolled(self, obj):
        return obj.total_enrolled
    
    class Meta:
        model = EnrollmentData
        fields = [
            'id', 'barangay', 'barangay_name',
            'enrolled_0_2', 'enrolled_3_5', 'enrolled_6_12',
            'total_enrolled_0_5', 'total_enrolled',
            'daycare_enrollment', 'preschool_enrollment', 'school_enrollment',
            'feeding_program_enrollment', 'health_checkup_enrollment',
            'nutrition_program_enrollment', 'last_updated',
        ]
        read_only_fields = ['id', 'last_updated', 'total_enrolled_0_5', 'total_enrolled']


class ChildrenGapAnalysisSerializer(serializers.ModelSerializer):
    barangay_name = serializers.CharField(source='barangay.name', read_only=True)
    total_gap_0_5 = serializers.SerializerMethodField()
    total_gap_all_ages = serializers.SerializerMethodField()
    enrollment_rate_0_5 = serializers.SerializerMethodField()
    enrollment_rate_6_12 = serializers.SerializerMethodField()
    snp_service_gap_basis = serializers.SerializerMethodField()
    population_metrics = BarangayPopulationMetricsSerializer(read_only=True)
    enrollment_data = EnrollmentDataSerializer(read_only=True)
    
    def get_total_gap_0_5(self, obj):
        return obj.total_gap_0_5
    
    def get_total_gap_all_ages(self, obj):
        return obj.total_gap_all_ages
    
    def get_enrollment_rate_0_5(self, obj):
        return obj.enrollment_rate_0_5
    
    def get_enrollment_rate_6_12(self, obj):
        return obj.enrollment_rate_6_12

    def get_snp_service_gap_basis(self, obj):
        return obj.snp_service_gap_basis
    
    class Meta:
        model = ChildrenGapAnalysis
        fields = [
            'id', 'barangay', 'barangay_name',
            'population_metrics', 'enrollment_data',
            'gap_0_2', 'gap_3_5', 'gap_6_12',
            'total_gap_0_5', 'total_gap_all_ages',
            'enrollment_rate_0_5', 'enrollment_rate_6_12',
            'gap_daycare', 'gap_preschool', 'gap_school',
            'gap_health_services', 'gap_feeding_program',
            'vulnerable_children_unenrolled', 'working_children_unenrolled',
            'population_children_2_4',
            'public_cdc_enrollment_children_2_4',
            'public_cdc_gap_children_2_4',
            'snp_service_gap_basis',
            # Session-based capacity management fields (NEW)
            'enrolled_children_total',
            'cdc_capacity_per_session',
            'sessions_needed_for_enrolled',
            'cdc_has_service_gap',
            'last_calculated', 'calculation_method',
        ]
        read_only_fields = [
            'id', 'last_calculated',
            'total_gap_0_5', 'total_gap_all_ages',
            'enrollment_rate_0_5', 'enrollment_rate_6_12',
            'snp_service_gap_basis',
            # Session fields are calculated automatically
            'population_children_2_4',
            'public_cdc_enrollment_children_2_4',
            'public_cdc_gap_children_2_4',
            'enrolled_children_total',
            'cdc_capacity_per_session',
            'sessions_needed_for_enrolled',
            'cdc_has_service_gap',
        ]


class SNPPlanningRecommendationSerializer(serializers.ModelSerializer):
    barangay_name = serializers.CharField(source='barangay.name', read_only=True)
    gap_analysis = ChildrenGapAnalysisSerializer(read_only=True)
    total_budget_needed = serializers.SerializerMethodField()
    population_2_4 = serializers.SerializerMethodField()
    current_enrollment_2_4 = serializers.SerializerMethodField()
    gap_2_4 = serializers.SerializerMethodField()
    
    def get_total_budget_needed(self, obj):
        return float(obj.total_budget_needed)
    
    def get_population_2_4(self, obj):
        """Get population of children 2-4 from related gap analysis"""
        if obj.gap_analysis:
            return obj.gap_analysis.population_children_2_4
        return 0
    
    def get_current_enrollment_2_4(self, obj):
        """Get public CDC enrollment for children 2-4 from related gap analysis"""
        if obj.gap_analysis:
            return obj.gap_analysis.public_cdc_enrollment_children_2_4
        return 0
    
    def get_gap_2_4(self, obj):
        """Get public CDC gap for children 2-4 from related gap analysis"""
        if obj.gap_analysis:
            return obj.gap_analysis.public_cdc_gap_children_2_4
        return 0
    
    class Meta:
        model = SNPPlanningRecommendation
        fields = [
            'id', 'barangay', 'barangay_name', 'gap_analysis',
            'population_2_4', 'current_enrollment_2_4', 'gap_2_4',
            'recommended_snp_enrollment',
            'high_priority_children', 'medium_priority_children', 'general_enrollment_children',
            'recommended_sessions_per_week', 'recommended_hours_per_session',
            'recommended_volunteers',
            'estimated_budget_needed', 'recommended_snack_budget',
            'recommended_activity_materials_budget', 'total_budget_needed',
            'recommendation_rationale', 'status',
            'generated_on', 'last_updated',
        ]
        read_only_fields = [
            'id', 'generated_on', 'last_updated', 'total_budget_needed',
            'population_2_4', 'current_enrollment_2_4', 'gap_2_4'
        ]


class DataIntegrationLogSerializer(serializers.ModelSerializer):
    integration_type_display = serializers.CharField(source='get_integration_type_display', read_only=True)
    barangay_name = serializers.CharField(source='barangay.name', read_only=True, allow_null=True)
    
    class Meta:
        model = DataIntegrationLog
        fields = [
            'id', 'timestamp', 'integration_type', 'integration_type_display',
            'barangay', 'barangay_name', 'source_submission',
            'affected_records_count', 'status', 'message',
            'processing_time_ms',
        ]
        read_only_fields = [
            'id', 'timestamp', 'affected_records_count', 'status',
            'processing_time_ms', 'integration_type_display'
        ]


class BarangayIntegrationStatusSerializer(serializers.Serializer):
    """
    Comprehensive view of all integrated data for a single barangay.
    Combines population metrics, enrollment data, gaps, and SNP recommendations.
    """
    barangay_name = serializers.CharField()
    
    population_metrics = serializers.DictField(
        child=serializers.IntegerField(),
        help_text="Population breakdown by age groups"
    )
    
    enrollment = serializers.DictField(
        child=serializers.IntegerField(),
        help_text="Current enrollment by age groups"
    )
    
    gaps = serializers.DictField(
        help_text="Calculated gaps (unenrolled children)"
    )
    
    snp_plan = serializers.DictField(
        help_text="SNP planning recommendation details"
    )
