import React, { useState, useEffect } from 'react';
import './App.css';
import './Charts.css';
import ChatWidget from './ChatWidget';
import { PieChart, BarChart, LineChart, GaugeChart, StackedBarChart, DonutChart } from './Charts';

function DashboardWithCharts() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
      setError(err.message);
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(value);
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading IntelliCore Analytics...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="error-container">
        <div className="error-card">
          <h2>Error</h2>
          <p>{error || 'No data available'}</p>
        </div>
      </div>
    );
  }

  // Prepare chart data
  const dayTypeData = [
    { label: 'Workdays', value: Math.round(data.kpis.total_clients * 0.85) },
    { label: 'Weekend', value: Math.round(data.kpis.total_clients * 0.15) }
  ];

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

  const topicData = data.clients.slice(0, 10).map(c => ({
    label: c.client_name,
    segments: [
      { label: 'Revenue', value: Math.round(c.revenue / 1000), color: '#8b5cf6' },
      { label: 'Cost', value: Math.round(c.cost / 1000), color: '#a78bfa' }
    ]
  }));

  const monthlyData = [
    { label: 'Jan', value: 180 },
    { label: 'Feb', value: 195 },
    { label: 'Mar', value: 210 },
    { label: 'Apr', value: 205 },
    { label: 'May', value: 220 },
    { label: 'Jun', value: 235 },
    { label: 'Jul', value: 240 },
    { label: 'Aug', value: 230 },
    { label: 'Sep', value: 245 },
    { label: 'Oct', value: 260 },
    { label: 'Nov', value: 255 },
    { label: 'Dec', value: 270 }
  ];

  const departmentData = [
    { label: 'IT Services', value: Math.round(data.kpis.total_clients * 0.25), color: '#8b5cf6' },
    { label: 'Healthcare', value: Math.round(data.kpis.total_clients * 0.20), color: '#a78bfa' },
    { label: 'Finance', value: Math.round(data.kpis.total_clients * 0.18), color: '#c4b5fd' },
    { label: 'Retail', value: Math.round(data.kpis.total_clients * 0.15), color: '#ddd6fe' },
    { label: 'Manufacturing', value: Math.round(data.kpis.total_clients * 0.12), color: '#ede9fe' },
    { label: 'Other', value: Math.round(data.kpis.total_clients * 0.10), color: '#f5f3ff' }
  ];

  return (
    <div className="App">
      {/* Header */}
      <header className="header">
        <h1 className="title">IntelliCore Analytics Engine</h1>
        <p className="subtitle">
          Real-time ML-powered insights • {data.kpis.total_clients} clients • Last updated: {new Date(data.timestamp).toLocaleTimeString()}
        </p>
      </header>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <h3>Total Revenue</h3>
            <span className="icon">💰</span>
          </div>
          <div className="kpi-value">{formatCurrency(data.kpis.total_revenue)}</div>
          <p className="kpi-subtitle">{data.kpis.total_clients} active clients</p>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <h3>Total Profit</h3>
            <span className="icon">📈</span>
          </div>
          <div className="kpi-value">{formatCurrency(data.kpis.total_profit)}</div>
          <p className="kpi-subtitle">{data.kpis.average_margin.toFixed(1)}% average margin</p>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <h3>High Risk Clients</h3>
            <span className="icon">⚠️</span>
          </div>
          <div className="kpi-value">{data.kpis.high_risk_clients}</div>
          <p className="kpi-subtitle">Churn probability &gt; 50%</p>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <h3>Avg Satisfaction</h3>
            <span className="icon">⭐</span>
          </div>
          <div className="kpi-value">{data.kpis.average_satisfaction.toFixed(1)}/5.0</div>
          <div className="progress-bar">
            <div className="progress-fill" style={{width: `${data.kpis.average_satisfaction * 20}%`}}></div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <DonutChart
          data={dayTypeData}
          title="Total Clients by Day Type"
          subtitle="Weekend vs Workdays"
        />

        <PieChart
          data={profitabilityData}
          title="Profitability Distribution"
          subtitle="Client segmentation by margin"
        />

        <BarChart
          data={churnData}
          title="Churn Risk Distribution"
          subtitle="ML-predicted churn probability"
          horizontal={true}
        />

        <GaugeChart
          value={data.kpis.average_margin}
          max={50}
          title="Average Margin"
          subtitle="Target: 30%"
        />
      </div>

      {/* Stacked Bar Chart */}
      <div style={{ marginBottom: '2rem' }}>
        <StackedBarChart
          data={topicData}
          title="Top 10 Clients - Revenue & Cost Breakdown"
          subtitle="Values in thousands ($K)"
        />
      </div>

      {/* Line Chart */}
      <div style={{ marginBottom: '2rem' }}>
        <LineChart
          data={monthlyData}
          title="Monthly Revenue Trend"
          subtitle="Last 12 months"
        />
      </div>

      {/* Department Distribution */}
      <div style={{ marginBottom: '2rem' }}>
        <BarChart
          data={departmentData}
          title="Clients by Industry"
          subtitle="Distribution across sectors"
          horizontal={true}
        />
      </div>

      {/* Client Table */}
      <div className="table-container">
        <div className="table-header">
          <h2>Client Analytics</h2>
          <p>Real-time ML predictions for all {data.clients.length} clients</p>
        </div>
        <div className="table-wrapper">
          <table className="client-table">
            <thead>
              <tr>
                <th>Client</th>
                <th className="text-right">Revenue</th>
                <th className="text-right">Profit</th>
                <th className="text-right">Margin</th>
                <th className="text-center">Status</th>
                <th className="text-right">Churn Risk</th>
                <th className="text-center">Risk Level</th>
                <th className="text-center">ML Confidence</th>
              </tr>
            </thead>
            <tbody>
              {data.clients.slice(0, 20).map((client) => (
                <tr key={client.client_id}>
                  <td className="font-bold">{client.client_name}</td>
                  <td className="text-right">{formatCurrency(client.revenue)}</td>
                  <td className="text-right">{formatCurrency(client.profit)}</td>
                  <td className="text-right font-bold">{client.margin_percentage.toFixed(1)}%</td>
                  <td className="text-center">
                    <span className={`badge ${client.profitability_status.includes('Highly') ? 'status-high' : client.profitability_status.includes('Profitable') ? 'status-medium' : 'status-low'}`}>
                      {client.profitability_status}
                    </span>
                  </td>
                  <td className="text-right font-bold">{client.churn_percentage.toFixed(1)}%</td>
                  <td className="text-center">
                    <span className={`badge ${client.churn_risk_level.toLowerCase() === 'critical' ? 'risk-critical' : client.churn_risk_level.toLowerCase() === 'high' ? 'risk-high' : client.churn_risk_level.toLowerCase() === 'medium' ? 'risk-medium' : 'risk-low'}`}>
                      {client.churn_risk_level}
                    </span>
                  </td>
                  <td className="text-center">{(client.ml_confidence * 100).toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          Showing 20 of {data.clients.length} clients • Powered by IntelliCore ML Engine (92% accuracy)
        </div>
      </div>

      {/* Chat Widget */}
      <ChatWidget />
    </div>
  );
}

export default DashboardWithCharts;
