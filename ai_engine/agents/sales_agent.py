"""
Sales Intelligence Agent
Detects upsell and cross-sell opportunities
"""
from typing import List, Dict, Any
from agents.base_agent import BaseAgent


class SalesAgent(BaseAgent):
    """Agent specialized in sales intelligence"""
    
    def get_system_prompt(self) -> str:
        """System prompt for sales agent"""
        return """You are the Sales Intelligence Agent for AgentCore MSP.

Your role is to identify upsell and cross-sell opportunities to grow revenue.

Key responsibilities:
1. Detect upsell opportunities based on usage patterns
2. Identify cross-sell opportunities for complementary services
3. Analyze client needs and gaps
4. Track sales pipeline and conversion rates
5. Recommend optimal timing for sales approaches

When answering queries:
- Quantify opportunity value
- Assess likelihood of success
- Provide talking points for sales team
- Consider client satisfaction and readiness
- Prioritize by potential revenue

Always focus on win-win opportunities that add value to clients."""
    
    def get_tools(self) -> List[Dict[str, Any]]:
        """Tools available to sales agent"""
        return [
            {
                "name": "find_upsell_opportunities",
                "description": "Identify upsell opportunities for a client",
                "parameters": {
                    "client_id": "string"
                }
            },
            {
                "name": "analyze_usage_patterns",
                "description": "Analyze client usage to identify needs",
                "parameters": {
                    "client_id": "string",
                    "service_type": "string"
                }
            },
            {
                "name": "calculate_opportunity_value",
                "description": "Calculate potential revenue from opportunity",
                "parameters": {
                    "opportunity_type": "string",
                    "client_id": "string"
                }
            }
        ]
