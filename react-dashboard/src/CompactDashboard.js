import React, { useState, useEffect } from 'react';
import './CompactDashboard.css';
import ChatWidget from './ChatWidget';
import { PieChart, BarChart, GaugeChart, DonutChart } from './Charts';
import { EnhancedLineChart } from './EnhancedLineChart';

function CompactDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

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
      setLoading(false);
    } catch (err) {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return <div className="loading">Loading...</div>;
  }

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return `$${value.toFixed(0)}`;
  };

  // Prepare chart data
  const profitabilityData = [
    { label: 'Highly Profitable', value: data.profitability_distribution.highly_profitable },
    { label: 'Profitable', value: data.profitability_distribution.profitable },
    { label: 'Low Margin', value: data.profitability_distribution.low_margin }
  ];

  const churnData = [
    { label: 'Critical', value: data.churn_distribution.critical, color: '#ef4444' },
    { label: 'High', value: data.churn_distribution.high, color: '#f97316' },
    { label: 'Medium', value: data.churn_distribution.medium, color: '#eab308' },
    { label: 'Low', value: data.churn_distribution.low, color: '#22c55e' }
  ];

  // Use real monthly revenue data from API (past year + current + future predictions)
  const monthlyData = data.monthly_revenue ? data.monthly_revenue.map(item => ({
    label: item.month_short,
    fullLabel: item.month,
    value: item.actual_revenue ? item.actual_revenue / 1000 : item.predicted_revenue / 1000,
    type: item.type,
    confidence: item.confidence,
    isPrediction: item.type === 'future'
  })) : [];

  const topClients = data.clients.sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  const revenueByClient = topClients.map(c => ({
    label: c.client_name.split(' ')[0],
    value: c.revenue / 1000,
    color: '#8b5cf6'
  }));

  return (
    <div className="compact-dashboard">
      {/* Header */}
      <div className="compact-header">
        <h1>IntelliCore Analytics Dashboard</h1>
        <div className="live-indicator">
          <span className="pulse"></span>
          Live • {new Date(data.timestamp).toLocaleTimeString()}
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-row">
        <div className="kpi-box">
          <div className="kpi-value">{formatCurrency(data.kpis.total_revenue)}</div>
          <div className="kpi-label">Total Revenue</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-value">{formatCurrency(data.kpis.total_profit)}</div>
          <div className="kpi-label">Total Profit</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-value">{data.kpis.total_clients}</div>
          <div className="kpi-label">Total Clients</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-value">{data.kpis.average_margin.toFixed(1)}%</div>
          <div className="kpi-label">Avg Margin</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-value">{data.kpis.high_risk_clients}</div>
          <div className="kpi-label">High Risk</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-value">{data.kpis.average_satisfaction.toFixed(1)}</div>
          <div className="kpi-label">Satisfaction</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="charts-grid">
        <div className="chart-box">
          <DonutChart
            data={profitabilityData}
            title="Profitability"
            subtitle="Client Distribution"
          />
        </div>

        <div className="chart-box">
          <PieChart
            data={churnData}
            title="Churn Risk"
            subtitle="Risk Levels"
          />
        </div>

        <div className="chart-box">
          <GaugeChart
            value={data.kpis.average_margin}
            max={50}
            title="Avg Margin"
            subtitle="Target: 30%"
          />
        </div>

        <div className="chart-box wide">
          <EnhancedLineChart
            data={monthlyData}
            title="Monthly Revenue Trend"
            subtitle={`Past Year → Current → ML Predictions (${data.kpis.predicted_growth_rate > 0 ? '+' : ''}${data.kpis.predicted_growth_rate}% Growth)`}
            showStats={true}
          />
        </div>

        <div className="chart-box wide">
          <BarChart
            data={revenueByClient}
            title="Top 10 Clients by Revenue"
            subtitle="Revenue in thousands"
            horizontal={true}
          />
        </div>
      </div>

      {/* Client Table */}
      <div className="table-section">
        <h3>Real-time Client Analytics ({data.clients.length} Companies)</h3>
        <div className="table-scroll">
          <table className="compact-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Revenue</th>
                <th>Profit</th>
                <th>Margin</th>
                <th>Status</th>
                <th>Churn Risk</th>
                <th>Risk Level</th>
                <th>Satisfaction</th>
                <th>ML Conf</th>
              </tr>
            </thead>
            <tbody>
              {data.clients.map((client) => (
                <tr key={client.client_id}>
                  <td className="company-name">{client.client_name}</td>
                  <td>{formatCurrency(client.revenue)}</td>
                  <td>{formatCurrency(client.profit)}</td>
                  <td>
                    <span className={`badge margin ${client.margin_percentage > 30 ? 'high' : client.margin_percentage > 15 ? 'med' : 'low'}`}>
                      {client.margin_percentage.toFixed(1)}%
                    </span>
                  </td>
                  <td>
                    <span className={`badge status ${client.profitability_status.includes('Highly') ? 'success' : 'warning'}`}>
                      {client.profitability_status.split(' ')[0]}
                    </span>
                  </td>
                  <td>
                    <span className={`badge churn ${client.churn_probability > 0.7 ? 'critical' : client.churn_probability > 0.5 ? 'high' : client.churn_probability > 0.3 ? 'med' : 'low'}`}>
                      {client.churn_percentage.toFixed(0)}%
                    </span>
                  </td>
                  <td>
                    <span className={`badge risk ${client.churn_risk_level.toLowerCase()}`}>
                      {client.churn_risk_level}
                    </span>
                  </td>
                  <td>{client.satisfaction_score.toFixed(1)} ⭐</td>
                  <td>{(client.ml_confidence * 100).toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ChatWidget />
    </div>
  );
}

export default CompactDashboard;
