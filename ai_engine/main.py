"""
AI Engine - Main Application
Handles AI agent orchestration, RAG pipeline, and LLM interactions
"""
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import logging
from datetime import datetime

from agents.profitability_agent import ProfitabilityAgent
from agents.compliance_agent import ComplianceAgent
from agents.budget_agent import BudgetAgent
from agents.sales_agent import SalesAgent
from agents.churn_agent import ChurnAgent
from rag.rag_pipeline import RAGPipeline
from core.config import settings

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="AgentCore AI Engine",
    description="AI Agent Orchestration and RAG Pipeline",
    version="1.0.0"
)

# Initialize RAG pipeline
rag_pipeline = RAGPipeline()

# Initialize agents
agents = {
    "profitability": ProfitabilityAgent(rag_pipeline),
    "compliance": ComplianceAgent(rag_pipeline),
    "budget": BudgetAgent(rag_pipeline),
    "sales": SalesAgent(rag_pipeline),
    "churn": ChurnAgent(rag_pipeline)
}


class AgentQuery(BaseModel):
    """Agent query request model"""
    query: str
    agent_type: Optional[str] = None  # If None, auto-route
    org_id: str
    context: Optional[Dict[str, Any]] = None


class AgentResponse(BaseModel):
    """Agent response model"""
    agent_type: str
    response: str
    confidence: float
    sources: List[Dict[str, Any]]
    recommendations: List[str]
    timestamp: str


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "ai-engine",
        "version": "1.0.0",
        "agents": list(agents.keys())
    }


@app.post("/query", response_model=AgentResponse)
async def query_agent(request: AgentQuery):
    """
    Query AI agents with automatic routing or specific agent selection
    """
    try:
        # Auto-route if agent_type not specified
        if not request.agent_type:
            request.agent_type = await route_query(request.query)
        
        # Get the appropriate agent
        agent = agents.get(request.agent_type)
        if not agent:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid agent type: {request.agent_type}"
            )
        
        # Execute agent query
        result = await agent.execute(
            query=request.query,
            org_id=request.org_id,
            context=request.context or {}
        )
        
        return AgentResponse(
            agent_type=request.agent_type,
            response=result["response"],
            confidence=result["confidence"],
            sources=result["sources"],
            recommendations=result["recommendations"],
            timestamp=datetime.utcnow().isoformat()
        )
    
    except Exception as e:
        logger.error(f"Error processing query: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/ingest")
async def ingest_documents(
    org_id: str,
    documents: List[Dict[str, Any]]
):
    """
    Ingest documents into vector database for RAG
    """
    try:
        result = await rag_pipeline.ingest_documents(org_id, documents)
        return {
            "status": "success",
            "documents_processed": result["count"],
            "embeddings_created": result["embeddings"]
        }
    except Exception as e:
        logger.error(f"Error ingesting documents: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/agents")
async def list_agents():
    """List all available agents"""
    return {
        "agents": [
            {
                "type": "profitability",
                "name": "Profitability Agent",
                "description": "Analyzes client profitability and margins"
            },
            {
                "type": "compliance",
                "name": "Compliance Agent",
                "description": "Monitors SLA compliance and violations"
            },
            {
                "type": "budget",
                "name": "Budget Optimization Agent",
                "description": "Identifies cost-saving opportunities"
            },
            {
                "type": "sales",
                "name": "Sales Intelligence Agent",
                "description": "Detects upsell and cross-sell opportunities"
            },
            {
                "type": "churn",
                "name": "Churn Prediction Agent",
                "description": "Predicts and prevents client churn"
            }
        ]
    }


async def route_query(query: str) -> str:
    """
    Automatically route query to appropriate agent based on content
    """
    query_lower = query.lower()
    
    # Simple keyword-based routing (can be enhanced with ML)
    if any(word in query_lower for word in ["profit", "margin", "revenue", "cost"]):
        return "profitability"
    elif any(word in query_lower for word in ["sla", "compliance", "uptime", "violation"]):
        return "compliance"
    elif any(word in query_lower for word in ["budget", "spend", "expense", "saving"]):
        return "budget"
    elif any(word in query_lower for word in ["sales", "upsell", "opportunity", "deal"]):
        return "sales"
    elif any(word in query_lower for word in ["churn", "retention", "risk", "leaving"]):
        return "churn"
    else:
        # Default to profitability agent
        return "profitability"


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
