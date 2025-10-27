import React, { useState } from 'react';
import './MainDashboard.css';
import CompactDashboard from './CompactDashboard';
import AnalyticsDashboard from './AnalyticsDashboard';
import AIInsightsDashboard from './AIInsightsDashboard';

function MainDashboard() {
  const [activeView, setActiveView] = useState('ai-insights');

  const renderDashboard = () => {
    switch (activeView) {
      case 'compact':
        return <CompactDashboard />;
      case 'analytics':
        return <AnalyticsDashboard />;
      case 'ai-insights':
        return <AIInsightsDashboard />;
      default:
        return <AIInsightsDashboard />;
    }
  };

  return (
    <div className="main-dashboard">
      {/* Navigation Bar */}
      <div className="dashboard-nav">
        <div className="nav-left">
          <div className="nav-logo">
            <span className="logo-icon">🤖</span>
            <span className="logo-text">IntelliCore MSP</span>
          </div>
        </div>
        
        <div className="nav-center">
          <button
            className={`nav-btn ${activeView === 'ai-insights' ? 'active' : ''}`}
            onClick={() => setActiveView('ai-insights')}
          >
            <span className="btn-icon">🤖</span>
            <span className="btn-text">AI Insights</span>
            <span className="btn-badge">New</span>
          </button>
          
          <button
            className={`nav-btn ${activeView === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveView('analytics')}
          >
            <span className="btn-icon">📊</span>
            <span className="btn-text">Analytics</span>
          </button>
          
          <button
            className={`nav-btn ${activeView === 'compact' ? 'active' : ''}`}
            onClick={() => setActiveView('compact')}
          >
            <span className="btn-icon">📈</span>
            <span className="btn-text">Compact View</span>
          </button>
        </div>
        
        <div className="nav-right">
          <div className="view-info">
            <span className="info-label">Current View:</span>
            <span className="info-value">
              {activeView === 'ai-insights' ? 'AI-Powered Insights' : 
               activeView === 'analytics' ? 'Full Analytics' : 
               'Compact Dashboard'}
            </span>
          </div>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="dashboard-content">
        {renderDashboard()}
      </div>

      {/* Quick Access Panel */}
      <div className="quick-access-panel">
        <button className="quick-btn" title="AI Insights">
          <span onClick={() => setActiveView('ai-insights')}>🤖</span>
        </button>
        <button className="quick-btn" title="Analytics">
          <span onClick={() => setActiveView('analytics')}>📊</span>
        </button>
        <button className="quick-btn" title="Compact">
          <span onClick={() => setActiveView('compact')}>📈</span>
        </button>
      </div>
    </div>
  );
}

export default MainDashboard;
