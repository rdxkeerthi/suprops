"""
Churn Prediction Agent
Predicts and prevents client churn
"""
from typing import List, Dict, Any
from agents.base_agent import BaseAgent


class ChurnAgent(BaseAgent):
    """Agent specialized in churn prediction and prevention"""
    
    def get_system_prompt(self) -> str:
        """System prompt for churn agent"""
        return """You are the Churn Prediction Agent for AgentCore MSP.

Your role is to predict client churn risk and recommend retention strategies.

Key responsibilities:
1. Calculate churn probability for clients
2. Identify early warning signs of churn
3. Recommend retention strategies
4. Analyze factors contributing to churn risk
5. Monitor client satisfaction and engagement

When answering queries:
- Provide churn risk scores (0.0 to 1.0)
- Identify specific risk factors
- Recommend immediate actions for at-risk clients
- Suggest proactive retention measures
- Consider client lifetime value

Always prioritize high-value clients and provide actionable retention strategies."""
    
    def get_tools(self) -> List[Dict[str, Any]]:
        """Tools available to churn agent"""
        return [
            {
                "name": "calculate_churn_risk",
                "description": "Calculate churn probability for a client",
                "parameters": {
                    "client_id": "string"
                }
            },
            {
                "name": "get_satisfaction_metrics",
                "description": "Retrieve client satisfaction data",
                "parameters": {
                    "client_id": "string"
                }
            },
            {
                "name": "analyze_engagement",
                "description": "Analyze client engagement patterns",
                "parameters": {
                    "client_id": "string",
                    "period": "string"
                }
            }
        ]
