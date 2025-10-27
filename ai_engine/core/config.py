"""
AI Engine Configuration - LOCAL MODELS ONLY
"""
from pydantic_settings import BaseSettings
from pydantic import Field
import os


class Settings(BaseSettings):
    """AI Engine settings - Using local open-source models"""
    
    # Local LLM Configuration
    LOCAL_LLM_MODEL: str = Field(default="mistralai/Mistral-7B-Instruct-v0.2", env="LOCAL_LLM_MODEL")
    LOCAL_EMBEDDING_MODEL: str = Field(default="sentence-transformers/all-MiniLM-L6-v2", env="LOCAL_EMBEDDING_MODEL")
    LLM_TEMPERATURE: float = Field(default=0.7, env="LLM_TEMPERATURE")
    LLM_MAX_TOKENS: int = Field(default=2000, env="LLM_MAX_TOKENS")
    USE_GPU: bool = Field(default=False, env="USE_GPU")  # Set to True if GPU available
    
    # Vector Database
    VECTOR_DB_TYPE: str = Field(default="faiss", env="VECTOR_DB_TYPE")  # faiss or milvus
    MILVUS_HOST: str = Field(default="localhost", env="MILVUS_HOST")
    MILVUS_PORT: int = Field(default=19530, env="MILVUS_PORT")
    MILVUS_COLLECTION_NAME: str = Field(default="agentcore_embeddings", env="MILVUS_COLLECTION_NAME")
    
    # Database
    DATABASE_URL: str = Field(default="postgresql://postgres:postgres@localhost:5432/agentcore_dev", env="DATABASE_URL")
    
    # Redis
    REDIS_URL: str = Field(default="redis://localhost:6379/0", env="REDIS_URL")
    
    # Environment
    ENVIRONMENT: str = Field(default="development", env="ENVIRONMENT")
    DEBUG: bool = Field(default=True, env="DEBUG")
    
    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
