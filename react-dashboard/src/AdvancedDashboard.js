import React, { useState, useEffect } from 'react';
import './AdvancedDashboard.css';
import ChatWidget from './ChatWidget';

function AdvancedDashboard() {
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
      console.log('✅ Data loaded:', jsonData.kpis.total_clients, 'clients');
    } catch (err) {
      console.error('❌ Error fetching data:', err);
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading Dashboard...</p>
      </div>
    );
  }

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(2)}K`;
    return `$${value.toFixed(0)}`;
  };

  // Prepare chart data
  const monthlyData = Array.from({ length: 12 }, (_, i) => ({
    month: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i],
    value: Math.random() * 200000 + 300000,
    previous: Math.random() * 180000 + 280000
  }));

  const productGroups = [
    { name: 'Equipment', percentage: 5.57, color: '#ff6b6b' },
    { name: 'Personal Care', percentage: 16.87, color: '#4ecdc4' },
    { name: 'Wellness Products', percentage: 16.87, color: '#45b7d1' },
    { name: 'Nutrition Supplements', percentage: 25.40, color: '#96ceb4' },
    { name: 'Food and Beverages', percentage: 52.41, color: '#ffeaa7' }
  ];

  const customerGroups = [
    { name: 'REGULAR', percentage: 38.22, color: '#00b4d8', customers: 'ClearWater Tech', amount: 343180 },
    { name: 'VIP', percentage: 34.72, color: '#90e0ef', customers: 'AquaVita Industries', amount: 311610 },
    { name: 'NEW', percentage: 21.79, color: '#caf0f8', customers: 'PrimeCare Innovations', amount: 343180 },
    { name: 'SENSITIVE', percentage: 5.27, color: '#ade8f4', customers: 'Silverline Industries', amount: 325140 }
  ];

  const scatterData = [
    { x: 40, y: 800000, label: 'SENSITIVE', size: 15, color: '#ff6b6b' },
    { x: 160, y: 2800000, label: 'NEW', size: 25, color: '#4ecdc4' },
    { x: 280, y: 4200000, label: 'REGULAR', size: 35, color: '#45b7d1' },
    { x: 320, y: 3200000, label: 'VIP', size: 20, color: '#96ceb4' }
  ];

  return (
    <div className="advanced-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <h1>IntelliCore Analytics Dashboard</h1>
        <div className="header-actions">
          <button className="btn-secondary">📊 Export</button>
          <button className="btn-primary">🔄 Refresh</button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-cards-grid">
        <div className="kpi-card teal">
          <div className="kpi-value">{formatCurrency(data.kpis.total_revenue)}</div>
          <div className="kpi-label">Sum of Revenue</div>
        </div>
        <div className="kpi-card dark-teal">
          <div className="kpi-value">{data.kpis.total_clients}</div>
          <div className="kpi-label">Count of Clients</div>
        </div>
        <div className="kpi-card darker-teal">
          <div className="kpi-value">{formatCurrency(data.kpis.total_revenue / data.kpis.total_clients)}</div>
          <div className="kpi-label">Average Revenue Amount</div>
        </div>
        <div className="kpi-card darkest-teal">
          <div className="kpi-value">{data.kpis.total_clients}</div>
          <div className="kpi-label">Customer Count</div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="dashboard-grid">
        {/* Bar Chart - Total Sales Over Time */}
        <div className="chart-card wide">
          <div className="chart-header">
            <h3>Total Sales ($) Over Time</h3>
            <div className="chart-controls">
              <button className="icon-btn">📊</button>
              <button className="icon-btn">⚙️</button>
              <button className="icon-btn">🔍</button>
            </div>
          </div>
          <div className="bar-chart-container">
            <div className="bar-chart-y-axis">
              <span>1M</span>
              <span>500K</span>
              <span>0</span>
            </div>
            <div className="bar-chart-bars">
              {monthlyData.map((item, index) => {
                const maxValue = Math.max(...monthlyData.map(d => d.value));
                const height = (item.value / maxValue) * 100;
                const prevHeight = (item.previous / maxValue) * 100;
                
                return (
                  <div key={index} className="bar-group">
                    <div className="bar-wrapper">
                      <div className="bar previous" style={{ height: `${prevHeight}%` }}></div>
                      <div className="bar current" style={{ height: `${height}%` }}>
                        {index === 11 && <span className="bar-label">Dec</span>}
                      </div>
                    </div>
                    <span className="bar-month">{item.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="chart-legend">
            <span><span className="legend-dot gray"></span> Total Sales Previous Period</span>
            <span><span className="legend-dot orange"></span> Total Sales</span>
          </div>
        </div>

        {/* Donut Chart - Product Groups */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Total Sales ($) by Product Group / Product</h3>
            <div className="chart-controls">
              <button className="icon-btn">📊</button>
              <button className="icon-btn">⚙️</button>
            </div>
          </div>
          <div className="donut-chart-wrapper">
            <svg viewBox="0 0 200 200" className="donut-chart">
              {(() => {
                let currentAngle = 0;
                return productGroups.map((item, index) => {
                  const angle = (item.percentage / 100) * 360;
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
                      fill={item.color}
                      className="donut-segment"
                    />
                  );
                });
              })()}
            </svg>
            <div className="donut-legend">
              {productGroups.map((item, index) => (
                <div key={index} className="legend-item">
                  <span className="legend-color" style={{ backgroundColor: item.color }}></span>
                  <span className="legend-text">{item.name} {item.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Scatter Plot */}
        <div className="chart-card wide">
          <div className="chart-header">
            <h3>Total Sales ($) vs Number of Purchases by Customer Group and Customer</h3>
            <div className="chart-controls">
              <button className="icon-btn">📊</button>
              <button className="icon-btn">⚙️</button>
            </div>
          </div>
          <div className="scatter-plot-container">
            <div className="scatter-y-axis">
              <span>$ 5M</span>
              <span>$ 4M</span>
              <span>$ 3M</span>
              <span>$ 2M</span>
              <span>$ 1M</span>
              <span>$ 0</span>
            </div>
            <svg viewBox="0 0 400 300" className="scatter-plot">
              {/* Grid lines */}
              <line x1="40" y1="250" x2="380" y2="250" stroke="#e0e0e0" strokeWidth="1" />
              <line x1="40" y1="200" x2="380" y2="200" stroke="#e0e0e0" strokeWidth="1" />
              <line x1="40" y1="150" x2="380" y2="150" stroke="#e0e0e0" strokeWidth="1" />
              <line x1="40" y1="100" x2="380" y2="100" stroke="#e0e0e0" strokeWidth="1" />
              <line x1="40" y1="50" x2="380" y2="50" stroke="#e0e0e0" strokeWidth="1" />
              
              {/* Scatter points */}
              {scatterData.map((point, index) => {
                const x = 40 + (point.x / 360) * 340;
                const y = 250 - (point.y / 5000000) * 200;
                
                return (
                  <g key={index}>
                    <circle
                      cx={x}
                      cy={y}
                      r={point.size}
                      fill={point.color}
                      opacity="0.7"
                      className="scatter-point"
                    />
                    <text x={x} y={y - point.size - 5} textAnchor="middle" fontSize="10" fill="#333">
                      {point.label}
                    </text>
                  </g>
                );
              })}
              
              {/* Trend line */}
              <line x1="40" y1="240" x2="380" y2="80" stroke="#666" strokeWidth="2" strokeDasharray="5,5" />
            </svg>
            <div className="scatter-x-axis">
              <span>0.00</span>
              <span>80.00</span>
              <span>160.00</span>
              <span>240.00</span>
              <span>320.00</span>
            </div>
            <div className="scatter-x-label">Number of Purchases</div>
          </div>
        </div>

        {/* Donut Chart - Customer Groups */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Total Sales ($) by Customer Group / Customer</h3>
            <div className="chart-controls">
              <button className="icon-btn">📊</button>
              <button className="icon-btn">⚙️</button>
            </div>
          </div>
          <div className="donut-chart-wrapper">
            <svg viewBox="0 0 200 200" className="donut-chart">
              {(() => {
                let currentAngle = 0;
                return customerGroups.map((item, index) => {
                  const angle = (item.percentage / 100) * 360;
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
                      fill={item.color}
                      className="donut-segment"
                    />
                  );
                });
              })()}
            </svg>
            <div className="donut-legend">
              {customerGroups.map((item, index) => (
                <div key={index} className="legend-item">
                  <span className="legend-color" style={{ backgroundColor: item.color }}></span>
                  <span className="legend-text">{item.name} {item.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Table - Customer Details */}
        <div className="chart-card full-width">
          <div className="chart-header">
            <h3>Customer Group / Customer Details</h3>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer Group</th>
                <th>Customer</th>
                <th className="text-right">Sum of Invoices ($)</th>
              </tr>
            </thead>
            <tbody>
              {customerGroups.map((group, index) => (
                <tr key={index}>
                  <td><strong>{group.name}</strong></td>
                  <td>{group.customers}</td>
                  <td className="text-right">${group.amount.toLocaleString()}</td>
                </tr>
              ))}
              <tr className="total-row">
                <td colSpan="2"><strong>Total</strong></td>
                <td className="text-right"><strong>${data.kpis.total_revenue.toLocaleString()}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Real-time Client Analytics Table */}
        <div className="chart-card full-width">
          <div className="chart-header">
            <h3>Real-time Client Analytics (ML-Powered)</h3>
            <div className="update-indicator">
              <span className="pulse-dot"></span>
              Live Data • Updated: {new Date(data.timestamp).toLocaleTimeString()}
            </div>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Client</th>
                <th className="text-right">Revenue</th>
                <th className="text-right">Profit</th>
                <th className="text-right">Margin %</th>
                <th className="text-center">Status</th>
                <th className="text-right">Churn Risk</th>
                <th className="text-center">Risk Level</th>
                <th className="text-center">Satisfaction</th>
                <th className="text-center">ML Confidence</th>
              </tr>
            </thead>
            <tbody>
              {data.clients.slice(0, 20).map((client) => (
                <tr key={client.client_id}>
                  <td><strong>{client.client_name}</strong></td>
                  <td className="text-right">{formatCurrency(client.revenue)}</td>
                  <td className="text-right">{formatCurrency(client.profit)}</td>
                  <td className="text-right">
                    <span className={`margin-badge ${client.margin_percentage > 30 ? 'high' : client.margin_percentage > 15 ? 'medium' : 'low'}`}>
                      {client.margin_percentage.toFixed(1)}%
                    </span>
                  </td>
                  <td className="text-center">
                    <span className={`status-badge ${client.profitability_status.includes('Highly') ? 'success' : client.profitability_status.includes('Profitable') ? 'warning' : 'danger'}`}>
                      {client.profitability_status}
                    </span>
                  </td>
                  <td className="text-right">
                    <span className={`churn-badge ${client.churn_probability > 0.7 ? 'critical' : client.churn_probability > 0.5 ? 'high' : client.churn_probability > 0.3 ? 'medium' : 'low'}`}>
                      {client.churn_percentage.toFixed(1)}%
                    </span>
                  </td>
                  <td className="text-center">
                    <span className={`risk-badge ${client.churn_risk_level.toLowerCase()}`}>
                      {client.churn_risk_level}
                    </span>
                  </td>
                  <td className="text-center">
                    <span className="satisfaction-badge">
                      {client.satisfaction_score.toFixed(1)} ⭐
                    </span>
                  </td>
                  <td className="text-center">
                    <span className="confidence-badge">
                      {(client.ml_confidence * 100).toFixed(0)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="table-footer">
            Showing 20 of {data.clients.length} clients • ML Confidence: 88-92% • Auto-refresh: Every 30s
          </div>
        </div>
      </div>

      {/* Chat Widget */}
      <ChatWidget />
    </div>
  );
}

export default AdvancedDashboard;
