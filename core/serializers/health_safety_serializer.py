from rest_framework import serializers

from core.models import ChildHealthRecord, ChildProtectionRecord, EmergencyReadiness, SafetyIncident


class ChildHealthRecordSerializer(serializers.ModelSerializer):
    cdc_name = serializers.CharField(source='cdc.name', read_only=True)
    child_name = serializers.CharField(source='child.name', read_only=True)
    recorded_by_name = serializers.CharField(source='recorded_by.username', read_only=True)

    class Meta:
        model = ChildHealthRecord
        fields = '__all__'
        read_only_fields = ('recorded_by', 'created_at', 'updated_at')


class EmergencyReadinessSerializer(serializers.ModelSerializer):
    cdc_name = serializers.CharField(source='cdc.name', read_only=True)
    assessed_by_name = serializers.CharField(source='assessed_by.username', read_only=True)

    class Meta:
        model = EmergencyReadiness
        fields = '__all__'
        read_only_fields = ('assessed_by', 'created_at', 'updated_at')


class SafetyIncidentSerializer(serializers.ModelSerializer):
    cdc_name = serializers.CharField(source='cdc.name', read_only=True)
    child_name = serializers.CharField(source='child.name', read_only=True)
    reported_by_name = serializers.CharField(source='reported_by.username', read_only=True)

    class Meta:
        model = SafetyIncident
        fields = '__all__'
        read_only_fields = ('reported_by', 'created_at', 'updated_at')


class ChildProtectionRecordSerializer(serializers.ModelSerializer):
    cdc_name = serializers.CharField(source='cdc.name', read_only=True)
    reviewed_by_name = serializers.CharField(source='reviewed_by.username', read_only=True)

    class Meta:
        model = ChildProtectionRecord
        fields = '__all__'
        read_only_fields = ('reviewed_by', 'created_at', 'updated_at')
