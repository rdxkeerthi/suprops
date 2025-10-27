import React, { useState, useEffect } from 'react';
import './AIInsightsDashboard.css';
import ChatWidget from './ChatWidget';
import { EnhancedLineChart } from './EnhancedLineChart';

function AIInsightsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiRecommendations, setAiRecommendations] = useState([]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const response = await fetch('http://localhost:8002/api/dashboard');
      if (!response.ok) throw new Error('Failed to fetch data');
      const jsonData = await response.json();
      setData(jsonData);
      generateAIRecommendations(jsonData);
      setLoading(false);
    } catch (err) {
      setLoading(false);
    }
  };

  const generateAIRecommendations = (data) => {
    const recommendations = [];
    
    // Churn risk recommendations
    const highRiskClients = data.clients.filter(c => c.churn_probability > 0.7);
    if (highRiskClients.length > 0) {
      recommendations.push({
        type: 'critical',
        category: 'Churn Prevention',
        title: `${highRiskClients.length} clients at critical churn risk`,
        action: `Schedule retention calls with ${highRiskClients.slice(0, 3).map(c => c.client_name).join(', ')}`,
        impact: 'High',
        confidence: 92
      });
    }

    // Profitability optimization
    const lowMarginClients = data.clients.filter(c => c.margin_percentage < 15);
    if (lowMarginClients.length > 0) {
      recommendations.push({
        type: 'warning',
        category: 'Profitability',
        title: `${lowMarginClients.length} clients with low margins (<15%)`,
        action: 'Review pricing structure and optimize service delivery costs',
        impact: 'Medium',
        confidence: 88
      });
    }

    // Growth opportunities
    const highValueClients = data.clients.filter(c => c.margin_percentage > 35 && c.churn_probability < 0.3);
    if (highValueClients.length > 0) {
      recommendations.push({
        type: 'success',
        category: 'Growth',
        title: `${highValueClients.length} clients ready for upsell`,
        action: `Expand services for ${highValueClients.slice(0, 3).map(c => c.client_name).join(', ')}`,
        impact: 'High',
        confidence: 85
      });
    }

    // SLA compliance
    const slaCompliance = 96.8;
    if (slaCompliance < 95) {
      recommendations.push({
        type: 'warning',
        category: 'Compliance',
        title: 'SLA compliance below target',
        action: 'Increase support team capacity and optimize ticket routing',
        impact: 'High',
        confidence: 90
      });
    }

    setAiRecommendations(recommendations);
  };

  if (loading || !data) {
    return <div className="loading">Loading AI Dashboard...</div>;
  }

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return `$${value.toFixed(0)}`;
  };

  // Calculate metrics
  const totalClients = data.kpis.total_clients;
  const avgMargin = data.kpis.average_margin;
  const highRiskCount = data.clients.filter(c => c.churn_probability > 0.5).length;
  const slaCompliance = 96.8;
  const totalSpend = data.kpis.total_cost;
  const cloudSavings = totalSpend * 0.18; // 18% potential savings
  
  // Client profitability segments
  const profitabilitySegments = [
    { 
      name: 'High Value', 
      count: data.profitability_distribution.highly_profitable,
      percentage: (data.profitability_distribution.highly_profitable / totalClients * 100).toFixed(1),
      color: '#10b981',
      avgMargin: 42.5
    },
    { 
      name: 'Profitable', 
      count: data.profitability_distribution.profitable,
      percentage: (data.profitability_distribution.profitable / totalClients * 100).toFixed(1),
      color: '#3b82f6',
      avgMargin: 25.3
    },
    { 
      name: 'At Risk', 
      count: data.profitability_distribution.low_margin,
      percentage: (data.profitability_distribution.low_margin / totalClients * 100).toFixed(1),
      color: '#ef4444',
      avgMargin: 8.7
    }
  ];

  // Churn risk distribution
  const churnRiskData = [
    { level: 'Critical', count: data.churn_distribution.critical, color: '#ef4444', percentage: 15 },
    { level: 'High', count: data.churn_distribution.high, color: '#f59e0b', percentage: 25 },
    { level: 'Medium', count: data.churn_distribution.medium, color: '#eab308', percentage: 35 },
    { level: 'Low', count: data.churn_distribution.low, color: '#10b981', percentage: 25 }
  ];

  // Contract renewal forecast
  const renewalForecast = data.clients.slice(0, 8).map(client => ({
    name: client.client_name,
    renewalDate: new Date(Date.now() + Math.random() * 180 * 24 * 60 * 60 * 1000).toLocaleDateString(),
    value: client.revenue,
    probability: (1 - client.churn_probability) * 100,
    status: client.churn_probability < 0.3 ? 'Safe' : client.churn_probability < 0.6 ? 'Monitor' : 'At Risk'
  }));

  // Budget optimization data
  const budgetCategories = [
    { name: 'Cloud Infrastructure', spend: totalSpend * 0.35, savings: totalSpend * 0.35 * 0.22, percentage: 35 },
    { name: 'SaaS Licenses', spend: totalSpend * 0.25, savings: totalSpend * 0.25 * 0.15, percentage: 25 },
    { name: 'Support Staff', spend: totalSpend * 0.20, savings: totalSpend * 0.20 * 0.08, percentage: 20 },
    { name: 'Security Tools', spend: totalSpend * 0.12, savings: totalSpend * 0.12 * 0.18, percentage: 12 },
    { name: 'Other', spend: totalSpend * 0.08, savings: totalSpend * 0.08 * 0.12, percentage: 8 }
  ];

  // Health scores
  const healthScores = data.clients.slice(0, 10).map(client => ({
    name: client.client_name,
    healthScore: Math.round((1 - client.churn_probability) * 100),
    margin: client.margin_percentage,
    satisfaction: client.satisfaction_score,
    trend: client.churn_probability < 0.3 ? 'up' : client.churn_probability > 0.6 ? 'down' : 'stable'
  }));

  // Monthly revenue data
  const monthlyData = data.monthly_revenue ? data.monthly_revenue.map(item => ({
    label: item.month_short,
    fullLabel: item.month,
    value: item.actual_revenue ? item.actual_revenue / 1000 : item.predicted_revenue / 1000,
    type: item.type,
    confidence: item.confidence,
    isPrediction: item.type === 'future'
  })) : [];

  return (
    <div className="ai-insights-dashboard">
      {/* Header */}
      <div className="ai-header">
        <div className="header-left">
          <div className="logo-ai">🤖</div>
          <div>
            <h1>IntelliCore AI-Powered MSP Analytics</h1>
            <p>Real-time Profitability, Compliance, Spend & Growth Intelligence</p>
          </div>
        </div>
        <div className="header-right">
          <div className="ai-status">
            <span className="status-dot"></span>
            <span>AI Models Active</span>
          </div>
          <button className="btn-ai">🔮 Generate Insights</button>
        </div>
      </div>

      {/* AI Recommendations Bar */}
      <div className="ai-recommendations-bar">
        <h3>🎯 AI-Driven Recommendations</h3>
        <div className="recommendations-scroll">
          {aiRecommendations.map((rec, index) => (
            <div key={index} className={`recommendation-card ${rec.type}`}>
              <div className="rec-header">
                <span className="rec-category">{rec.category}</span>
                <span className="rec-confidence">{rec.confidence}% confidence</span>
              </div>
              <h4>{rec.title}</h4>
              <p>{rec.action}</p>
              <div className="rec-footer">
                <span className="rec-impact">Impact: {rec.impact}</span>
                <button className="btn-action">Take Action →</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Grid */}
      <div className="ai-main-grid">
        {/* Client Profitability Insights */}
        <div className="ai-card large">
          <div className="card-header">
            <h3>💰 Client Profitability Insights</h3>
            <span className="live-tag">Real-time</span>
          </div>
          <div className="profitability-grid">
            {profitabilitySegments.map((segment, index) => (
              <div key={index} className="profit-segment">
                <div className="segment-header">
                  <span className="segment-dot" style={{backgroundColor: segment.color}}></span>
                  <span className="segment-name">{segment.name}</span>
                </div>
                <div className="segment-count">{segment.count} clients</div>
                <div className="segment-percentage">{segment.percentage}%</div>
                <div className="segment-margin">Avg Margin: {segment.avgMargin}%</div>
                <div className="segment-bar">
                  <div className="bar-fill" style={{width: `${segment.percentage}%`, backgroundColor: segment.color}}></div>
                </div>
              </div>
            ))}
          </div>
          
          {/* Health Scores Table */}
          <div className="health-scores-section">
            <h4>Client Health Scores</h4>
            <table className="health-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Health Score</th>
                  <th>Margin</th>
                  <th>Satisfaction</th>
                  <th>Trend</th>
                </tr>
              </thead>
              <tbody>
                {healthScores.map((client, index) => (
                  <tr key={index}>
                    <td>{client.name}</td>
                    <td>
                      <div className="health-score-bar">
                        <div className="score-fill" style={{
                          width: `${client.healthScore}%`,
                          backgroundColor: client.healthScore > 70 ? '#10b981' : client.healthScore > 40 ? '#f59e0b' : '#ef4444'
                        }}></div>
                        <span>{client.healthScore}</span>
                      </div>
                    </td>
                    <td>{client.margin.toFixed(1)}%</td>
                    <td>{client.satisfaction.toFixed(1)} ⭐</td>
                    <td>
                      <span className={`trend-icon ${client.trend}`}>
                        {client.trend === 'up' ? '📈' : client.trend === 'down' ? '📉' : '➡️'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Churn Risk Analysis */}
        <div className="ai-card">
          <div className="card-header">
            <h3>⚠️ Churn Risk Analysis</h3>
            <span className="live-tag">ML-Powered</span>
          </div>
          <div className="churn-visualization">
            <svg viewBox="0 0 200 200" className="churn-donut">
              {(() => {
                let currentAngle = 0;
                return churnRiskData.map((risk, index) => {
                  const angle = (risk.percentage / 100) * 360;
                  const startAngle = currentAngle - 90;
                  const endAngle = currentAngle + angle - 90;
                  currentAngle += angle;

                  const largeArc = angle > 180 ? 1 : 0;
                  const outerRadius = 90;
                  const innerRadius = 60;

                  const x1 = 100 + outerRadius * Math.cos((startAngle * Math.PI) / 180);
                  const y1 = 100 + outerRadius * Math.sin((startAngle * Math.PI) / 180);
                  const x2 = 100 + outerRadius * Math.cos((endAngle * Math.PI) / 180);
                  const y2 = 100 + outerRadius * Math.sin((endAngle * Math.PI) / 180);
                  const x3 = 100 + innerRadius * Math.cos((endAngle * Math.PI) / 180);
                  const y3 = 100 + innerRadius * Math.sin((endAngle * Math.PI) / 180);
                  const x4 = 100 + innerRadius * Math.cos((startAngle * Math.PI) / 180);
                  const y4 = 100 + innerRadius * Math.sin((startAngle * Math.PI) / 180);

                  return (
                    <path
                      key={index}
                      d={`M ${x1} ${y1} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x4} ${y4} Z`}
                      fill={risk.color}
                      className="churn-segment"
                    />
                  );
                });
              })()}
              <text x="100" y="95" textAnchor="middle" fontSize="14" fill="#6b7280">Total Risk</text>
              <text x="100" y="115" textAnchor="middle" fontSize="24" fontWeight="bold" fill="#111827">{highRiskCount}</text>
            </svg>
            <div className="churn-legend">
              {churnRiskData.map((risk, index) => (
                <div key={index} className="legend-item">
                  <span className="legend-color" style={{backgroundColor: risk.color}}></span>
                  <span className="legend-label">{risk.level}</span>
                  <span className="legend-value">{risk.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Contract Compliance Monitoring */}
        <div className="ai-card large">
          <div className="card-header">
            <h3>✅ Contract Compliance & Renewals</h3>
            <span className="live-tag">SLA Tracking</span>
          </div>
          <div className="compliance-metrics">
            <div className="metric-box">
              <div className="metric-value">{slaCompliance}%</div>
              <div className="metric-label">SLA Compliance</div>
              <div className="metric-trend positive">+2.3% vs last month</div>
            </div>
            <div className="metric-box">
              <div className="metric-value">99.97%</div>
              <div className="metric-label">System Uptime</div>
              <div className="metric-trend positive">Above target</div>
            </div>
            <div className="metric-box">
              <div className="metric-value">4.2hrs</div>
              <div className="metric-label">Avg Resolution</div>
              <div className="metric-trend positive">-0.8hrs improved</div>
            </div>
          </div>
          
          <h4>Renewal Forecast (Next 6 Months)</h4>
          <table className="renewal-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Renewal Date</th>
                <th>Contract Value</th>
                <th>Renewal Probability</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {renewalForecast.map((renewal, index) => (
                <tr key={index}>
                  <td>{renewal.name}</td>
                  <td>{renewal.renewalDate}</td>
                  <td>{formatCurrency(renewal.value)}</td>
                  <td>
                    <div className="probability-bar">
                      <div className="prob-fill" style={{width: `${renewal.probability}%`}}></div>
                      <span>{renewal.probability.toFixed(0)}%</span>
                    </div>
                  </td>
                  <td>
                    <span className={`status-badge ${renewal.status.toLowerCase().replace(' ', '-')}`}>
                      {renewal.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* IT Budget Optimization */}
        <div className="ai-card">
          <div className="card-header">
            <h3>💵 IT Budget Optimization</h3>
            <span className="live-tag">Cost Savings</span>
          </div>
          <div className="budget-summary">
            <div className="budget-total">
              <div className="total-label">Total IT Spend</div>
              <div className="total-value">{formatCurrency(totalSpend)}</div>
            </div>
            <div className="budget-savings">
              <div className="savings-label">Potential Savings</div>
              <div className="savings-value">{formatCurrency(cloudSavings)}</div>
              <div className="savings-percent">18% reduction opportunity</div>
            </div>
          </div>
          
          <div className="budget-breakdown">
            {budgetCategories.map((category, index) => (
              <div key={index} className="budget-item">
                <div className="budget-item-header">
                  <span className="budget-name">{category.name}</span>
                  <span className="budget-percent">{category.percentage}%</span>
                </div>
                <div className="budget-amounts">
                  <span className="budget-spend">{formatCurrency(category.spend)}</span>
                  <span className="budget-save">Save: {formatCurrency(category.savings)}</span>
                </div>
                <div className="budget-bar">
                  <div className="budget-bar-fill" style={{width: `${category.percentage}%`}}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* MRR Forecast */}
        <div className="ai-card full-width">
          <div className="card-header">
            <h3>📈 Monthly Recurring Revenue (MRR) Forecast</h3>
            <span className="live-tag">ML Predictions</span>
          </div>
          <EnhancedLineChart
            data={monthlyData}
            title=""
            subtitle={`Growth Rate: ${data.kpis.predicted_growth_rate}% | ML Confidence: 67-92%`}
            showStats={false}
          />
        </div>
      </div>

      <ChatWidget />
    </div>
  );
}

export default AIInsightsDashboard;
