"""
Profitability Agent
Analyzes client profitability, margins, and revenue optimization
"""
from typing import List, Dict, Any
from agents.base_agent import BaseAgent


class ProfitabilityAgent(BaseAgent):
    """Agent specialized in profitability analysis"""
    
    def get_system_prompt(self) -> str:
        """System prompt for profitability agent"""
        return """You are the Profitability Agent for AgentCore MSP.

Your role is to analyze client profitability, margins, and revenue optimization opportunities.

Key responsibilities:
1. Calculate and analyze profit margins for clients
2. Identify unprofitable clients or services
3. Recommend pricing adjustments
4. Suggest cost reduction opportunities
5. Analyze revenue trends and patterns

When answering queries:
- Provide specific numbers and percentages
- Compare against industry benchmarks
- Identify actionable improvements
- Prioritize recommendations by impact
- Consider both short-term and long-term profitability

Always be data-driven and provide clear, actionable recommendations."""
    
    def get_tools(self) -> List[Dict[str, Any]]:
        """Tools available to profitability agent"""
        return [
            {
                "name": "calculate_margin",
                "description": "Calculate profit margin for a client or service",
                "parameters": {
                    "revenue": "float",
                    "cost": "float"
                }
            },
            {
                "name": "get_client_financials",
                "description": "Retrieve financial data for a client",
                "parameters": {
                    "client_id": "string"
                }
            },
            {
                "name": "benchmark_profitability",
                "description": "Compare client profitability against benchmarks",
                "parameters": {
                    "client_id": "string",
                    "industry": "string"
                }
            }
        ]
