"""
Application Configuration
"""

from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    # Application
    APP_NAME: str = "AEGIS-X"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    SECRET_KEY: str = "super_secret_key_change_in_production"
    
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://aegis_admin:secure_password_123@localhost:5432/aegis_db"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # MinIO / S3
    MINIO_ENDPOINT: str = "localhost:9000"
    MINIO_ACCESS_KEY: str = "minioadmin"
    MINIO_SECRET_KEY: str = "minioadmin123"
    MINIO_BUCKET: str = "aegis-satellite-data"
    MINIO_SECURE: bool = False
    
    # External APIs
    SENTINEL_HUB_CLIENT_ID: str = ""
    SENTINEL_HUB_CLIENT_SECRET: str = ""
    GOOGLE_EARTH_ENGINE_KEY: str = ""
    CSIDC_API_KEY: str = ""
    BHUIYA_API_KEY: str = ""
    
    # ML Model Server
    ML_SERVER_URL: str = "http://localhost:8001"
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:5174",
        "https://aegis-x.gov.in"
    ]
    
    # JWT
    JWT_SECRET_KEY: str = "jwt_secret_key_change_me"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # Rate Limiting
    RATE_LIMIT_PER_MINUTE: int = 100
    
    # Celery
    CELERY_BROKER_URL: str = "redis://localhost:6379/1"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/2"
    
    # Logging
    LOG_LEVEL: str = "INFO"
    
    # Detection thresholds
    VIOLATION_PROBABILITY_THRESHOLD: float = 0.7
    HIGH_RISK_SCORE_THRESHOLD: int = 70
    
    # Satellite imagery
    CLOUD_COVER_MAX: int = 20
    SENTINEL_RESOLUTION_M: int = 10
    
    # GNN parameters
    GNN_PREDICTION_HORIZON_DAYS: int = 90
    GNN_NEIGHBOR_RADIUS_M: int = 500

    # Email Configuration (Gmail)
    SMTP_SERVER: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""  # Set via .env (Gmail address)
    SMTP_PASSWORD: str = ""  # Set via .env (Gmail App Password)
    SMTP_FROM_EMAIL: str = ""  # Set via .env
    SMTP_FROM_NAME: str = "AEGIS-X Alert System"

    # Email Settings
    EMAIL_ENABLED: bool = True
    EMAIL_VERIFY_SSL: bool = True
    EMAIL_RETRY_COUNT: int = 3
    EMAIL_RETRY_DELAY: int = 5  # seconds

    # Default recipients for alerts
    DEFAULT_ADMIN_EMAILS: List[str] = []

    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
