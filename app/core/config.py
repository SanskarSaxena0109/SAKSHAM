from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings with email configuration"""
    
    # SMTP Configuration
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""  # Optional - set via .env
    SMTP_PASSWORD: str = ""  # Optional - set via .env
    SMTP_TLS: bool = True
    SMTP_SSL: bool = False
    
    # Email Settings
    DEFAULT_FROM_EMAIL: str = "noreply@example.com"  # Optional - set via .env
    DEFAULT_FROM_NAME: str = "AEGIS-X Alert System"
    
    # Application Settings
    APP_BASE_URL: str = "http://localhost:5173"
    APP_NAME: str = "AEGIS-X"
    
    # Email Retry Configuration
    EMAIL_MAX_RETRIES: int = 2
    EMAIL_RETRY_DELAY: int = 5  # seconds
    
    class Config:
        env_file = ".env"
        case_sensitive = True
        # Don't fail if .env doesn't exist
        env_file_encoding = 'utf-8'


settings = Settings()
