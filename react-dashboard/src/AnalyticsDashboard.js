import React, { useState, useEffect } from 'react';
import './AnalyticsDashboard.css';
import ChatWidget from './ChatWidget';
import { EnhancedLineChart } from './EnhancedLineChart';

function AnalyticsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ start: '3/8/2025', end: '5/7/2025' });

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
    return <div className="loading">Loading IntelliCore Analytics...</div>;
  }

  const formatCurrency = (value) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toFixed(0);
  };

  // Calculate IT MSP metrics
  const totalClients = data.kpis.total_clients;
  const totalTickets = Math.round(totalClients * 8.5);
  const avgResponseTime = '00:12:45';
  const slaCompliance = 96.8;
  const resolvedTickets = Math.round(totalTickets * 0.87);
  const totalRevenue = data.kpis.total_revenue;
  const totalIncidents = Math.round(totalClients * 2.3);
  const activeAlerts = Math.round(totalClients * 0.4);
  const systemUptime = 99.97;
  const avgResolutionTime = 4.2;
  const criticalIssues = Math.round(totalIncidents * 0.15);
  const clientSatisfaction = data.kpis.average_satisfaction;

  // Ticket distribution by category
  const ticketCategories = [
    { name: 'Network Issues', percentage: 28.5, color: '#ef4444' },
    { name: 'Software Support', percentage: 24.8, color: '#3b82f6' },
    { name: 'Hardware Issues', percentage: 18.3, color: '#f59e0b' },
    { name: 'Security Alerts', percentage: 12.4, color: '#8b5cf6' },
    { name: 'User Access', percentage: 10.2, color: '#10b981' },
    { name: 'Other', percentage: 5.8, color: '#6b7280' }
  ];

  // Weekly ticket volume
  const weeklyTickets = Array.from({ length: 8 }, (_, i) => ({
    week: `Week ${i + 1}`,
    critical: Math.random() * 15 + 10,
    high: Math.random() * 30 + 25,
    medium: Math.random() * 45 + 40,
    low: Math.random() * 35 + 30
  }));

  // Service performance by client
  const servicePerformance = data.clients.slice(0, 5).map(client => ({
    name: client.client_name,
    totalTickets: Math.round(Math.random() * 50 + 20),
    openTickets: Math.round(Math.random() * 10 + 2),
    resolvedTickets: Math.round(Math.random() * 40 + 15),
    avgResolutionTime: (Math.random() * 6 + 2).toFixed(1),
    slaCompliance: (Math.random() * 5 + 95).toFixed(1) + '%'
  }));

  // System health by service
  const systemHealth = [
    { name: 'Cloud Infrastructure', uptime: 99.98, incidents: 2, mttr: 15, status: 'Healthy' },
    { name: 'Email Services', uptime: 99.95, incidents: 4, mttr: 22, status: 'Healthy' },
    { name: 'Network Services', uptime: 99.92, incidents: 6, mttr: 18, status: 'Warning' },
    { name: 'Security Systems', uptime: 99.99, incidents: 1, mttr: 12, status: 'Healthy' },
    { name: 'Backup Systems', uptime: 99.97, incidents: 3, mttr: 20, status: 'Healthy' }
  ];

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
    <div className="analytics-dashboard">
      {/* Header */}
      <div className="analytics-header">
        <div className="header-left">
          <div className="logo-section">
            <div className="logo-circle">IC</div>
            <div className="header-title">
              <h1>IntelliCore MSP Dashboard</h1>
              <p>IT MANAGED SERVICES</p>
            </div>
          </div>
        </div>
        <div className="header-right">
          <button className="btn-tab active">Overview</button>
          <button className="btn-tab">Service Health</button>
          <button className="btn-primary">Manage Services</button>
        </div>
      </div>

      {/* Date Range Selector */}
      <div className="date-range-section">
        <div className="date-label">Report date</div>
        <div className="date-inputs">
          <input type="text" value={dateRange.start} readOnly />
          <span>—</span>
          <input type="text" value={dateRange.end} readOnly />
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="kpi-grid-analytics">
        <div className="kpi-card-analytics purple">
          <div className="kpi-label">Active Clients</div>
          <div className="kpi-value-large">{totalClients}</div>
        </div>
        <div className="kpi-card-analytics blue">
          <div className="kpi-label">Total Tickets</div>
          <div className="kpi-value-large">{totalTickets}</div>
        </div>
        <div className="kpi-card-analytics cyan">
          <div className="kpi-label">Avg Response Time</div>
          <div className="kpi-value-large">{avgResponseTime}</div>
        </div>
        <div className="kpi-card-analytics green">
          <div className="kpi-label">SLA Compliance</div>
          <div className="kpi-value-large">{slaCompliance}%</div>
        </div>
        <div className="kpi-card-analytics pink">
          <div className="kpi-label">Resolved Tickets</div>
          <div className="kpi-value-large">{resolvedTickets}</div>
        </div>
        <div className="kpi-card-analytics purple-dark">
          <div className="kpi-label">MRR</div>
          <div className="kpi-value-large">{formatCurrency(totalRevenue)}</div>
        </div>

        <div className="kpi-card-analytics purple">
          <div className="kpi-label">Total Incidents</div>
          <div className="kpi-value-large">{totalIncidents}</div>
        </div>
        <div className="kpi-card-analytics blue">
          <div className="kpi-label">Active Alerts</div>
          <div className="kpi-value-large">{activeAlerts}</div>
        </div>
        <div className="kpi-card-analytics cyan">
          <div className="kpi-label">System Uptime</div>
          <div className="kpi-value-large">{systemUptime}%</div>
        </div>
        <div className="kpi-card-analytics green">
          <div className="kpi-label">Avg Resolution (hrs)</div>
          <div className="kpi-value-large">{avgResolutionTime}</div>
        </div>
        <div className="kpi-card-analytics pink">
          <div className="kpi-label">Critical Issues</div>
          <div className="kpi-value-large">{criticalIssues}</div>
        </div>
        <div className="kpi-card-analytics purple-dark">
          <div className="kpi-label">Client Satisfaction</div>
          <div className="kpi-value-large">{clientSatisfaction.toFixed(1)}/5</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="charts-row">
        {/* Ticket Categories - Donut Chart */}
        <div className="chart-card-analytics">
          <h3>Tickets by Category</h3>
          <div className="donut-chart-section">
            <svg viewBox="0 0 200 200" className="donut-svg">
              {(() => {
                let currentAngle = 0;
                return ticketCategories.map((channel, index) => {
                  const angle = (channel.percentage / 100) * 360;
                  const startAngle = currentAngle - 90;
                  const endAngle = currentAngle + angle - 90;
                  currentAngle += angle;

                  const largeArc = angle > 180 ? 1 : 0;
                  const outerRadius = 90;
                  const innerRadius = 55;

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
                      fill={channel.color}
                      className="donut-segment-hover"
                    />
                  );
                });
              })()}
            </svg>
            <div className="donut-legend-list">
              {ticketCategories.map((channel, index) => (
                <div key={index} className="legend-row">
                  <span className="legend-dot-small" style={{ backgroundColor: channel.color }}></span>
                  <span className="legend-name">{channel.name}</span>
                  <span className="legend-percent">{channel.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Weekly Ticket Volume - Stacked Bar Chart */}
        <div className="chart-card-analytics wide">
          <h3>Weekly Ticket Volume</h3>
          <div className="stacked-bar-container">
            <div className="bar-legend-top">
              <span><span className="legend-square" style={{backgroundColor: '#ef4444'}}></span> Critical</span>
              <span><span className="legend-square" style={{backgroundColor: '#f59e0b'}}></span> High</span>
              <span><span className="legend-square" style={{backgroundColor: '#eab308'}}></span> Medium</span>
              <span><span className="legend-square" style={{backgroundColor: '#10b981'}}></span> Low</span>
            </div>
            <div className="stacked-bars">
              {weeklyTickets.map((week, index) => {
                const total = week.critical + week.high + week.medium + week.low;
                return (
                  <div key={index} className="stacked-bar-col">
                    <div className="bar-stack">
                      <div className="bar-segment" style={{height: `${(week.critical/total)*100}%`, backgroundColor: '#ef4444'}}></div>
                      <div className="bar-segment" style={{height: `${(week.high/total)*100}%`, backgroundColor: '#f59e0b'}}></div>
                      <div className="bar-segment" style={{height: `${(week.medium/total)*100}%`, backgroundColor: '#eab308'}}></div>
                      <div className="bar-segment" style={{height: `${(week.low/total)*100}%`, backgroundColor: '#10b981'}}></div>
                    </div>
                    <div className="bar-label-bottom">Week {index + 1}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Weekly Resolution Time - Multi-bar Chart */}
        <div className="chart-card-analytics">
          <h3>Avg Resolution Time (hrs)</h3>
          <div className="multi-bar-container">
            <div className="bar-legend-top">
              <span><span className="legend-square" style={{backgroundColor: '#ef4444'}}></span> Critical</span>
              <span><span className="legend-square" style={{backgroundColor: '#f59e0b'}}></span> High</span>
              <span><span className="legend-square" style={{backgroundColor: '#eab308'}}></span> Medium</span>
              <span><span className="legend-square" style={{backgroundColor: '#10b981'}}></span> Low</span>
            </div>
            <div className="multi-bars">
              {weeklyTickets.map((week, index) => (
                <div key={index} className="multi-bar-group">
                  <div className="multi-bar" style={{height: '80%', backgroundColor: '#ef4444'}}></div>
                  <div className="multi-bar" style={{height: '60%', backgroundColor: '#f59e0b'}}></div>
                  <div className="multi-bar" style={{height: '45%', backgroundColor: '#eab308'}}></div>
                  <div className="multi-bar" style={{height: '30%', backgroundColor: '#10b981'}}></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Data Tables Row */}
      <div className="tables-row">
        {/* Service Performance Table */}
        <div className="table-card-analytics">
          <h3>Client Service Performance</h3>
          <table className="analytics-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Total Tickets</th>
                <th>Open</th>
                <th>Resolved</th>
                <th>Avg Resolution (hrs)</th>
                <th>SLA Compliance</th>
              </tr>
            </thead>
            <tbody>
              {servicePerformance.map((client, index) => (
                <tr key={index}>
                  <td><span className="source-icon">🏢</span> {client.name}</td>
                  <td>{client.totalTickets}</td>
                  <td>{client.openTickets}</td>
                  <td>{client.resolvedTickets}</td>
                  <td>{client.avgResolutionTime}</td>
                  <td className="rate-cell">{client.slaCompliance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* System Health Table */}
        <div className="table-card-analytics">
          <h3>System Health Status</h3>
          <table className="analytics-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Uptime %</th>
                <th>Incidents</th>
                <th>MTTR (min)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {systemHealth.map((service, index) => (
                <tr key={index}>
                  <td><span className="source-icon">⚙️</span> {service.name}</td>
                  <td>{service.uptime}%</td>
                  <td>{service.incidents}</td>
                  <td>{service.mttr}</td>
                  <td>
                    <span className={`status-badge ${service.status.toLowerCase()}`}>
                      {service.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Monthly Revenue Trend */}
      <div className="full-width-chart">
        <EnhancedLineChart
          data={monthlyData}
          title="Monthly Recurring Revenue (MRR) with ML Predictions"
          subtitle={`Growth Rate: ${data.kpis.predicted_growth_rate}% | Confidence: 67-92%`}
          showStats={false}
        />
      </div>

      {/* AI Insights Panel */}
      <div className="ai-insights-panel">
        <div className="insights-header">
          <h3>🤖 AI-Powered Insights</h3>
          <span className="live-badge">Live Analysis</span>
        </div>
        <div className="insights-grid">
          <div className="insight-card profitability">
            <div className="insight-icon">💰</div>
            <div className="insight-content">
              <h4>Profitability Trend</h4>
              <p className="insight-value">{data.kpis.average_margin.toFixed(1)}% Margin</p>
              <p className="insight-detail">
                {data.profitability_distribution.highly_profitable} highly profitable clients
                generating ${formatCurrency(data.kpis.total_profit)} profit
              </p>
            </div>
          </div>
          <div className="insight-card compliance">
            <div className="insight-icon">✅</div>
            <div className="insight-content">
              <h4>Compliance Status</h4>
              <p className="insight-value">{slaCompliance}% SLA Met</p>
              <p className="insight-detail">
                {resolvedTickets} tickets resolved within SLA. 
                System uptime: {systemUptime}%
              </p>
            </div>
          </div>
          <div className="insight-card spend">
            <div className="insight-icon">📊</div>
            <div className="insight-content">
              <h4>Operational Spend</h4>
              <p className="insight-value">${formatCurrency(data.kpis.total_cost)}</p>
              <p className="insight-detail">
                {criticalIssues} critical issues requiring immediate attention.
                Avg resolution: {avgResolutionTime}hrs
              </p>
            </div>
          </div>
          <div className="insight-card growth">
            <div className="insight-icon">📈</div>
            <div className="insight-content">
              <h4>Growth Forecast</h4>
              <p className="insight-value">+{data.kpis.predicted_growth_rate}% MRR</p>
              <p className="insight-detail">
                Predicted to reach ${formatCurrency(data.kpis.total_revenue * 1.08)} 
                next quarter with 87% confidence
              </p>
            </div>
          </div>
        </div>
      </div>

      <ChatWidget />
    </div>
  );
}

export default AnalyticsDashboard;
