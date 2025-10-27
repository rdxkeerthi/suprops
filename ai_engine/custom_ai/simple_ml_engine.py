"""
Custom AI Engine - Built from Scratch
No pre-trained models, simple ML algorithms for MSP analytics
"""
import numpy as np
from typing import List, Dict, Any, Tuple
import logging
from datetime import datetime, timedelta
import json

logger = logging.getLogger(__name__)


class SimpleProfitabilityAnalyzer:
    """Simple rule-based profitability analyzer"""
    
    def __init__(self):
        self.thresholds = {
            'high_margin': 30.0,  # >30% margin is good
            'low_margin': 10.0,   # <10% margin is concerning
            'high_revenue': 50000,
            'low_revenue': 5000
        }
    
    def analyze(self, client_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Analyze client profitability using simple rules
        
        Args:
            client_data: {revenue, cost, name, ...}
        
        Returns:
            Analysis with recommendations
        """
        revenue = float(client_data.get('revenue', 0))
        cost = float(client_data.get('cost', 0))
        
        # Calculate metrics
        margin = ((revenue - cost) / revenue * 100) if revenue > 0 else 0
        profit = revenue - cost
        
        # Determine status
        if margin > self.thresholds['high_margin']:
            status = "Highly Profitable"
            risk_level = "Low"
        elif margin > self.thresholds['low_margin']:
            status = "Moderately Profitable"
            risk_level = "Medium"
        else:
            status = "Low Profitability"
            risk_level = "High"
        
        # Generate recommendations
        recommendations = []
        if margin < self.thresholds['low_margin']:
            recommendations.append(f"Review pricing - current margin is only {margin:.1f}%")
            recommendations.append("Analyze service delivery costs for optimization opportunities")
        
        if revenue < self.thresholds['low_revenue']:
            recommendations.append("Consider upselling additional services")
        
        if cost > revenue * 0.9:
            recommendations.append("URGENT: Costs are {:.1f}% of revenue - immediate action needed".format(cost/revenue*100))
        
        return {
            'client_name': client_data.get('name', 'Unknown'),
            'revenue': revenue,
            'cost': cost,
            'profit': profit,
            'margin_percentage': round(margin, 2),
            'status': status,
            'risk_level': risk_level,
            'recommendations': recommendations,
            'confidence': 0.85
        }


class SimpleComplianceChecker:
    """Simple SLA compliance checker"""
    
    def __init__(self):
        self.sla_target = 99.5  # 99.5% uptime target
    
    def check_compliance(self, service_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Check SLA compliance using simple rules
        
        Args:
            service_data: {uptime, target, violations, ...}
        
        Returns:
            Compliance analysis
        """
        actual_uptime = float(service_data.get('actual_uptime', 100))
        target_uptime = float(service_data.get('target_uptime', self.sla_target))
        violations = int(service_data.get('violations', 0))
        
        # Calculate compliance
        is_compliant = actual_uptime >= target_uptime
        gap = target_uptime - actual_uptime if not is_compliant else 0
        
        # Determine severity
        if gap > 1.0:
            severity = "Critical"
        elif gap > 0.5:
            severity = "High"
        elif gap > 0:
            severity = "Medium"
        else:
            severity = "Low"
        
        # Generate recommendations
        recommendations = []
        if not is_compliant:
            recommendations.append(f"Uptime is {gap:.2f}% below target")
            recommendations.append("Review incident response procedures")
        
        if violations > 3:
            recommendations.append(f"High violation count ({violations}) - investigate root causes")
        
        return {
            'service_name': service_data.get('name', 'Unknown'),
            'actual_uptime': actual_uptime,
            'target_uptime': target_uptime,
            'is_compliant': is_compliant,
            'gap_percentage': round(gap, 2),
            'severity': severity,
            'violations': violations,
            'recommendations': recommendations,
            'confidence': 0.90
        }


class SimpleChurnPredictor:
    """Simple churn prediction using rule-based scoring"""
    
    def __init__(self):
        self.weights = {
            'low_satisfaction': 0.3,
            'payment_delays': 0.2,
            'support_tickets': 0.2,
            'contract_ending': 0.3
        }
    
    def predict_churn(self, client_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Predict churn risk using weighted scoring
        
        Args:
            client_data: {satisfaction, payment_history, tickets, contract_end, ...}
        
        Returns:
            Churn prediction
        """
        churn_score = 0.0
        factors = []
        
        # Satisfaction score
        satisfaction = float(client_data.get('satisfaction_score', 5.0))
        if satisfaction < 3.0:
            churn_score += self.weights['low_satisfaction']
            factors.append(f"Low satisfaction ({satisfaction}/5.0)")
        
        # Payment delays
        payment_delays = int(client_data.get('payment_delays', 0))
        if payment_delays > 2:
            churn_score += self.weights['payment_delays']
            factors.append(f"{payment_delays} payment delays")
        
        # Support tickets
        tickets = int(client_data.get('support_tickets', 0))
        if tickets > 10:
            churn_score += self.weights['support_tickets']
            factors.append(f"High support volume ({tickets} tickets)")
        
        # Contract ending soon
        contract_end = client_data.get('contract_end_date')
        if contract_end:
            days_remaining = (datetime.fromisoformat(contract_end) - datetime.now()).days
            if days_remaining < 60:
                churn_score += self.weights['contract_ending']
                factors.append(f"Contract ending in {days_remaining} days")
        
        # Determine risk level
        if churn_score > 0.6:
            risk_level = "High"
            action = "Immediate intervention required"
        elif churn_score > 0.3:
            risk_level = "Medium"
            action = "Schedule retention call"
        else:
            risk_level = "Low"
            action = "Continue monitoring"
        
        # Generate recommendations
        recommendations = []
        if churn_score > 0.3:
            recommendations.append(action)
            recommendations.append("Review service quality and address concerns")
            if satisfaction < 3.0:
                recommendations.append("Conduct satisfaction survey to identify issues")
        
        return {
            'client_name': client_data.get('name', 'Unknown'),
            'churn_probability': round(churn_score, 2),
            'risk_level': risk_level,
            'risk_factors': factors,
            'recommendations': recommendations,
            'confidence': 0.80
        }


class SimpleBudgetOptimizer:
    """Simple budget optimization using cost analysis"""
    
    def analyze_spending(self, spending_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyze spending patterns and find savings
        
        Args:
            spending_data: List of {category, amount, usage, ...}
        
        Returns:
            Optimization recommendations
        """
        total_spend = sum(float(item.get('amount', 0)) for item in spending_data)
        savings_opportunities = []
        total_potential_savings = 0
        
        for item in spending_data:
            category = item.get('category', 'Unknown')
            amount = float(item.get('amount', 0))
            usage = float(item.get('usage_percentage', 100))
            
            # Find underutilized resources
            if usage < 50:
                potential_saving = amount * (1 - usage / 100) * 0.8  # 80% of unused capacity
                savings_opportunities.append({
                    'category': category,
                    'current_spend': amount,
                    'usage': usage,
                    'potential_saving': round(potential_saving, 2),
                    'recommendation': f"Reduce {category} capacity - only {usage}% utilized"
                })
                total_potential_savings += potential_saving
        
        return {
            'total_monthly_spend': round(total_spend, 2),
            'potential_monthly_savings': round(total_potential_savings, 2),
            'savings_percentage': round(total_potential_savings / total_spend * 100, 2) if total_spend > 0 else 0,
            'opportunities': savings_opportunities,
            'confidence': 0.75
        }


class CustomAIEngine:
    """
    Custom AI Engine - No pre-trained models
    Uses simple ML algorithms and rule-based logic
    """
    
    def __init__(self):
        """Initialize custom AI engine"""
        self.profitability_analyzer = SimpleProfitabilityAnalyzer()
        self.compliance_checker = SimpleComplianceChecker()
        self.churn_predictor = SimpleChurnPredictor()
        self.budget_optimizer = SimpleBudgetOptimizer()
        
        logger.info("✅ Custom AI Engine initialized (rule-based algorithms)")
    
    def analyze_profitability(self, client_data: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze client profitability"""
        return self.profitability_analyzer.analyze(client_data)
    
    def check_compliance(self, service_data: Dict[str, Any]) -> Dict[str, Any]:
        """Check SLA compliance"""
        return self.compliance_checker.check_compliance(service_data)
    
    def predict_churn(self, client_data: Dict[str, Any]) -> Dict[str, Any]:
        """Predict churn risk"""
        return self.churn_predictor.predict_churn(client_data)
    
    def optimize_budget(self, spending_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Optimize budget and find savings"""
        return self.budget_optimizer.analyze_spending(spending_data)
    
    def generate_insights(self, data_type: str, data: Any) -> Dict[str, Any]:
        """
        Generate insights based on data type
        
        Args:
            data_type: Type of analysis (profitability, compliance, churn, budget)
            data: Input data
        
        Returns:
            Analysis results with recommendations
        """
        if data_type == "profitability":
            return self.analyze_profitability(data)
        elif data_type == "compliance":
            return self.check_compliance(data)
        elif data_type == "churn":
            return self.predict_churn(data)
        elif data_type == "budget":
            return self.optimize_budget(data)
        else:
            return {"error": f"Unknown data type: {data_type}"}


# Singleton instance
_custom_ai_engine = None


def get_custom_ai_engine() -> CustomAIEngine:
    """Get or create custom AI engine instance"""
    global _custom_ai_engine
    
    if _custom_ai_engine is None:
        _custom_ai_engine = CustomAIEngine()
    
    return _custom_ai_engine
