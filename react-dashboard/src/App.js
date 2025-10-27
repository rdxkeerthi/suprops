import React, { useState, useEffect } from 'react';
import './App.css';
import ChatWidget from './ChatWidget';

function App() {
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

  const getRiskColor = (risk) => {
    switch (risk.toLowerCase()) {
      case 'critical': return 'risk-critical';
      case 'high': return 'risk-high';
      case 'medium': return 'risk-medium';
      case 'low': return 'risk-low';
      default: return 'risk-default';
    }
  };

  const getStatusColor = (status) => {
    if (status.includes('Highly')) return 'status-high';
    if (status.includes('Profitable')) return 'status-medium';
    return 'status-low';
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
          <p className="error-hint">Make sure the API is running on http://localhost:8002</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      {/* Header */}
      <header className="header">
        <h1 className="title">IntelliCore Analytics Engine</h1>
        <p className="subtitle">
          Real-time ML-powered insights • Last updated: {new Date(data.timestamp).toLocaleTimeString()}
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

      {/* Client Table */}
      <div className="table-container">
        <div className="table-header">
          <h2>Client Analytics</h2>
          <p>Real-time ML predictions for all clients</p>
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
              {data.clients.slice(0, 10).map((client) => (
                <tr key={client.client_id}>
                  <td className="font-bold">{client.client_name}</td>
                  <td className="text-right">{formatCurrency(client.revenue)}</td>
                  <td className="text-right">{formatCurrency(client.profit)}</td>
                  <td className="text-right font-bold">{client.margin_percentage.toFixed(1)}%</td>
                  <td className="text-center">
                    <span className={`badge ${getStatusColor(client.profitability_status)}`}>
                      {client.profitability_status}
                    </span>
                  </td>
                  <td className="text-right font-bold">{client.churn_percentage.toFixed(1)}%</td>
                  <td className="text-center">
                    <span className={`badge ${getRiskColor(client.churn_risk_level)}`}>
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
          Showing 10 of {data.clients.length} clients • Powered by IntelliCore ML Engine (92% accuracy)
        </div>
      </div>

      {/* Chat Widget */}
      <ChatWidget />
    </div>
  );
}

export default App;
