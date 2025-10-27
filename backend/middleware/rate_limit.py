"""
Rate limiting middleware using Redis
"""
from fastapi import Request, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware
import redis.asyncio as redis
import time
import logging
from core.config import settings

logger = logging.getLogger(__name__)


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Rate limiting middleware using sliding window algorithm
    Limits requests per IP address and per user
    """
    
    def __init__(self, app, redis_url: str = None):
        super().__init__(app)
        self.redis_url = redis_url or settings.REDIS_URL
        self.redis_client = None
        self.rate_limit = settings.RATE_LIMIT_PER_MINUTE
        self.window_size = 60  # 60 seconds
    
    async def get_redis_client(self):
        """Get or create Redis client"""
        if not self.redis_client:
            self.redis_client = await redis.from_url(
                self.redis_url,
                encoding="utf-8",
                decode_responses=True
            )
        return self.redis_client
    
    async def dispatch(self, request: Request, call_next):
        # Skip rate limiting for health checks
        if request.url.path in ["/api/v1/health", "/api/v1/ready", "/metrics"]:
            return await call_next(request)
        
        # Get identifier (user_id or IP address)
        user = getattr(request.state, "user", None)
        identifier = f"user:{user.id}" if user else f"ip:{request.client.host}"
        
        # Check rate limit
        try:
            is_allowed = await self.check_rate_limit(identifier)
            
            if not is_allowed:
                logger.warning(f"Rate limit exceeded for {identifier}")
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Rate limit exceeded. Please try again later.",
                    headers={"Retry-After": "60"}
                )
        except redis.RedisError as e:
            # If Redis is down, allow the request (fail open)
            logger.error(f"Redis error in rate limiting: {e}")
        
        response = await call_next(request)
        
        # Add rate limit headers
        response.headers["X-RateLimit-Limit"] = str(self.rate_limit)
        
        return response
    
    async def check_rate_limit(self, identifier: str) -> bool:
        """
        Check if request is within rate limit using sliding window
        Returns True if allowed, False if rate limit exceeded
        """
        redis_client = await self.get_redis_client()
        
        key = f"rate_limit:{identifier}"
        current_time = int(time.time())
        window_start = current_time - self.window_size
        
        # Use Redis sorted set for sliding window
        pipe = redis_client.pipeline()
        
        # Remove old entries
        pipe.zremrangebyscore(key, 0, window_start)
        
        # Count requests in current window
        pipe.zcard(key)
        
        # Add current request
        pipe.zadd(key, {str(current_time): current_time})
        
        # Set expiry
        pipe.expire(key, self.window_size)
        
        results = await pipe.execute()
        request_count = results[1]
        
        return request_count < self.rate_limit
