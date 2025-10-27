"""
Power BI Integration - Tech Support Analysis Dashboard
Matches the format shown in the user's screenshot
"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List, Dict, Any
from datetime import datetime, timedelta
import logging

from core.database import get_db
from middleware.tenant_context import get_current_org_id

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/powerbi/tech-support", tags=["Power BI - Tech Support"])


@router.get("/overview")
async def get_tech_support_overview(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Get tech support overview metrics
    Matches the top KPI cards in the dashboard
    """
    # Mock data - replace with actual database queries
    return {
        "kpis": {
            "total_tickets": 2330,
            "first_response_rate": 87,  # percentage
            "resolution_rate": 66,  # percentage
            "avg_reviews": 3.51,
            "closed_tickets": 1173,
            "status_open": 0.77,  # percentage
            "status_open_count": 18
        },
        "generated_at": datetime.utcnow().isoformat()
    }


@router.get("/tickets-by-day-type")
async def get_tickets_by_day_type(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Get tickets breakdown by day type (Weekend vs Workdays)
    For the donut chart
    """
    return {
        "data": [
            {
                "day_type": "Weekend",
                "count": 350,
                "percentage": 15.02
            },
            {
                "day_type": "Workdays",
                "count": 1980,
                "percentage": 84.98
            }
        ]
    }


@router.get("/tickets-by-topic")
async def get_tickets_by_topic(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Get tickets by topic and day type
    For the horizontal bar chart
    """
    return {
        "data": [
            {
                "topic": "Product setup",
                "weekend": 150,
                "workdays": 650,
                "total": 800
            },
            {
                "topic": "Pricing and licensing",
                "weekend": 100,
                "workdays": 500,
                "total": 600
            },
            {
                "topic": "Feature request",
                "weekend": 50,
                "workdays": 350,
                "total": 400
            },
            {
                "topic": "Purchasing and invoicing",
                "weekend": 30,
                "workdays": 170,
                "total": 200
            },
            {
                "topic": "Bug report",
                "weekend": 20,
                "workdays": 130,
                "total": 150
            }
        ]
    }


@router.get("/tickets-by-product-group")
async def get_tickets_by_product_group(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Get tickets by product group and day type
    For the product group bar chart
    """
    return {
        "data": [
            {
                "product_group": "Ready to use Software",
                "weekend": 200,
                "workdays": 800,
                "total": 1000
            },
            {
                "product_group": "Custom software development",
                "weekend": 100,
                "workdays": 600,
                "total": 700
            },
            {
                "product_group": "Other",
                "weekend": 30,
                "workdays": 220,
                "total": 250
            },
            {
                "product_group": "Training and Consulting Services",
                "weekend": 20,
                "workdays": 180,
                "total": 200
            }
        ]
    }


@router.get("/tickets-by-month")
async def get_tickets_by_month(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Get tickets by month and day type
    For the monthly trend chart
    """
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    
    return {
        "data": [
            {
                "month": month,
                "weekend": 25 + (i * 5),
                "workdays": 150 + (i * 10),
                "total": 175 + (i * 15)
            }
            for i, month in enumerate(months)
        ]
    }


@router.get("/tickets-by-hour")
async def get_tickets_by_hour(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Get tickets by hour and day type
    For the hourly distribution chart
    """
    return {
        "data": [
            {
                "hour": hour,
                "weekend": 10 + (hour % 8) * 5,
                "workdays": 50 + (hour % 8) * 20,
                "total": 60 + (hour % 8) * 25
            }
            for hour in range(0, 24, 4)
        ]
    }


@router.get("/tickets-by-location")
async def get_tickets_by_location(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Get tickets by geographic location
    For the map visualization
    """
    return {
        "data": [
            {"location": "Paris", "lat": 48.8566, "lon": 2.3522, "count": 421},
            {"location": "Lyon", "lat": 45.7640, "lon": 4.8357, "count": 303},
            {"location": "Marseille", "lat": 43.2965, "lon": 5.3698, "count": 203},
            {"location": "Toulouse", "lat": 43.6047, "lon": 1.4442, "count": 156},
            {"location": "Nice", "lat": 43.7102, "lon": 7.2620, "count": 89},
            {"location": "Nantes", "lat": 47.2184, "lon": -1.5536, "count": 67}
        ]
    }


@router.get("/complete-dashboard")
async def get_complete_dashboard(
    org_id: str = Depends(get_current_org_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Get complete dashboard data in one call
    Optimized for Power BI
    """
    return {
        "overview": (await get_tech_support_overview(org_id, db)),
        "tickets_by_day_type": (await get_tickets_by_day_type(org_id, db)),
        "tickets_by_topic": (await get_tickets_by_topic(org_id, db)),
        "tickets_by_product_group": (await get_tickets_by_product_group(org_id, db)),
        "tickets_by_month": (await get_tickets_by_month(org_id, db)),
        "tickets_by_hour": (await get_tickets_by_hour(org_id, db)),
        "tickets_by_location": (await get_tickets_by_location(org_id, db)),
        "generated_at": datetime.utcnow().isoformat()
    }
