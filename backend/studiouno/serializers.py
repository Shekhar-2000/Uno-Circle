from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        # Add custom claims
        token['is_staff'] = user.is_staff
        token['name'] = user.get_full_name() or user.username
        # Add team role if user has a TeamMember profile
        try:
            token['team_role'] = user.team_profile.role
        except Exception:
            token['team_role'] = ''  # clients have no TeamMember row
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data['is_staff'] = self.user.is_staff
        data['name'] = self.user.get_full_name() or self.user.username
        # Add team role to response body so frontend can store it
        try:
            data['team_role'] = self.user.team_profile.role
        except Exception:
            data['team_role'] = ''  # clients have no TeamMember row
        return data

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
