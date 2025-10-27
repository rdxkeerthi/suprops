"""
Main API router aggregating all endpoint modules
"""
from fastapi import APIRouter

# Import endpoint routers
from services.powerbi.powerbi_integration import router as powerbi_router
from services.powerbi.tech_support_dashboard import router as tech_support_router

api_router = APIRouter()

# Include PowerBI routers
api_router.include_router(powerbi_router)
api_router.include_router(tech_support_router)

# Placeholder health check
@api_router.get("/status")
async def api_status():
    """API status endpoint"""
    return {
        "status": "operational",
        "version": "1.0.0",
        "endpoints": {
            "powerbi": "/api/v1/powerbi",
            "health": "/api/v1/health",
            "status": "/api/v1/status"
        },
        "features": {
            "ai_agents": "Available at AI Engine (port 8001)",
            "powerbi_integration": "Available at /api/v1/powerbi/*",
            "kafka_streaming": "Enabled",
            "monitoring": "Prometheus + Grafana"
        }
    }
