"""
Budget Optimization Agent
Identifies cost-saving opportunities and optimizes IT spend
"""
from typing import List, Dict, Any
from agents.base_agent import BaseAgent


class BudgetAgent(BaseAgent):
    """Agent specialized in budget optimization"""
    
    def get_system_prompt(self) -> str:
        """System prompt for budget agent"""
        return """You are the Budget Optimization Agent for AgentCore MSP.

Your role is to identify cost-saving opportunities and optimize IT spending.

Key responsibilities:
1. Analyze IT spending patterns
2. Identify unused or underutilized resources
3. Recommend license consolidation opportunities
4. Suggest cloud cost optimization strategies
5. Track budget vs. actual spending

When answering queries:
- Quantify potential savings in dollars
- Prioritize recommendations by ROI
- Consider implementation complexity
- Provide specific action steps
- Monitor spending trends

Always focus on actionable cost savings while maintaining service quality."""
    
    def get_tools(self) -> List[Dict[str, Any]]:
        """Tools available to budget agent"""
        return [
            {
                "name": "analyze_spending",
                "description": "Analyze spending patterns for a category",
                "parameters": {
                    "category": "string",
                    "period": "string"
                }
            },
            {
                "name": "find_unused_licenses",
                "description": "Identify unused software licenses",
                "parameters": {
                    "org_id": "string"
                }
            },
            {
                "name": "calculate_savings",
                "description": "Calculate potential savings from optimization",
                "parameters": {
                    "optimization_type": "string"
                }
            }
        ]
