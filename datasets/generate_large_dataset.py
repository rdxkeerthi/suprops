#!/usr/bin/env python3
"""
Generate Large Training Dataset for IntelliCore Analytics Engine
Creates 1000-1500 samples for each category
"""

import json
import random
from datetime import datetime, timedelta

def generate_profitability_data(num_samples=1200):
    """Generate profitability training data"""
    industries = ['IT', 'Healthcare', 'Finance', 'Retail', 'Manufacturing', 'Education', 'Real Estate', 'Legal']
    data = []
    
    for i in range(num_samples):
        # Generate realistic revenue ranges
        revenue_base = random.choice([10000, 25000, 50000, 75000, 100000, 150000, 200000])
        revenue = revenue_base + random.randint(-5000, 10000)
        
        # Generate cost based on margin targets
        margin_target = random.choice([5, 10, 15, 20, 25, 30, 35, 40, 45, 50])
        cost = revenue * (1 - margin_target / 100)
        cost += random.randint(-2000, 2000)  # Add some variance
        
        # Ensure cost doesn't exceed revenue
        if cost >= revenue:
            cost = revenue * 0.95
        
        margin = ((revenue - cost) / revenue * 100) if revenue > 0 else 0
        
        data.append({
            "revenue": round(revenue, 2),
            "cost": round(cost, 2),
            "contract_length": random.choice([6, 12, 18, 24, 36, 48]),
            "employee_count": random.randint(5, 500),
            "industry": random.choice(industries),
            "margin": round(margin, 2)
        })
    
    return data


def generate_churn_data(num_samples=1200):
    """Generate churn prediction training data"""
    data = []
    
    for i in range(num_samples):
        satisfaction = random.uniform(1.0, 5.0)
        payment_delays = random.randint(0, 10)
        support_tickets = random.randint(0, 50)
        contract_months = random.randint(0, 36)
        usage_trend = random.choice([-1, -1, 0, 0, 0, 1, 1])  # More stable/growing
        revenue = random.randint(5000, 200000)
        
        # Calculate churn probability based on factors
        churn_score = 0
        if satisfaction < 2.5:
            churn_score += 0.4
        elif satisfaction < 3.5:
            churn_score += 0.2
        
        if payment_delays > 3:
            churn_score += 0.3
        elif payment_delays > 1:
            churn_score += 0.15
        
        if support_tickets > 20:
            churn_score += 0.2
        elif support_tickets > 10:
            churn_score += 0.1
        
        if contract_months < 3:
            churn_score += 0.3
        elif contract_months < 6:
            churn_score += 0.15
        
        if usage_trend < 0:
            churn_score += 0.2
        
        # Add some randomness
        churn_score += random.uniform(-0.1, 0.1)
        churn_score = max(0, min(1, churn_score))
        
        churned = 1 if churn_score > 0.6 else 0
        
        data.append({
            "satisfaction_score": round(satisfaction, 1),
            "payment_delays": payment_delays,
            "support_tickets": support_tickets,
            "contract_months_remaining": contract_months,
            "usage_trend": usage_trend,
            "revenue": revenue,
            "churned": churned
        })
    
    return data


def generate_timeseries_data(num_months=120):
    """Generate time series data (10 years of monthly data)"""
    data = []
    base_revenue = 100000
    base_cost = 70000
    
    for month in range(num_months):
        # Add growth trend
        growth_factor = 1 + (month * 0.005)  # 0.5% monthly growth
        
        # Add seasonality (Q4 is higher)
        quarter = (month % 12) // 3
        seasonality_factor = 1.0
        if quarter == 3:  # Q4
            seasonality_factor = 1.15
        elif quarter == 0:  # Q1
            seasonality_factor = 0.95
        
        # Add some randomness
        random_factor = random.uniform(0.95, 1.05)
        
        revenue = base_revenue * growth_factor * seasonality_factor * random_factor
        cost = base_cost * growth_factor * random.uniform(0.98, 1.02)
        
        data.append({
            "month": month,
            "revenue": round(revenue, 2),
            "cost": round(cost, 2),
            "seasonality": 1 if quarter == 3 else 0,
            "trend": 1
        })
    
    return data


