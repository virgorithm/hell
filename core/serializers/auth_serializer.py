from django.contrib.auth import get_user_model
from rest_framework import serializers
from core.models import Barangay

User = get_user_model()


class BarangaySerializer(serializers.ModelSerializer):
    class Meta:
        model = Barangay
        fields = ('id', 'name')


class UserProfileSerializer(serializers.ModelSerializer):
    profile_picture_url = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = (
            'id', 'username', 'first_name', 'last_name', 'email', 'role',
            'profile_picture', 'profile_picture_url', 'bio', 'phone_number', 
            'date_of_birth', 'address', 'emergency_contact_name', 
            'emergency_contact_number', 'department', 'position', 'employee_id'
        )
        read_only_fields = ('id', 'username', 'role')
    
    def get_profile_picture_url(self, obj):
        if obj.profile_picture:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.profile_picture.url)
        return None


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, min_length=8)
    barangay_id = serializers.IntegerField(required=False, write_only=True)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'role', 'password', 'confirm_password', 'barangay_id')

    def validate_role(self, value):
        if value == 'admin':
            raise serializers.ValidationError('Main admin accounts cannot be created from the public registration form.')
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})

        # For CDW role, barangay_id is required
        if attrs.get('role') == 'cdw' and not attrs.get('barangay_id'):
            raise serializers.ValidationError({'barangay_id': 'Barangay selection is required for CDW role.'})

        return attrs

    def create(self, validated_data):
        barangay_id = validated_data.pop('barangay_id', None)
        validated_data.pop('confirm_password')
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()

        # If CDW and barangay specified, create CDC assignment
        if user.role == 'cdw' and barangay_id:
            try:
                barangay = Barangay.objects.get(id=barangay_id)
                # Create a CDC for this barangay and assign the CDW
                from core.models import CDC
                cdc, created = CDC.objects.get_or_create(
                    barangay=barangay,
                    defaults={'name': f'CDC - {barangay.name}', 'max_capacity': 50, 'current_enrollment': 0, 'latitude': 0, 'longitude': 0}
                )
                cdc.assigned_cdw = user
                cdc.save()
            except Barangay.DoesNotExist:
                raise serializers.ValidationError({'barangay_id': 'Invalid barangay selected.'})

        return user
