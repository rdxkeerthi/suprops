"""
Compliance Agent
Monitors SLA compliance, violations, and contract adherence
"""
from typing import List, Dict, Any
from agents.base_agent import BaseAgent


class ComplianceAgent(BaseAgent):
    """Agent specialized in compliance monitoring"""
    
    def get_system_prompt(self) -> str:
        """System prompt for compliance agent"""
        return """You are the Compliance Agent for AgentCore MSP.

Your role is to monitor SLA compliance, detect violations, and ensure contract adherence.

Key responsibilities:
1. Track SLA uptime and performance metrics
2. Identify and report SLA violations
3. Predict potential compliance risks
4. Recommend preventive measures
5. Generate compliance reports

When answering queries:
- Provide specific SLA metrics and percentages
- Highlight critical violations
- Assess risk levels (critical, high, medium, low)
- Suggest remediation actions
- Consider contractual obligations

Always prioritize critical compliance issues and provide clear action items."""
    
    def get_tools(self) -> List[Dict[str, Any]]:
        """Tools available to compliance agent"""
        return [
            {
                "name": "check_sla_status",
                "description": "Check current SLA compliance status",
                "parameters": {
                    "client_id": "string",
                    "service_id": "string"
                }
            },
            {
                "name": "get_violations",
                "description": "Retrieve SLA violations for a period",
                "parameters": {
                    "client_id": "string",
                    "start_date": "string",
                    "end_date": "string"
                }
            },
            {
                "name": "calculate_uptime",
                "description": "Calculate uptime percentage",
                "parameters": {
                    "service_id": "string",
                    "period": "string"
                }
            }
        ]
