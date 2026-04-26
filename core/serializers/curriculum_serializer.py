from rest_framework import serializers

from core.models import ChildAssessmentRecord, CurriculumPlan, StaffSchedule


class CurriculumPlanSerializer(serializers.ModelSerializer):
    cdc_name = serializers.CharField(source='cdc.name', read_only=True)
    recorded_by_name = serializers.CharField(source='recorded_by.username', read_only=True)

    class Meta:
        model = CurriculumPlan
        fields = '__all__'
        read_only_fields = ('recorded_by', 'created_at', 'updated_at')


class ChildAssessmentRecordSerializer(serializers.ModelSerializer):
    cdc_name = serializers.CharField(source='cdc.name', read_only=True)
    child_name = serializers.CharField(source='child.name', read_only=True)
    assessed_by_name = serializers.CharField(source='assessed_by.username', read_only=True)

    class Meta:
        model = ChildAssessmentRecord
        fields = '__all__'
        read_only_fields = ('assessed_by', 'created_at', 'updated_at')

    def validate(self, attrs):
        child = attrs.get('child') or getattr(self.instance, 'child', None)
        cdc = attrs.get('cdc') or getattr(self.instance, 'cdc', None)

        if child and cdc and child.cdc_id != cdc.id:
            raise serializers.ValidationError({
                'child': 'Selected child does not belong to this CDC.',
            })

        return attrs


class StaffScheduleSerializer(serializers.ModelSerializer):
    cdc_name = serializers.CharField(source='cdc.name', read_only=True)
    recorded_by_name = serializers.CharField(source='recorded_by.username', read_only=True)
    ratio_summary = serializers.SerializerMethodField()

    class Meta:
        model = StaffSchedule
        fields = '__all__'
        read_only_fields = ('recorded_by', 'created_at', 'updated_at', 'ratio_summary')

    def get_ratio_summary(self, obj):
        children_per_teacher = None
        if obj.teacher_count > 0:
            children_per_teacher = round(obj.cdc.current_enrollment / obj.teacher_count, 1)

        ratio_compliant = False
        if obj.cdc.current_enrollment == 0:
            ratio_compliant = True
        elif obj.teacher_count > 0 and obj.cdc.current_enrollment <= obj.teacher_count * 10:
            ratio_compliant = True
        elif obj.teacher_count > 0 and obj.assistant_count > 0 and obj.cdc.current_enrollment <= obj.teacher_count * 25:
            ratio_compliant = True

        return {
            'children_per_teacher': children_per_teacher,
            'ratio_compliant': ratio_compliant,
        }
