import React from 'react';
import './Charts.css';

// Pie Chart Component
export function PieChart({ data, title, subtitle }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let currentAngle = 0;

  const colors = ['#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe', '#ede9fe'];

  const segments = data.map((item, index) => {
    const percentage = (item.value / total) * 100;
    const angle = (item.value / total) * 360;
    const startAngle = currentAngle;
    currentAngle += angle;

    return {
      ...item,
      percentage: percentage.toFixed(1),
      startAngle,
      endAngle: currentAngle,
      color: colors[index % colors.length]
    };
  });

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="pie-chart-wrapper">
        <svg viewBox="0 0 200 200" className="pie-chart">
          <circle cx="100" cy="100" r="80" fill="none" stroke="#f1f5f9" strokeWidth="40" />
          {segments.map((segment, index) => {
            const startAngle = segment.startAngle - 90;
            const endAngle = segment.endAngle - 90;
            const largeArc = segment.endAngle - segment.startAngle > 180 ? 1 : 0;

            const x1 = 100 + 80 * Math.cos((startAngle * Math.PI) / 180);
            const y1 = 100 + 80 * Math.sin((startAngle * Math.PI) / 180);
            const x2 = 100 + 80 * Math.cos((endAngle * Math.PI) / 180);
            const y2 = 100 + 80 * Math.sin((endAngle * Math.PI) / 180);

            return (
              <path
                key={index}
                d={`M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArc} 1 ${x2} ${y2} Z`}
                fill={segment.color}
                className="pie-segment"
              />
            );
          })}
          <circle cx="100" cy="100" r="50" fill="white" />
          <text x="100" y="95" textAnchor="middle" className="pie-center-text">
            {data[0].label}
          </text>
          <text x="100" y="110" textAnchor="middle" className="pie-center-value">
            {data[0].percentage}%
          </text>
        </svg>
        <div className="pie-legend">
          {segments.map((segment, index) => (
            <div key={index} className="legend-item">
              <span className="legend-color" style={{ backgroundColor: segment.color }}></span>
              <span className="legend-label">{segment.label}</span>
              <span className="legend-value">{segment.percentage}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Bar Chart Component
export function BarChart({ data, title, subtitle, horizontal = false }) {
  const maxValue = Math.max(...data.map(item => item.value));

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className={`bar-chart ${horizontal ? 'horizontal' : ''}`}>
        {data.map((item, index) => {
          const percentage = (item.value / maxValue) * 100;
          return (
            <div key={index} className="bar-item">
              <div className="bar-label">{item.label}</div>
              <div className="bar-wrapper">
                <div
                  className="bar-fill"
                  style={{
                    [horizontal ? 'width' : 'height']: `${percentage}%`,
                    backgroundColor: item.color || '#8b5cf6'
                  }}
                >
                  <span className="bar-value">{item.value}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Line Chart Component with Past, Current, and Future Predictions
export function LineChart({ data, title, subtitle }) {
  const maxValue = Math.max(...data.map(item => item.value));
  const width = 100;
  const height = 60;
  const padding = 5;

  // Split data into past/current and future
  const pastData = data.filter(item => item.type !== 'future');
  const futureData = data.filter(item => item.type === 'future');
  const currentIndex = data.findIndex(item => item.type === 'current');

  // Create points for past/current line (solid)
  const pastPoints = pastData.map((item, index) => {
    const dataIndex = data.indexOf(item);
    const x = (dataIndex / (data.length - 1)) * (width - 2 * padding) + padding;
    const y = height - ((item.value / maxValue) * (height - 2 * padding) + padding);
    return `${x},${y}`;
  }).join(' ');

  // Create points for future line (dashed) - starts from current
  const futurePoints = [pastData[pastData.length - 1], ...futureData].map((item, index) => {
    const dataIndex = data.indexOf(item);
    const x = (dataIndex / (data.length - 1)) * (width - 2 * padding) + padding;
    const y = height - ((item.value / maxValue) * (height - 2 * padding) + padding);
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="line-chart">
        {/* Grid lines */}
        <line x1={padding} y1={height/4} x2={width-padding} y2={height/4} stroke="#f1f5f9" strokeWidth="0.5" />
        <line x1={padding} y1={height/2} x2={width-padding} y2={height/2} stroke="#f1f5f9" strokeWidth="0.5" />
        <line x1={padding} y1={3*height/4} x2={width-padding} y2={3*height/4} stroke="#f1f5f9" strokeWidth="0.5" />
        
        {/* Vertical line to separate past from future */}
        {currentIndex >= 0 && (
          <line 
            x1={(currentIndex / (data.length - 1)) * (width - 2 * padding) + padding}
            y1={padding}
            x2={(currentIndex / (data.length - 1)) * (width - 2 * padding) + padding}
            y2={height - padding}
            stroke="#94a3b8"
            strokeWidth="0.5"
            strokeDasharray="2,2"
          />
        )}
        
        {/* Past/Current line (solid blue) */}
        <polyline
          points={pastPoints}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2"
          className="line-path"
        />
        
        {/* Future prediction line (dashed green) */}
        <polyline
          points={futurePoints}
          fill="none"
          stroke="#22c55e"
          strokeWidth="2"
          strokeDasharray="4,2"
          className="line-path"
        />
        
        {/* Data points */}
        {data.map((item, index) => {
          const x = (index / (data.length - 1)) * (width - 2 * padding) + padding;
          const y = height - ((item.value / maxValue) * (height - 2 * padding) + padding);
          const isPrediction = item.type === 'future';
          const isCurrent = item.type === 'current';
          
          return (
            <g key={index}>
              <circle
                cx={x}
                cy={y}
                r={isCurrent ? "3" : "2"}
                fill={isPrediction ? "#22c55e" : isCurrent ? "#f59e0b" : "#3b82f6"}
                className="line-point"
              />
              {isCurrent && (
                <text x={x} y={y - 5} textAnchor="middle" fontSize="3" fill="#f59e0b" fontWeight="bold">
                  NOW
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="line-labels">
        {data.filter((_, i) => i % 3 === 0 || i === data.length - 1).map((item, index) => (
          <span key={index} className="line-label" style={{ 
            color: item.type === 'future' ? '#22c55e' : item.type === 'current' ? '#f59e0b' : '#64748b',
            fontWeight: item.type === 'current' ? 'bold' : 'normal'
          }}>
            {item.label}
          </span>
        ))}
      </div>
      <div className="chart-legend" style={{ marginTop: '0.5rem', fontSize: '0.7rem' }}>
        <span style={{ marginRight: '1rem' }}>
          <span style={{ color: '#3b82f6' }}>━━</span> Past Year
        </span>
        <span style={{ marginRight: '1rem' }}>
          <span style={{ color: '#f59e0b' }}>●</span> Current
        </span>
        <span>
          <span style={{ color: '#22c55e' }}>╍╍</span> ML Prediction
        </span>
      </div>
    </div>
  );
}

// Gauge Chart Component
export function GaugeChart({ value, max, title, subtitle }) {
  const percentage = (value / max) * 100;
  const angle = (percentage / 100) * 180 - 90;

  return (
    <div className="chart-container gauge-container">
      <div className="chart-header">
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <svg viewBox="0 0 200 120" className="gauge-chart">
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="20"
          strokeLinecap="round"
        />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="#8b5cf6"
          strokeWidth="20"
          strokeLinecap="round"
          strokeDasharray={`${(percentage / 100) * 251.2} 251.2`}
          className="gauge-fill"
        />
        <text x="100" y="90" textAnchor="middle" className="gauge-value">
          {value}%
        </text>
        <text x="100" y="110" textAnchor="middle" className="gauge-label">
          {title}
        </text>
      </svg>
    </div>
  );
}

// Stacked Bar Chart Component
export function StackedBarChart({ data, title, subtitle }) {
  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="stacked-bar-chart">
        {data.map((item, index) => {
          const total = item.segments.reduce((sum, seg) => sum + seg.value, 0);
          return (
            <div key={index} className="stacked-bar-item">
              <div className="stacked-bar-label">{item.label}</div>
              <div className="stacked-bar-wrapper">
                {item.segments.map((segment, segIndex) => {
                  const percentage = (segment.value / total) * 100;
                  return (
                    <div
                      key={segIndex}
                      className="stacked-segment"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: segment.color
                      }}
                      title={`${segment.label}: ${segment.value}`}
                    >
                      {percentage > 10 && <span>{segment.value}</span>}
                    </div>
                  );
                })}
              </div>
              <div className="stacked-bar-total">{total}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Donut Chart Component
export function DonutChart({ data, title, subtitle }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let currentAngle = 0;

  const colors = ['#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe'];

  const segments = data.map((item, index) => {
    const percentage = (item.value / total) * 100;
    const angle = (item.value / total) * 360;
    const startAngle = currentAngle;
    currentAngle += angle;

    return {
      ...item,
      percentage: percentage.toFixed(1),
      startAngle,
      endAngle: currentAngle,
      color: colors[index % colors.length]
    };
  });

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="donut-chart-wrapper">
        <svg viewBox="0 0 200 200" className="donut-chart">
          {segments.map((segment, index) => {
            const startAngle = segment.startAngle - 90;
            const endAngle = segment.endAngle - 90;
            const largeArc = segment.endAngle - segment.startAngle > 180 ? 1 : 0;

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
                fill={segment.color}
                className="donut-segment"
              />
            );
          })}
          <text x="100" y="95" textAnchor="middle" className="donut-center-text">
            Total
          </text>
          <text x="100" y="110" textAnchor="middle" className="donut-center-value">
            {total}
          </text>
        </svg>
        <div className="donut-legend">
          {segments.map((segment, index) => (
            <div key={index} className="legend-item">
              <span className="legend-color" style={{ backgroundColor: segment.color }}></span>
              <span className="legend-label">{segment.label}</span>
              <span className="legend-value">{segment.value} ({segment.percentage}%)</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
