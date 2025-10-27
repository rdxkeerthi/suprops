"""
Power BI Integration Service
Provides REST API endpoints for Power BI data visualization
"""
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import logging

from core.database import get_db
from models.client import Client, Service, SLAViolation
from middleware.tenant_context import get_current_org_id

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/powerbi", tags=["Power BI"])


@router.get("/profitability")
async def get_profitability_data(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None)
):
    """
    Get profitability data for Power BI dashboards
    
    Returns client profitability metrics including:
    - Revenue and costs
    - Profit margins
    - Health scores
    - Churn probability
    """
    try:
        query = select(Client).where(Client.org_id == org_id)
        result = await db.execute(query)
        clients = result.scalars().all()
        
        return {
            "data": [
                {
                    "ClientID": str(client.id),
                    "ClientName": client.name,
                    "Industry": client.industry,
                    "MonthlyRevenue": float(client.monthly_revenue or 0),
                    "MonthlyCost": float(client.monthly_cost or 0),
                    "MarginPercentage": float(client.margin_percentage or 0),
                    "HealthScore": client.health_score or 0,
                    "ChurnProbability": float(client.churn_probability or 0),
                    "Status": client.status,
                    "ContractValue": float(client.contract_value or 0),
                    "CreatedDate": client.created_at.isoformat() if client.created_at else None
                }
                for client in clients
            ],
            "metadata": {
                "total_clients": len(clients),
                "generated_at": datetime.utcnow().isoformat()
            }
        }
    except Exception as e:
        logger.error(f"Error fetching profitability data: {e}")
        return {"data": [], "error": str(e)}


@router.get("/sla-compliance")
async def get_sla_compliance_data(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Get SLA compliance data for Power BI dashboards
    
    Returns SLA metrics including:
    - Uptime percentages
    - Compliance status
    - Violations
    """
    try:
        query = select(Service).where(Service.org_id == org_id)
        result = await db.execute(query)
        services = result.scalars().all()
        
        return {
            "data": [
                {
                    "ServiceID": str(service.id),
                    "ServiceName": service.name,
                    "Category": service.category,
                    "ClientID": str(service.client_id),
                    "SLATarget": float(service.sla_uptime_target or 0),
                    "ActualUptime": float(service.actual_uptime or 0),
                    "IsCompliant": service.is_sla_compliant,
                    "MonthlyRevenue": float(service.monthly_revenue or 0)
                }
                for service in services
            ]
        }
    except Exception as e:
        logger.error(f"Error fetching SLA data: {e}")
        return {"data": [], "error": str(e)}


@router.get("/violations")
async def get_violations_data(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db)
):
    """Get SLA violations data for Power BI"""
    try:
        query = select(SLAViolation).where(SLAViolation.org_id == org_id)
        result = await db.execute(query)
        violations = result.scalars().all()
        
        return {
            "data": [
                {
                    "ViolationID": str(v.id),
                    "ClientID": str(v.client_id),
                    "ServiceID": str(v.service_id) if v.service_id else None,
                    "ViolationType": v.violation_type,
                    "Severity": v.severity,
                    "DetectedAt": v.detected_at.isoformat() if v.detected_at else None,
                    "ResolvedAt": v.resolved_at.isoformat() if v.resolved_at else None,
                    "Status": v.status,
                    "ImpactScore": v.impact_score or 0
                }
                for v in violations
            ]
        }
    except Exception as e:
        logger.error(f"Error fetching violations: {e}")
        return {"data": [], "error": str(e)}


@router.get("/summary")
async def get_summary_metrics(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Get summary metrics for Power BI overview dashboard
    """
    try:
        # Get client counts
        client_query = select(func.count(Client.id)).where(Client.org_id == org_id)
        total_clients = await db.scalar(client_query)
        
        # Get revenue sum
        revenue_query = select(func.sum(Client.monthly_revenue)).where(Client.org_id == org_id)
        total_revenue = await db.scalar(revenue_query) or 0
        
        # Get cost sum
        cost_query = select(func.sum(Client.monthly_cost)).where(Client.org_id == org_id)
        total_cost = await db.scalar(cost_query) or 0
        
        # Calculate overall margin
        margin = ((total_revenue - total_cost) / total_revenue * 100) if total_revenue > 0 else 0
        
        return {
            "TotalClients": total_clients or 0,
            "TotalMonthlyRevenue": float(total_revenue),
            "TotalMonthlyCost": float(total_cost),
            "OverallMargin": float(margin),
            "GeneratedAt": datetime.utcnow().isoformat()
        }
    except Exception as e:
        logger.error(f"Error fetching summary: {e}")
        return {"error": str(e)}
