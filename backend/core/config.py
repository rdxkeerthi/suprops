"""
Application configuration using Pydantic Settings
Loads from environment variables with validation
"""
from pydantic_settings import BaseSettings
from pydantic import Field, validator
from typing import List, Optional
import os
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings with environment variable support"""
    
    # ============================================
    # Application Settings
    # ============================================
    APP_NAME: str = "AgentCore MSP"
    ENVIRONMENT: str = Field(default="development", env="ENVIRONMENT")
    DEBUG: bool = Field(default=True, env="DEBUG")
    LOG_LEVEL: str = Field(default="INFO", env="LOG_LEVEL")
    API_VERSION: str = Field(default="v1", env="API_VERSION")
    
    # ============================================
    # Database Configuration
    # ============================================
    DATABASE_URL: str = Field(..., env="DATABASE_URL")
    DB_POOL_SIZE: int = Field(default=20, env="DB_POOL_SIZE")
    DB_MAX_OVERFLOW: int = Field(default=10, env="DB_MAX_OVERFLOW")
    DB_POOL_TIMEOUT: int = Field(default=30, env="DB_POOL_TIMEOUT")
    
    # ============================================
    # Redis Configuration
    # ============================================
    REDIS_URL: str = Field(..., env="REDIS_URL")
    REDIS_CACHE_TTL: int = Field(default=300, env="REDIS_CACHE_TTL")
    
    # ============================================
    # Kafka Configuration
    # ============================================
    KAFKA_BOOTSTRAP_SERVERS: str = Field(default="localhost:9092", env="KAFKA_BOOTSTRAP_SERVERS")
    KAFKA_TOPIC_PREFIX: str = Field(default="agentcore", env="KAFKA_TOPIC_PREFIX")
    ENABLE_KAFKA_STREAMING: bool = Field(default=True, env="ENABLE_KAFKA_STREAMING")
    
    # ============================================
    # AWS / S3 Configuration
    # ============================================
    AWS_ACCESS_KEY_ID: str = Field(..., env="AWS_ACCESS_KEY_ID")
    AWS_SECRET_ACCESS_KEY: str = Field(..., env="AWS_SECRET_ACCESS_KEY")
    AWS_REGION: str = Field(default="us-east-1", env="AWS_REGION")
    AWS_ENDPOINT_URL: Optional[str] = Field(default=None, env="AWS_ENDPOINT_URL")
    S3_BUCKET_NAME: str = Field(..., env="S3_BUCKET_NAME")
    
    # ============================================
    # Vector Database (Milvus)
    # ============================================
    MILVUS_HOST: str = Field(default="localhost", env="MILVUS_HOST")
    MILVUS_PORT: int = Field(default=19530, env="MILVUS_PORT")
    MILVUS_COLLECTION_NAME: str = Field(default="agentcore_embeddings", env="MILVUS_COLLECTION_NAME")
    ENABLE_VECTOR_SEARCH: bool = Field(default=True, env="ENABLE_VECTOR_SEARCH")
    
    # ============================================
    # JWT Authentication
    # ============================================
    JWT_SECRET_KEY: str = Field(..., env="JWT_SECRET_KEY")
    JWT_ALGORITHM: str = Field(default="HS256", env="JWT_ALGORITHM")
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=15, env="JWT_ACCESS_TOKEN_EXPIRE_MINUTES")
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = Field(default=7, env="JWT_REFRESH_TOKEN_EXPIRE_DAYS")
    
    # ============================================
    # OAuth2 / Cognito (Production)
    # ============================================
    COGNITO_USER_POOL_ID: Optional[str] = Field(default=None, env="COGNITO_USER_POOL_ID")
    COGNITO_CLIENT_ID: Optional[str] = Field(default=None, env="COGNITO_CLIENT_ID")
    COGNITO_CLIENT_SECRET: Optional[str] = Field(default=None, env="COGNITO_CLIENT_SECRET")
    COGNITO_DOMAIN: Optional[str] = Field(default=None, env="COGNITO_DOMAIN")
    
    # ============================================
    # OpenAI API
    # ============================================
    OPENAI_API_KEY: str = Field(..., env="OPENAI_API_KEY")
    OPENAI_MODEL: str = Field(default="gpt-4-turbo-preview", env="OPENAI_MODEL")
    OPENAI_EMBEDDING_MODEL: str = Field(default="text-embedding-ada-002", env="OPENAI_EMBEDDING_MODEL")
    OPENAI_MAX_TOKENS: int = Field(default=2000, env="OPENAI_MAX_TOKENS")
    OPENAI_TEMPERATURE: float = Field(default=0.7, env="OPENAI_TEMPERATURE")
    
    # ============================================
    # Security Settings
    # ============================================
    ENCRYPTION_KEY: Optional[str] = Field(default=None, env="ENCRYPTION_KEY")
    RATE_LIMIT_PER_MINUTE: int = Field(default=60, env="RATE_LIMIT_PER_MINUTE")
    SESSION_TIMEOUT_MINUTES: int = Field(default=30, env="SESSION_TIMEOUT_MINUTES")
    MFA_ENABLED: bool = Field(default=False, env="MFA_ENABLED")
    
    # ============================================
    # CORS Configuration
    # ============================================
    CORS_ORIGINS: List[str] = Field(
        default=["http://localhost:3000", "http://localhost:80"],
        env="CORS_ORIGINS"
    )
    
    # ============================================
    # Allowed Hosts (Production)
    # ============================================
    ALLOWED_HOSTS: List[str] = Field(
        default=["localhost", "127.0.0.1"],
        env="ALLOWED_HOSTS"
    )
    
    # ============================================
    # Feature Flags
    # ============================================
    ENABLE_AI_AGENTS: bool = Field(default=True, env="ENABLE_AI_AGENTS")
    ENABLE_AUDIT_LOGGING: bool = Field(default=True, env="ENABLE_AUDIT_LOGGING")
    
    # ============================================
    # Email Configuration (Optional)
    # ============================================
    SMTP_HOST: Optional[str] = Field(default=None, env="SMTP_HOST")
    SMTP_PORT: Optional[int] = Field(default=587, env="SMTP_PORT")
    SMTP_USER: Optional[str] = Field(default=None, env="SMTP_USER")
    SMTP_PASSWORD: Optional[str] = Field(default=None, env="SMTP_PASSWORD")
    SMTP_FROM_EMAIL: Optional[str] = Field(default=None, env="SMTP_FROM_EMAIL")
    
    @validator("CORS_ORIGINS", pre=True)
    def parse_cors_origins(cls, v):
        """Parse CORS origins from comma-separated string"""
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(",")]
        return v
    
    @validator("ALLOWED_HOSTS", pre=True)
    def parse_allowed_hosts(cls, v):
        """Parse allowed hosts from comma-separated string"""
        if isinstance(v, str):
            return [host.strip() for host in v.split(",")]
        return v
    
    @validator("ENVIRONMENT")
    def validate_environment(cls, v):
        """Validate environment value"""
        allowed = ["development", "staging", "production"]
        if v not in allowed:
            raise ValueError(f"ENVIRONMENT must be one of {allowed}")
        return v
    
    @validator("LOG_LEVEL")
    def validate_log_level(cls, v):
        """Validate log level"""
        allowed = ["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]
        if v.upper() not in allowed:
            raise ValueError(f"LOG_LEVEL must be one of {allowed}")
        return v.upper()
    
    class Config:
        env_file = ".env.local"
        env_file_encoding = "utf-8"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()


# Global settings instance
settings = get_settings()