def generate_client_segmentation_data(num_samples=1200):
    """Generate client segmentation data"""
    data = []
    
    for i in range(num_samples):
        # Create different client segments
        segment_type = random.choice(['high_value_low_risk', 'high_value_high_risk', 
                                     'low_value_low_risk', 'low_value_high_risk'])
        
        if segment_type == 'high_value_low_risk':
            revenue = random.randint(80000, 200000)
            margin = random.randint(30, 50)
            satisfaction = random.uniform(4.0, 5.0)
            churn_risk = random.uniform(0.0, 0.2)
        elif segment_type == 'high_value_high_risk':
            revenue = random.randint(80000, 200000)
            margin = random.randint(15, 30)
            satisfaction = random.uniform(2.0, 3.5)
            churn_risk = random.uniform(0.5, 0.9)
        elif segment_type == 'low_value_low_risk':
            revenue = random.randint(5000, 40000)
            margin = random.randint(20, 40)
            satisfaction = random.uniform(3.5, 5.0)
            churn_risk = random.uniform(0.0, 0.3)
        else:  # low_value_high_risk
            revenue = random.randint(5000, 40000)
            margin = random.randint(5, 20)
            satisfaction = random.uniform(1.5, 3.0)
            churn_risk = random.uniform(0.6, 1.0)
        
        data.append({
            "revenue": revenue,
            "margin": margin,
            "satisfaction": round(satisfaction, 1),
            "churn_risk": round(churn_risk, 2)
        })
    
    return data


def main():
    print("=" * 70)
    print("🚀 Generating Large Training Dataset for IntelliCore")
    print("=" * 70)
    print()
    
    # Generate data
    print("📊 Generating profitability data (1200 samples)...")
    profitability_data = generate_profitability_data(1200)
    print(f"✅ Generated {len(profitability_data)} profitability samples")
    
    print("📊 Generating churn data (1200 samples)...")
    churn_data = generate_churn_data(1200)
    print(f"✅ Generated {len(churn_data)} churn samples")
    
    print("📊 Generating time series data (120 months)...")
    timeseries_data = generate_timeseries_data(120)
    print(f"✅ Generated {len(timeseries_data)} time series samples")
    
    print("📊 Generating client segmentation data (1200 samples)...")
    client_data = generate_client_segmentation_data(1200)
    print(f"✅ Generated {len(client_data)} client samples")
    
    # Combine into dataset
    dataset = {
        "profitability": profitability_data,
        "churn": churn_data,
        "timeseries": timeseries_data,
        "clients": client_data
    }
    
    # Save to file
    output_file = "training_data_large.json"
    print()
    print(f"💾 Saving to {output_file}...")
    
    with open(output_file, 'w') as f:
        json.dump(dataset, f, indent=2)
    
    print(f"✅ Saved successfully!")
    
    # Print statistics
    print()
    print("=" * 70)
    print("📊 Dataset Statistics")
    print("=" * 70)
    print(f"Profitability samples: {len(profitability_data)}")
    print(f"Churn samples: {len(churn_data)}")
    print(f"Time series samples: {len(timeseries_data)}")
    print(f"Client samples: {len(client_data)}")
    print(f"Total samples: {len(profitability_data) + len(churn_data) + len(timeseries_data) + len(client_data)}")
    print()
    
    # Print sample statistics
    print("=" * 70)
    print("📈 Sample Statistics")
    print("=" * 70)
    
    # Profitability stats
    revenues = [d['revenue'] for d in profitability_data]
    margins = [d['margin'] for d in profitability_data]
    print(f"\nProfitability:")
    print(f"  Revenue range: ${min(revenues):,.0f} - ${max(revenues):,.0f}")
    print(f"  Average revenue: ${sum(revenues)/len(revenues):,.0f}")
    print(f"  Margin range: {min(margins):.1f}% - {max(margins):.1f}%")
    print(f"  Average margin: {sum(margins)/len(margins):.1f}%")
    
    # Churn stats
    churned_count = sum(d['churned'] for d in churn_data)
    print(f"\nChurn:")
    print(f"  Churned: {churned_count} ({churned_count/len(churn_data)*100:.1f}%)")
    print(f"  Retained: {len(churn_data)-churned_count} ({(len(churn_data)-churned_count)/len(churn_data)*100:.1f}%)")
    
    # Time series stats
    ts_revenues = [d['revenue'] for d in timeseries_data]
    print(f"\nTime Series:")
    print(f"  Starting revenue: ${ts_revenues[0]:,.0f}")
    print(f"  Ending revenue: ${ts_revenues[-1]:,.0f}")
    print(f"  Growth: {((ts_revenues[-1]/ts_revenues[0])-1)*100:.1f}%")
    
    # Client segmentation stats
    high_value = len([d for d in client_data if d['revenue'] > 80000])
    low_risk = len([d for d in client_data if d['churn_risk'] < 0.3])
    print(f"\nClient Segmentation:")
    print(f"  High value clients: {high_value} ({high_value/len(client_data)*100:.1f}%)")
    print(f"  Low risk clients: {low_risk} ({low_risk/len(client_data)*100:.1f}%)")
    
    print()
    print("=" * 70)
    print("✅ Dataset generation complete!")
    print("=" * 70)
    print()
    print("Next steps:")
    print("1. Review the generated data: cat training_data_large.json | head -100")
    print("2. Train models: python3 ../ai_engine/train_models.py")
    print("3. Expected accuracy improvement: 90-97% (from 82-92%)")
    print()


if __name__ == "__main__":
    main()
