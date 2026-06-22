from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import (
    TokenRefreshView,
    TokenVerifyView,
)
from .serializers import CustomTokenObtainPairView
from .views import GoogleLogin

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/leads/', include('leads.urls')),
    path('api/projects/', include('projects.urls')),

    # JWT Authentication
    path('api/token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/token/verify/', TokenVerifyView.as_view(), name='token_verify'),

    # Social & Auth
    path('api/auth/', include('dj_rest_auth.urls')),
    path('api/auth/registration/', include('dj_rest_auth.registration.urls')),
    path('api/auth/google/', GoogleLogin.as_view(), name='google_login'),
    path('api/auth/', include('accounts.urls')),
    path('api/payments/', include('payments.urls')),
]

# Customize admin site
admin.site.site_header = 'Uno Circle CRM'
admin.site.site_title = 'Uno Circle Admin'
admin.site.index_title = 'Lead Management'
