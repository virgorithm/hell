from rest_framework import serializers

from core.models import Child


class ChildSerializer(serializers.ModelSerializer):
    cdc_name = serializers.CharField(source='cdc.name', read_only=True)

    class Meta:
        model = Child
        fields = '__all__'
