"""Self-registration endpoint for MeetTask's team-based onboarding.

Initial development flow: registered accounts may log in, but team membership
and approval permissions must be enforced by separate team endpoints.
Before public deployment, implement verified-email registration and abuse controls.
"""
from django.db import IntegrityError, transaction
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from .models import User
from .views import check_new_password, generate_username


class RegistrationThrottle(AnonRateThrottle):
    rate = '5/hour'


class RegistrationSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150, trim_whitespace=True)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError('Enter your full name.')
        return ' '.join(value.split())

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return value

    def validate(self, attrs):
        parts = attrs['name'].split(' ', 1)
        first, last = parts[0], (parts[1] if len(parts) > 1 else '')
        candidate = User(first_name=first, last_name=last, email=attrs['email'])
        check_new_password(attrs['password'], candidate)
        return attrs


class RegisterView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [RegistrationThrottle]

    def post(self, request):
        serializer = RegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        first, *rest = data['name'].split(' ', 1)
        last = rest[0] if rest else ''
        try:
            with transaction.atomic():
                if User.objects.filter(email__iexact=data['email']).exists():
                    raise serializers.ValidationError({'email': 'An account with this email already exists.'})
                user = User.objects.create_user(
                    username=generate_username(first, last),
                    email=data['email'], first_name=first, last_name=last,
                    password=data['password'], role='EMPLOYEE',
                    must_change_password=False,
                )
        except IntegrityError:
            raise serializers.ValidationError('Registration could not be completed. Please try again.')
        return Response({'detail': 'Account created. Please sign in.'}, status=status.HTTP_201_CREATED)
