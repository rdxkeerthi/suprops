"""
Base Agent Class - LOCAL MODELS ONLY
All specialized agents inherit from this class
"""
from abc import ABC, abstractmethod
from typing import Dict, Any, List
import logging
from langchain.schema import HumanMessage, SystemMessage

from core.config import settings
from core.local_llm import get_local_llm
from rag.rag_pipeline import RAGPipeline

logger = logging.getLogger(__name__)


class BaseAgent(ABC):
    """Base class for all AI agents"""
    
    def __init__(self, rag_pipeline: RAGPipeline):
        """
        Initialize base agent with local LLM
        
        Args:
            rag_pipeline: RAG pipeline for document retrieval
        """
        self.rag_pipeline = rag_pipeline
        self.llm = get_local_llm()
        self.agent_name = self.__class__.__name__
    
    @abstractmethod
    def get_system_prompt(self) -> str:
        """
        Get the system prompt for this agent
        Must be implemented by subclasses
        """
        pass
    
    @abstractmethod
    def get_tools(self) -> List[Dict[str, Any]]:
        """
        Get the tools available to this agent
        Must be implemented by subclasses
        """
        pass
    
    async def execute(
        self,
        query: str,
        org_id: str,
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Execute agent query with RAG
        
        Args:
            query: User query
            org_id: Organization ID
            context: Additional context
        
        Returns:
            Agent response with recommendations
        """
        try:
            # Retrieve relevant documents
            documents = await self.rag_pipeline.retrieve(
                query=query,
                org_id=org_id,
                k=5
            )
            
            # Build context from retrieved documents
            retrieved_context = "\n\n".join([
                f"Document {i+1}:\n{doc.page_content}"
                for i, doc in enumerate(documents)
            ])
            
            # Create prompt
            system_prompt = self.get_system_prompt()
            user_prompt = f"""
Context from knowledge base:
{retrieved_context}

Additional context:
{context}

User query: {query}

Please provide:
1. A clear answer to the query
2. Specific recommendations
3. Confidence level (0.0 to 1.0)
"""
            
            # Get LLM response
            messages = [
                SystemMessage(content=system_prompt),
                HumanMessage(content=user_prompt)
            ]
            
            response = await self.llm.ainvoke(messages)
            
            # Parse response
            result = self._parse_response(
                response.content,
                documents
            )
            
            logger.info(f"✅ {self.agent_name} executed successfully")
            return result
        
        except Exception as e:
            logger.error(f"Error in {self.agent_name}: {e}")
            return {
                "response": f"Error processing query: {str(e)}",
                "confidence": 0.0,
                "sources": [],
                "recommendations": []
            }
    
    def _parse_response(
        self,
        response_text: str,
        documents: List
    ) -> Dict[str, Any]:
        """
        Parse LLM response into structured format
        
        Args:
            response_text: Raw LLM response
            documents: Retrieved documents
        
        Returns:
            Structured response
        """
        # Extract confidence (simple heuristic)
        confidence = 0.8  # Default confidence
        if "uncertain" in response_text.lower() or "not sure" in response_text.lower():
            confidence = 0.5
        elif "confident" in response_text.lower() or "certain" in response_text.lower():
            confidence = 0.95
        
        # Extract recommendations (lines starting with numbers or bullets)
        recommendations = []
        for line in response_text.split("\n"):
            line = line.strip()
            if line and (line[0].isdigit() or line.startswith("-") or line.startswith("•")):
                recommendations.append(line.lstrip("0123456789.-• "))
        
        # Build sources
        sources = [
            {
                "content": doc.page_content[:200] + "...",
                "metadata": doc.metadata
            }
            for doc in documents[:3]  # Top 3 sources
        ]
        
        return {
            "response": response_text,
            "confidence": confidence,
            "sources": sources,
            "recommendations": recommendations[:5]  # Top 5 recommendations
        }
