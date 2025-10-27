"""
Base models with common fields and multi-tenant support
"""
from sqlalchemy import Column, DateTime, UUID, func
from sqlalchemy.ext.declarative import declared_attr
from datetime import datetime
import uuid

from core.database import Base


class TimestampMixin:
    """Mixin for created_at and updated_at timestamps"""
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)


class UUIDMixin:
    """Mixin for UUID primary key"""
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, nullable=False)


class TenantMixin:
    """Mixin for multi-tenant isolation"""
    
    org_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    
    @declared_attr
    def __table_args__(cls):
        """Add index on org_id for all tenant tables"""
        return (
            {'postgresql_partition_by': 'LIST (org_id)'},  # Optional: partition by org_id
        )


class BaseModel(Base, UUIDMixin, TimestampMixin):
    """Base model with UUID and timestamps"""
    __abstract__ = True


class TenantBaseModel(Base, UUIDMixin, TenantMixin, TimestampMixin):
    """Base model for multi-tenant tables"""
    __abstract__ = True
