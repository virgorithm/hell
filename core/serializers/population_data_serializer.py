from rest_framework import serializers
from core.models import PopulationDataSubmission
import json

class PopulationDataSubmissionSerializer(serializers.ModelSerializer):
    submitted_by_name = serializers.CharField(source='submitted_by.get_full_name', read_only=True)
    submitted_by_role = serializers.CharField(source='submitted_by.role', read_only=True)
    processed_by_planning_name = serializers.CharField(source='processed_by_planning.get_full_name', read_only=True, allow_null=True)
    sent_to_cswdo_by_name = serializers.CharField(source='sent_to_cswdo_by.get_full_name', read_only=True, allow_null=True)

    class Meta:
        model = PopulationDataSubmission
        fields = [
            'id', 'submitted_by', 'submitted_by_name', 'submitted_by_role',
            'submitted_on', 'title', 'description', 'data_file', 'data_payload',
            'status', 'status_updated_on', 'processed_by_planning',
            'processed_by_planning_name', 'processed_on', 'sent_to_cswdo_by',
            'sent_to_cswdo_by_name', 'sent_to_cswdo_on', 'received_by_cswdo_on',
            'analysis_results', 'total_population', 'age_distribution',
            'gender_distribution', 'barangay_breakdown', 'total_records', 'data_sources'
        ]
        read_only_fields = ['submitted_by', 'submitted_on', 'status_updated_on', 'received_by_cswdo_on']

    def validate_data_file(self, value):
        if not value:
            raise serializers.ValidationError('A population data file is required.')

        allowed_extensions = ('.csv', '.xlsx', '.xls')
        lower_name = value.name.lower()
        if not lower_name.endswith(allowed_extensions):
            raise serializers.ValidationError('Only CSV or Excel files are allowed.')

        max_size = 10 * 1024 * 1024
        if value.size > max_size:
            raise serializers.ValidationError('File size must not exceed 10MB.')

        return value

    def validate_data_payload(self, value):
        if isinstance(value, str):
            try:
                value = json.loads(value)
            except json.JSONDecodeError as exc:
                raise serializers.ValidationError('Invalid upload metadata format.') from exc

        if not isinstance(value, dict):
            raise serializers.ValidationError('Upload metadata must be a valid object.')

        return value

    def create(self, validated_data):
        validated_data['submitted_by'] = self.context['request'].user
        return super().create(validated_data)
