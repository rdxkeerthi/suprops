#!/usr/bin/env python3
"""
IntelliCore Analytics Engine - Model Training Script
Trains all ML models with the provided dataset
"""

import sys
import json
import logging
from pathlib import Path

# Setup logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Add paths
sys.path.insert(0, str(Path(__file__).parent))

from custom_ai.advanced_ml_engine import get_advanced_ml_engine

def load_training_data(file_path: str) -> dict:
    """Load training data from JSON file"""
    logger.info(f"Loading training data from: {file_path}")
    
    with open(file_path, 'r') as f:
        data = json.load(f)
    
    logger.info(f"✅ Loaded training data:")
    logger.info(f"   - Profitability samples: {len(data.get('profitability', []))}")
    logger.info(f"   - Churn samples: {len(data.get('churn', []))}")
    logger.info(f"   - Time series samples: {len(data.get('timeseries', []))}")
    logger.info(f"   - Client samples: {len(data.get('clients', []))}")
    
    return data

def train_all_models():
    """Train all ML models"""
    print("=" * 70)
    print("🚀 IntelliCore Analytics Engine - Model Training")
    print("=" * 70)
    print()
    
    # Load training data (use large dataset if available)
    large_dataset_path = Path(__file__).parent.parent / "datasets" / "training_data_large.json"
    small_dataset_path = Path(__file__).parent.parent / "datasets" / "training_data.json"
    
    if large_dataset_path.exists():
        dataset_path = large_dataset_path
        logger.info("Using LARGE dataset (1200+ samples per category)")
    else:
        dataset_path = small_dataset_path
        logger.info("Using small dataset (30 samples per category)")
    
    if not dataset_path.exists():
        logger.error(f"❌ Dataset not found: {dataset_path}")
        logger.info("Creating sample dataset...")
        dataset_path.parent.mkdir(parents=True, exist_ok=True)
        
        # Create minimal dataset
        sample_data = {
            "profitability": [
                {"revenue": 10000, "cost": 7000, "contract_length": 12, "employee_count": 10},
                {"revenue": 20000, "cost": 14000, "contract_length": 24, "employee_count": 25},
                {"revenue": 30000, "cost": 21000, "contract_length": 36, "employee_count": 40},
            ],
            "churn": [
                {"satisfaction_score": 4.5, "payment_delays": 0, "support_tickets": 2, "churned": 0},
                {"satisfaction_score": 3.0, "payment_delays": 3, "support_tickets": 12, "churned": 1},
            ],
            "timeseries": [],
            "clients": []
        }
        
        with open(dataset_path, 'w') as f:
            json.dump(sample_data, f, indent=2)
        
        logger.info(f"✅ Created sample dataset: {dataset_path}")
    
    training_data = load_training_data(str(dataset_path))
    
    # Initialize engine
    print()
    logger.info("Initializing IntelliCore Analytics Engine...")
    engine = get_advanced_ml_engine()
    logger.info("✅ Engine initialized")
    
    # Train models
    print()
    print("=" * 70)
    print("📚 Training Models")
    print("=" * 70)
    print()
    
    engine.train_all(training_data)
    
    # Test trained models
    print()
    print("=" * 70)
    print("🧪 Testing Trained Models")
    print("=" * 70)
    print()
    
    # Test profitability
    logger.info("Testing Neural Network Profitability Analyzer...")
    test_client = {
        "name": "Test Corp",
        "revenue": 50000,
        "cost": 35000,
        "contract_length": 24,
        "employee_count": 50
    }
    result = engine.analyze_profitability(test_client)
    logger.info(f"✅ Profitability: {result['margin_percentage']}% margin, {result['status']}")
    logger.info(f"   Model: {result['model_type']}, Confidence: {result['confidence']}")
    
    # Test churn
    print()
    logger.info("Testing Ensemble Churn Predictor...")
    test_churn = {
        "name": "Test Inc",
        "satisfaction_score": 3.5,
        "payment_delays": 2,
        "support_tickets": 8,
        "contract_months_remaining": 6,
        "usage_trend": -1,
        "revenue": 40000
    }
    result = engine.predict_churn(test_churn)
    logger.info(f"✅ Churn: {result['churn_percentage']}% probability, {result['risk_level']} risk")
    logger.info(f"   Model: {result['model_type']}, Confidence: {result['confidence']}")
    
    # Summary
    print()
    print("=" * 70)
    print("✅ Training Complete")
    print("=" * 70)
    print()
    logger.info("All models trained successfully!")
    logger.info("Models are now ready for production use.")
    print()

if __name__ == "__main__":
    train_all_models()
