"""
Client and Service models for MSP management
"""
from sqlalchemy import Column, String, Numeric, Date, Integer, ForeignKey, Boolean, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
from datetime import date

from models.base import TenantBaseModel


class Client(TenantBaseModel):
    """Client model with profitability and health tracking"""
    __tablename__ = "clients"
    
    name = Column(String(255), nullable=False, index=True)
    industry = Column(String(100), nullable=True)
    
    # Contract details
    contract_value = Column(Numeric(12, 2), nullable=True)
    contract_start_date = Column(Date, nullable=True)
    contract_end_date = Column(Date, nullable=True)
    
    # Status and health
    status = Column(String(50), default="active", nullable=False, index=True)  # active, churned, at_risk
    health_score = Column(Integer, nullable=True)  # 0-100
    churn_probability = Column(Numeric(5, 4), nullable=True)  # 0.0000-1.0000
    
    # Financial metrics
    monthly_revenue = Column(Numeric(12, 2), nullable=True)
    monthly_cost = Column(Numeric(12, 2), nullable=True)
    margin_percentage = Column(Numeric(5, 2), nullable=True)
    
    # Satisfaction
    satisfaction_score = Column(Numeric(3, 2), nullable=True)  # 0.00-5.00
    
    # Contact information
    primary_contact_name = Column(String(255), nullable=True)
    primary_contact_email = Column(String(255), nullable=True)
    primary_contact_phone = Column(String(50), nullable=True)
    
    # Metadata
    metadata = Column(JSON, default=dict, nullable=False)
    
    # Relationships
    services = relationship("Service", back_populates="client", cascade="all, delete-orphan")
    sla_violations = relationship("SLAViolation", back_populates="client", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Client(id={self.id}, name={self.name}, status={self.status})>"
    
    @property
    def is_at_risk(self) -> bool:
        """Check if client is at risk of churning"""
        return self.churn_probability and self.churn_probability > 0.5
    
    @property
    def is_profitable(self) -> bool:
        """Check if client is profitable"""
        return self.margin_percentage and self.margin_percentage > 0
    
    @property
    def days_until_renewal(self) -> int:
        """Calculate days until contract renewal"""
        if self.contract_end_date:
            return (self.contract_end_date - date.today()).days
        return None


class Service(TenantBaseModel):
    """Service model for tracking MSP services"""
    __tablename__ = "services"
    
    client_id = Column(UUID(as_uuid=True), ForeignKey("clients.id"), nullable=False, index=True)
    
    name = Column(String(255), nullable=False)
    category = Column(String(100), nullable=True)  # managed_services, cloud, security, etc.
    description = Column(String, nullable=True)
    
    # Financial
    monthly_cost = Column(Numeric(10, 2), nullable=True)
    monthly_revenue = Column(Numeric(10, 2), nullable=True)
    margin = Column(Numeric(5, 4), nullable=True)
    
    # SLA tracking
    sla_uptime_target = Column(Numeric(5, 2), nullable=True)  # 99.50 = 99.5%
    actual_uptime = Column(Numeric(5, 2), nullable=True)
    
    # Status
    is_active = Column(Boolean, default=True, nullable=False)
    
    # Relationships
    client = relationship("Client", back_populates="services")
    
    def __repr__(self):
        return f"<Service(id={self.id}, name={self.name}, client_id={self.client_id})>"
    
    @property
    def is_sla_compliant(self) -> bool:
        """Check if service meets SLA target"""
        if self.sla_uptime_target and self.actual_uptime:
            return self.actual_uptime >= self.sla_uptime_target
        return True


class SLAViolation(TenantBaseModel):
    """SLA violation tracking"""
    __tablename__ = "sla_violations"
    
    client_id = Column(UUID(as_uuid=True), ForeignKey("clients.id"), nullable=False, index=True)
    service_id = Column(UUID(as_uuid=True), ForeignKey("services.id"), nullable=True, index=True)
    
    violation_type = Column(String(100), nullable=False)  # uptime, response_time, resolution_time
    severity = Column(String(50), default="medium", nullable=False)  # critical, high, medium, low
    
    detected_at = Column(Date, nullable=False)
    resolved_at = Column(Date, nullable=True)
    
    impact_score = Column(Integer, nullable=True)  # 0-100
    description = Column(String, nullable=True)
    
    # Status
    status = Column(String(50), default="open", nullable=False)  # open, acknowledged, resolved
    
    # Relationships
    client = relationship("Client", back_populates="sla_violations")
    
    def __repr__(self):
        return f"<SLAViolation(id={self.id}, type={self.violation_type}, severity={self.severity})>"
