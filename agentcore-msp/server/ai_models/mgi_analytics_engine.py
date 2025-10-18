#!/usr/bin/env python3
"""
MGI Platform AI Analytics Engine
Comprehensive ML models for MSP Growth Intelligence Suite
"""

import numpy as np
import pandas as pd
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Dropout
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint
from sklearn.ensemble import RandomForestClassifier, IsolationForest, GradientBoostingClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, MinMaxScaler
from sklearn.metrics import accuracy_score, classification_report, mean_squared_error, mean_absolute_error
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.tsa.seasonal import seasonal_decompose
from typing import Dict, Any
import joblib
import json
import argparse
import logging
from datetime import datetime
import warnings
import sqlite3
import os

warnings.filterwarnings('ignore')

# Optional libraries (only used in advanced analysis paths)
try:
    import networkx as nx  # noqa: F401
except ImportError:
    nx = None

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class MGIAnalyticsEngine:
    """Main AI Analytics Engine for MGI Platform"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.models = {}
        self.scalers = {}
        self.model_metrics = {}
        self.drift_detectors = {}
        
        # Initialize models
        self.revenue_model = None
        self.lstm_revenue_model = None
        self.churn_model = None
        self.cost_model = None
        
        # Model parameters
        self.random_state = 42
        self.lstm_lookback = 12  # months
        self.lstm_forecast_horizon = 6  # months
        np.random.seed(self.random_state)
        tf.random.set_seed(self.random_state)
        
        # Initialize database for model persistence
        self.init_model_db()
        self.initialize_models()
        
        logger.info("MGI Analytics Engine initialized")
    
    def init_model_db(self):
        """Initialize SQLite database for model persistence and drift tracking"""
        self.db_path = os.path.join(os.path.dirname(__file__), 'mgi_models.db')
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Create tables for model metadata and drift detection
        cursor.execute(
            '''
            CREATE TABLE IF NOT EXISTS model_versions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                model_name TEXT NOT NULL,
                version TEXT NOT NULL,
                accuracy REAL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                model_path TEXT
            )
            '''
        )

        cursor.execute(
            '''
            CREATE TABLE IF NOT EXISTS drift_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                model_name TEXT NOT NULL,
                drift_score REAL,
                threshold REAL,
                is_drift INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                retrain_triggered INTEGER DEFAULT 0
            )
            '''
        )

        conn.commit()
        conn.close()

    def initialize_models(self):
        """Initialize ML models and scalers used across the engine."""
        self.models['churn_rf'] = RandomForestClassifier(
            n_estimators=150,
            max_depth=12,
            random_state=self.random_state
        )

        self.models['churn_gb'] = GradientBoostingClassifier(
            random_state=self.random_state
        )

        # Anomaly Detection for Cost Optimization
        self.models['cost_anomaly'] = IsolationForest(
            contamination=0.1,
            random_state=self.random_state
        )

        # Scalers for feature normalization
        self.scalers['churn'] = StandardScaler()
        self.scalers['cost'] = StandardScaler()

        self.logger.info("ML models initialized")

class ProfitabilityForecaster:
    """Financial Intelligence & Profitability Forecasting"""
    
    def __init__(self, engine: MGIAnalyticsEngine):
        self.engine = engine
        
    def forecast_revenue_arima(self, client_id: str, periods: int = 12) -> Dict:
        """
        Generate revenue forecast using ARIMA model
        
        Args:
            client_id: Client identifier
            periods: Number of periods to forecast
            
        Returns:
            Dictionary with forecast results
        """
        try:
            # Get historical revenue data
            conn = sqlite3.connect(self.engine.db_path)
            
            query = """
            SELECT 
                strftime('%Y-%m', created_at) as month,
                SUM(monthly_revenue) as revenue
            FROM services 
            WHERE client_id = ?
            GROUP BY strftime('%Y-%m', created_at)
            ORDER BY month
            """
            
            df = pd.read_sql_query(query, conn, params=[client_id])
            conn.close()
            
            if len(df) < 12:
                raise ValueError("Insufficient historical data for ARIMA forecasting")
            
            # Prepare time series
            df['month'] = pd.to_datetime(df['month'])
            df.set_index('month', inplace=True)
            ts = df['revenue']
            
            # Fit ARIMA model
            model = ARIMA(ts, order=(2, 1, 2))
            fitted_model = model.fit()
            
            # Generate forecast
            forecast = fitted_model.forecast(steps=periods)
            conf_int = fitted_model.get_forecast(steps=periods).conf_int()
            
            # Calculate trend and seasonality
            decomposition = seasonal_decompose(ts, model='additive', period=12)
            
            return {
                'client_id': client_id,
                'forecast_periods': periods,
                'forecasted_values': forecast.tolist(),
                'confidence_intervals': {
                    'lower': conf_int.iloc[:, 0].tolist(),
                    'upper': conf_int.iloc[:, 1].tolist()
                },
                'trend': decomposition.trend.dropna().tolist()[-6:],  # Last 6 months trend
                'seasonality': decomposition.seasonal.dropna().tolist()[-12:],  # Last year seasonality
                'model_aic': fitted_model.aic,
                'generated_at': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Revenue forecasting failed for client {client_id}: {str(e)}")
            raise
    
    def calculate_profitability_score(self, client_data: Dict) -> float:
        """
        Calculate comprehensive profitability score
        
        Args:
            client_data: Dictionary with client metrics
            
        Returns:
            Profitability score (0-100)
        """
        score = 50  # Base score
        
        # Revenue impact (30% weight)
        revenue = client_data.get('monthly_revenue', 0)
        if revenue > 10000:
            score += 15
        elif revenue > 5000:
            score += 10
        elif revenue < 1000:
            score -= 10
        
        # Margin impact (40% weight)
        margin = client_data.get('margin', 0.2)
        if margin > 0.4:
            score += 20
        elif margin > 0.25:
            score += 10
        elif margin < 0.15:
            score -= 15
        
        # Growth trend (20% weight)
        growth = client_data.get('revenue_growth', 0)
        if growth > 0.15:
            score += 10
        elif growth > 0.05:
            score += 5
        elif growth < -0.05:
            score -= 10
        
        # Risk factors (10% weight)
        churn_risk = client_data.get('churn_probability', 0.3)
        if churn_risk < 0.2:
            score += 5
        elif churn_risk > 0.6:
            score -= 10
        
        return max(0, min(100, score))

class ChurnPredictor:
    """Advanced Churn Prediction using ML"""
    
    def __init__(self, engine: MGIAnalyticsEngine):
        self.engine = engine
        
    def prepare_churn_features(self, client_id: str = None) -> pd.DataFrame:
        """
        Prepare features for churn prediction
        
        Args:
            client_id: Specific client ID or None for all clients
            
        Returns:
            DataFrame with features
        """
        conn = sqlite3.connect(self.engine.db_path)
        
        query = """
        SELECT 
            c.id,
            c.satisfaction_score,
            c.health_score,
            COUNT(s.id) as service_count,
            AVG(s.margin) as avg_margin,
            SUM(s.monthly_revenue) as total_revenue,
            COUNT(st.id) as support_tickets_30d,
            AVG(st.resolution_time) as avg_resolution_time,
            SUM(CASE WHEN st.priority = 'high' THEN 1 ELSE 0 END) as high_priority_tickets,
            julianday('now') - julianday(c.last_payment_date) as days_since_payment,
            julianday('now') - julianday(c.last_contact_date) as days_since_contact,
            julianday('now') - julianday(c.start_date) as client_age_days,
            c.churn_flag
        FROM clients c
        LEFT JOIN services s ON c.id = s.client_id
        LEFT JOIN support_tickets st ON c.id = st.client_id 
            AND st.created_at >= date('now', '-30 days')
        WHERE c.status = 'active'
        """ + (f" AND c.id = '{client_id}'" if client_id else "") + """
        GROUP BY c.id
        """
        
        df = pd.read_sql_query(query, conn)
        conn.close()
        
        # Fill missing values
        df.fillna({
            'satisfaction_score': 3.0,
            'health_score': 50,
            'service_count': 1,
            'avg_margin': 0.2,
            'total_revenue': 0,
            'support_tickets_30d': 0,
            'avg_resolution_time': 24,
            'high_priority_tickets': 0,
            'days_since_payment': 30,
            'days_since_contact': 7,
            'client_age_days': 30
        }, inplace=True)
        
        return df
    
    def train_churn_models(self) -> Dict:
        """
        Train churn prediction models
        
        Returns:
            Training results and metrics
        """
        try:
            # Prepare training data
            df = self.prepare_churn_features()
            
            if len(df) < 50:
                raise ValueError("Insufficient data for model training")
            
            # Feature selection
            feature_cols = [
                'satisfaction_score', 'health_score', 'service_count', 'avg_margin',
                'total_revenue', 'support_tickets_30d', 'avg_resolution_time',
                'high_priority_tickets', 'days_since_payment', 'days_since_contact',
                'client_age_days'
            ]
            
            X = df[feature_cols]
            y = df['churn_flag'].fillna(0)  # Assume no churn if not specified
            
            # Split data
            X_train, X_test, y_train, y_test = train_test_split(
                X, y, test_size=0.2, random_state=42, stratify=y
            )
            
            # Scale features
            X_train_scaled = self.engine.scalers['churn'].fit_transform(X_train)
            X_test_scaled = self.engine.scalers['churn'].transform(X_test)
            
            # Train Random Forest
            self.engine.models['churn_rf'].fit(X_train_scaled, y_train)
            rf_score = self.engine.models['churn_rf'].score(X_test_scaled, y_test)

            # Train Gradient Boosting
            self.engine.models['churn_gb'].fit(X_train_scaled, y_train)
            gb_score = self.engine.models['churn_gb'].score(X_test_scaled, y_test)

            # Feature importance from Random Forest
            rf_importance = dict(
                zip(feature_cols, self.engine.models['churn_rf'].feature_importances_)
            )

            return {
                'training_completed': True,
                'training_samples': len(X_train),
                'test_samples': len(X_test),
                'rf_accuracy': rf_score,
                'gb_accuracy': gb_score,
                'feature_importance': rf_importance,
                'trained_at': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Churn model training failed: {str(e)}")
            raise
    
    def predict_churn_probability(self, client_id: str) -> Dict:
        """
        Predict churn probability for a specific client
        
        Args:
            client_id: Client identifier
            
        Returns:
            Churn prediction results
        """
        try:
            # Get client features
            df = self.prepare_churn_features(client_id)
            
            if len(df) == 0:
                raise ValueError(f"Client {client_id} not found")
            
            feature_cols = [
                'satisfaction_score', 'health_score', 'service_count', 'avg_margin',
                'total_revenue', 'support_tickets_30d', 'avg_resolution_time',
                'high_priority_tickets', 'days_since_payment', 'days_since_contact',
                'client_age_days'
            ]
            
            X = df[feature_cols]
            X_scaled = self.engine.scalers['churn'].transform(X)
            
            # Get predictions from both models
            rf_prob = self.engine.models['churn_rf'].predict_proba(X_scaled)[0][1]
            gb_prob = self.engine.models['churn_gb'].predict_proba(X_scaled)[0][1]

            # Ensemble prediction (average)
            ensemble_prob = (rf_prob + gb_prob) / 2
            
            # Risk categorization
            if ensemble_prob > 0.7:
                risk_level = 'high'
            elif ensemble_prob > 0.4:
                risk_level = 'medium'
            else:
                risk_level = 'low'
            
            return {
                'client_id': client_id,
                'churn_probability': ensemble_prob,
                'risk_level': risk_level,
                'model_predictions': {
                    'random_forest': rf_prob,
                    'gradient_boosting': gb_prob
                },
                'confidence': min(abs(rf_prob - gb_prob), 0.9),  # Agreement between models
                'predicted_at': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Churn prediction failed for client {client_id}: {str(e)}")
            raise

class CostOptimizer:
    """IT Budget & Resource Optimization with ML"""
    
    def __init__(self, engine: MGIAnalyticsEngine):
        self.engine = engine
        
    def detect_spend_anomalies(self, company_id: str, lookback_months: int = 12) -> Dict:
        """
        Detect spending anomalies using Isolation Forest
        
        Args:
            company_id: Company identifier
            lookback_months: Months of historical data to analyze
            
        Returns:
            Anomaly detection results
        """
        try:
            conn = sqlite3.connect(self.engine.db_path)
            
            query = """
            SELECT 
                strftime('%Y-%m', expense_date) as month,
                department,
                category,
                SUM(amount) as total_spend
            FROM expenses 
            WHERE company_id = ? 
                AND expense_date >= date('now', '-{} months')
            GROUP BY strftime('%Y-%m', expense_date), department, category
            ORDER BY month
            """.format(lookback_months)
            
            df = pd.read_sql_query(query, conn, params=[company_id])
            conn.close()
            
            if len(df) < 20:
                raise ValueError("Insufficient expense data for anomaly detection")
            
            # Pivot data for anomaly detection
            pivot_df = df.pivot_table(
                index='month', 
                columns=['department', 'category'], 
                values='total_spend', 
                fill_value=0
            )
            
            # Scale features
            X_scaled = self.engine.scalers['cost'].fit_transform(pivot_df)
            
            # Detect anomalies
            anomaly_labels = self.engine.models['cost_anomaly'].fit_predict(X_scaled)
            anomaly_scores = self.engine.models['cost_anomaly'].score_samples(X_scaled)
            
            # Identify anomalous periods
            anomalies = []
            for i, (month, is_anomaly, score) in enumerate(zip(pivot_df.index, anomaly_labels, anomaly_scores)):
                if is_anomaly == -1:  # Anomaly detected
                    anomalies.append({
                        'month': month,
                        'anomaly_score': float(score),
                        'severity': 'high' if score < -0.5 else 'medium',
                        'total_spend': float(pivot_df.iloc[i].sum())
                    })
            
            return {
                'company_id': company_id,
                'analysis_period': f'{lookback_months} months',
                'anomalies_detected': len(anomalies),
                'anomalies': sorted(anomalies, key=lambda x: x['anomaly_score']),
                'normal_spend_range': {
                    'min': float(pivot_df.sum(axis=1).min()),
                    'max': float(pivot_df.sum(axis=1).max()),
                    'mean': float(pivot_df.sum(axis=1).mean())
                },
                'analyzed_at': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Anomaly detection failed for company {company_id}: {str(e)}")
            raise
    
    def optimize_saas_licenses(self, company_id: str) -> Dict:
        """
        Analyze SaaS license utilization and recommend optimizations
        
        Args:
            company_id: Company identifier
            
        Returns:
            License optimization recommendations
        """
        try:
            conn = sqlite3.connect(self.engine.db_path)
            
            query = """
            SELECT 
                sl.id,
                sl.vendor_name,
                sl.license_count,
                sl.monthly_cost,
                COUNT(slu.user_id) as active_users,
                (COUNT(slu.user_id) * 1.0 / sl.license_count) as utilization_rate
            FROM saas_licenses sl
            LEFT JOIN saas_license_usage slu ON sl.id = slu.license_id 
                AND slu.last_active >= date('now', '-30 days')
            WHERE sl.company_id = ? AND sl.status = 'active'
            GROUP BY sl.id
            """
            
            df = pd.read_sql_query(query, conn, params=[company_id])
            conn.close()
            
            if len(df) == 0:
                return {
                    'company_id': company_id,
                    'message': 'No SaaS licenses found',
                    'analyzed_at': datetime.now().isoformat()
                }
            
            # Calculate waste and optimization opportunities
            df['cost_per_license'] = df['monthly_cost'] / df['license_count']
            df['wasted_licenses'] = np.maximum(0, df['license_count'] - df['active_users'])
            df['wasted_cost'] = df['wasted_licenses'] * df['cost_per_license']
            df['optimization_potential'] = df['wasted_cost'] * 12  # Annual savings
            
            # Categorize licenses
            underutilized = df[df['utilization_rate'] < 0.3]
            optimized = df[(df['utilization_rate'] >= 0.3) & (df['utilization_rate'] <= 0.9)]
            overutilized = df[df['utilization_rate'] > 0.9]
            
            total_waste = df['wasted_cost'].sum()
            total_optimization_potential = df['optimization_potential'].sum()
            
            return {
                'company_id': company_id,
                'summary': {
                    'total_licenses': int(df['license_count'].sum()),
                    'total_monthly_cost': float(df['monthly_cost'].sum()),
                    'total_waste_monthly': float(total_waste),
                    'total_optimization_potential_annual': float(total_optimization_potential)
                },
                'utilization_analysis': {
                    'underutilized_count': len(underutilized),
                    'optimized_count': len(optimized),
                    'overutilized_count': len(overutilized)
                },
                'top_optimization_opportunities': underutilized.nlargest(5, 'optimization_potential')[
                    ['vendor_name', 'license_count', 'active_users', 'wasted_cost', 'optimization_potential']
                ].to_dict('records'),
                'analyzed_at': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"SaaS optimization failed for company {company_id}: {str(e)}")
            raise

class SalesIntelligence:
    """Sales & Marketing Growth Intelligence with NLP"""
    
    def __init__(self, engine: MGIAnalyticsEngine):
        self.engine = engine
        
    def analyze_campaign_roi(self, company_id: str) -> Dict:
        """
        Analyze marketing campaign ROI and effectiveness
        
        Args:
            company_id: Company identifier
            
        Returns:
            Campaign ROI analysis
        """
        try:
            conn = sqlite3.connect(self.engine.db_path)
            
            query = """
            SELECT 
                mc.id,
                mc.name,
                mc.type,
                mc.budget,
                mc.start_date,
                mc.end_date,
                COUNT(l.id) as leads_generated,
                COUNT(CASE WHEN l.status = 'converted' THEN 1 END) as conversions,
                SUM(CASE WHEN l.status = 'converted' THEN l.value ELSE 0 END) as revenue_generated
            FROM marketing_campaigns mc
            LEFT JOIN leads l ON mc.id = l.campaign_id
            WHERE mc.company_id = ?
                AND mc.end_date >= date('now', '-12 months')
            GROUP BY mc.id
            """
            
            df = pd.read_sql_query(query, conn, params=[company_id])
            conn.close()
            
            if len(df) == 0:
                return {
                    'company_id': company_id,
                    'message': 'No marketing campaigns found',
                    'analyzed_at': datetime.now().isoformat()
                }
            
            # Calculate ROI metrics
            df['conversion_rate'] = df['conversions'] / df['leads_generated'].replace(0, 1)
            df['roi'] = (df['revenue_generated'] - df['budget']) / df['budget'].replace(0, 1)
            df['cost_per_lead'] = df['budget'] / df['leads_generated'].replace(0, 1)
            df['cost_per_conversion'] = df['budget'] / df['conversions'].replace(0, 1)
            
            # Identify top performing campaigns
            top_roi_campaigns = df.nlargest(3, 'roi')
            top_conversion_campaigns = df.nlargest(3, 'conversion_rate')
            
            return {
                'company_id': company_id,
                'summary': {
                    'total_campaigns': len(df),
                    'total_budget': float(df['budget'].sum()),
                    'total_leads': int(df['leads_generated'].sum()),
                    'total_conversions': int(df['conversions'].sum()),
                    'total_revenue': float(df['revenue_generated'].sum()),
                    'overall_roi': float((df['revenue_generated'].sum() - df['budget'].sum()) / df['budget'].sum()),
                    'overall_conversion_rate': float(df['conversions'].sum() / df['leads_generated'].sum())
                },
                'top_roi_campaigns': top_roi_campaigns[['name', 'type', 'roi', 'revenue_generated']].to_dict('records'),
                'top_conversion_campaigns': top_conversion_campaigns[['name', 'type', 'conversion_rate', 'conversions']].to_dict('records'),
                'recommendations': self._generate_campaign_recommendations(df),
                'analyzed_at': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Campaign ROI analysis failed for company {company_id}: {str(e)}")
            raise
    
    def _generate_campaign_recommendations(self, campaign_df: pd.DataFrame) -> List[Dict]:
        """Generate campaign optimization recommendations"""
        recommendations = []
        
        # Low ROI campaigns
        low_roi_campaigns = campaign_df[campaign_df['roi'] < 0.5]
        if len(low_roi_campaigns) > 0:
            recommendations.append({
                'type': 'optimize_low_roi',
                'priority': 'high',
                'description': f'Optimize or discontinue {len(low_roi_campaigns)} low ROI campaigns',
                'affected_campaigns': low_roi_campaigns['name'].tolist()
            })
        
        # High performing campaigns to scale
        high_roi_campaigns = campaign_df[campaign_df['roi'] > 2.0]
        if len(high_roi_campaigns) > 0:
            recommendations.append({
                'type': 'scale_high_performers',
                'priority': 'medium',
                'description': f'Scale budget for {len(high_roi_campaigns)} high-performing campaigns',
                'affected_campaigns': high_roi_campaigns['name'].tolist()
            })
        
        return recommendations
    
    def analyze_lead_scoring(self, company_id: str) -> Dict:
        """
        Analyze and score leads using ML
        
        Args:
            company_id: Company identifier
            
        Returns:
            Lead scoring analysis
        """
        try:
            conn = sqlite3.connect(self.engine.db_path)
            
            query = """
            SELECT 
                l.id,
                l.source,
                l.industry,
                l.company_size,
                l.budget_range,
                l.engagement_score,
                l.email_opens,
                l.website_visits,
                l.content_downloads,
                l.demo_requests,
                CASE WHEN l.status = 'converted' THEN 1 ELSE 0 END as converted
            FROM leads l
            WHERE l.company_id = ?
                AND l.created_at >= date('now', '-6 months')
            """
            
            df = pd.read_sql_query(query, conn, params=[company_id])
            conn.close()
            
            if len(df) < 20:
                return {
                    'company_id': company_id,
                    'message': 'Insufficient lead data for scoring analysis',
                    'analyzed_at': datetime.now().isoformat()
                }
            
            # Calculate lead scores using weighted features
            weights = {
                'engagement_score': 0.25,
                'budget_range': 0.20,
                'demo_requests': 0.20,
                'content_downloads': 0.15,
                'website_visits': 0.10,
                'email_opens': 0.10
            }
            
            # Normalize features (0-100 scale)
            for feature in weights.keys():
                if feature in df.columns:
                    max_val = df[feature].max()
                    if max_val > 0:
                        df[f'{feature}_norm'] = (df[feature] / max_val) * 100
                    else:
                        df[f'{feature}_norm'] = 0
            
            # Calculate composite lead score
            df['lead_score'] = sum(
                df[f'{feature}_norm'] * weight 
                for feature, weight in weights.items() 
                if f'{feature}_norm' in df.columns
            )
            
            # Categorize leads
            df['score_category'] = pd.cut(
                df['lead_score'], 
                bins=[0, 30, 60, 100], 
                labels=['Low', 'Medium', 'High']
            )
            
            # Analyze conversion rates by score category
            conversion_by_score = df.groupby('score_category').agg({
                'converted': ['count', 'sum', 'mean']
            }).round(3)
            
            return {
                'company_id': company_id,
                'summary': {
                    'total_leads': len(df),
                    'average_lead_score': float(df['lead_score'].mean()),
                    'high_score_leads': int((df['score_category'] == 'High').sum()),
                    'conversion_rate': float(df['converted'].mean())
                },
                'score_distribution': df['score_category'].value_counts().to_dict(),
                'conversion_by_score': conversion_by_score.to_dict(),
                'top_leads': df.nlargest(10, 'lead_score')[['id', 'source', 'lead_score', 'converted']].to_dict('records'),
                'analyzed_at': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Lead scoring analysis failed for company {company_id}: {str(e)}")
            raise

def main():
    """Main function for testing the analytics engine"""
    
    # Initialize the analytics engine
    engine = MGIAnalyticsEngine()
    
    # Initialize components
    profitability = ProfitabilityForecaster(engine)
    churn_predictor = ChurnPredictor(engine)
    cost_optimizer = CostOptimizer(engine)
    sales_intelligence = SalesIntelligence(engine)
    
    logger.info("MGI Analytics Engine components initialized successfully")
    
    # Example usage (uncomment to test)
    # try:
    #     # Train churn models
    #     churn_results = churn_predictor.train_churn_models()
    #     logger.info(f"Churn models trained: {churn_results}")
    #     
    #     # Generate revenue forecast
    #     forecast = profitability.forecast_revenue_arima('client_123', 12)
    #     logger.info(f"Revenue forecast generated: {forecast}")
    #     
    # except Exception as e:
    #     logger.error(f"Testing failed: {str(e)}")

if __name__ == "__main__":
    main()
