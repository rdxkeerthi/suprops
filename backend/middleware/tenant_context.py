"""
Multi-tenant context middleware
Enforces org_id isolation for all database queries
"""
from fastapi import Request, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
import logging

logger = logging.getLogger(__name__)


class TenantContextMiddleware(BaseHTTPMiddleware):
    """
    Middleware to set tenant context for multi-tenant isolation
    Injects org_id into PostgreSQL session for Row-Level Security (RLS)
    """
    
    async def dispatch(self, request: Request, call_next):
        # Skip tenant context for public endpoints
        public_paths = [
            "/api/v1/health",
            "/api/v1/ready",
            "/api/v1/auth/login",
            "/api/v1/auth/register",
            "/docs",
            "/redoc",
            "/openapi.json",
            "/metrics"
        ]
        
        if any(request.url.path.startswith(path) for path in public_paths):
            return await call_next(request)
        
        # Extract user from request state (set by auth middleware)
        user = getattr(request.state, "user", None)
        
        if not user:
            # No user authenticated, let auth middleware handle it
            return await call_next(request)
        
        # Extract org_id from user
        org_id = getattr(user, "org_id", None)
        
        if not org_id:
            logger.error(f"User {user.id} has no org_id")
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User is not associated with an organization"
            )
        
        # Store org_id in request state for use in endpoints
        request.state.org_id = org_id
        
        # Log tenant context (for debugging)
        logger.debug(f"Tenant context set: org_id={org_id}, user_id={user.id}, path={request.url.path}")
        
        # Process request
        response = await call_next(request)
        
        return response


async def set_tenant_context(db: AsyncSession, org_id: str):
    """
    Set PostgreSQL session variable for Row-Level Security (RLS)
    This should be called at the start of each database transaction
    """
    try:
        await db.execute(f"SET app.current_org_id = '{org_id}'")
        logger.debug(f"Set PostgreSQL session variable: app.current_org_id = {org_id}")
    except Exception as e:
        logger.error(f"Failed to set tenant context: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to set tenant context"
        )


def get_current_org_id(request: Request) -> str:
    """
    Dependency to get current org_id from request state
    Usage: org_id: str = Depends(get_current_org_id)
    """
    org_id = getattr(request.state, "org_id", None)
    
    if not org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization context not set"
        )
    
    return org_id
