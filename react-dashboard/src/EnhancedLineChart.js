import React from 'react';
import './EnhancedLineChart.css';

export function EnhancedLineChart({ data, title, subtitle, showStats = true }) {
  if (!data || data.length === 0) return null;

  const maxValue = Math.max(...data.map(item => item.value));
  const minValue = 0; // Start from 0 for cleaner look
  const width = 600;
  const height = 180;
  const padding = { top: 20, right: 20, bottom: 30, left: 20 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Split data
  const pastData = data.filter(item => item.type !== 'future');
  const futureData = data.filter(item => item.type === 'future');
  const currentIndex = data.findIndex(item => item.type === 'current');

  // Calculate statistics
  const totalRevenue = data.reduce((sum, item) => sum + item.value, 0);
  const avgRevenue = totalRevenue / data.length;
  const pastAvg = pastData.reduce((sum, item) => sum + item.value, 0) / pastData.length;
  const futureAvg = futureData.length > 0 
    ? futureData.reduce((sum, item) => sum + item.value, 0) / futureData.length 
    : 0;
  const growthRate = pastAvg > 0 ? ((futureAvg - pastAvg) / pastAvg * 100) : 0;

  // Create path for past data (blue line)
  const pastPath = pastData.map((item, index) => {
    const dataIndex = data.indexOf(item);
    const x = padding.left + (dataIndex / (data.length - 1)) * chartWidth;
    const y = padding.top + chartHeight - ((item.value - minValue) / (maxValue - minValue)) * chartHeight;
    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  // Create path for future data (green line) - starts from current
  const futurePath = [pastData[pastData.length - 1], ...futureData].map((item, index) => {
    const dataIndex = data.indexOf(item);
    const x = padding.left + (dataIndex / (data.length - 1)) * chartWidth;
    const y = padding.top + chartHeight - ((item.value - minValue) / (maxValue - minValue)) * chartHeight;
    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  // Create area fill for future predictions
  const futureAreaPath = (() => {
    if (futureData.length === 0) return '';
    const startData = pastData[pastData.length - 1];
    const allFutureData = [startData, ...futureData];
    
    const topPath = allFutureData.map((item, index) => {
      const dataIndex = data.indexOf(item);
      const x = padding.left + (dataIndex / (data.length - 1)) * chartWidth;
      const y = padding.top + chartHeight - ((item.value - minValue) / (maxValue - minValue)) * chartHeight;
      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
    
    const lastX = padding.left + ((data.indexOf(futureData[futureData.length - 1])) / (data.length - 1)) * chartWidth;
    const firstX = padding.left + ((data.indexOf(startData)) / (data.length - 1)) * chartWidth;
    const bottomY = padding.top + chartHeight;
    
    return `${topPath} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  })();

  // Y-axis labels (simplified - only 3 steps)
  const yAxisSteps = 4;
  const yAxisLabels = Array.from({ length: yAxisSteps }, (_, i) => {
    const value = ((maxValue) / (yAxisSteps - 1)) * i;
    return Math.round(value);
  });

  return (
    <div className="enhanced-line-chart-container">
      {/* Simple title */}
      <div className="chart-header-simple">
        <h3>{title}</h3>
      </div>

      {/* Legend - Simple dots with labels */}
      <div className="chart-legend-simple">
        <div className="legend-item-simple">
          <span className="legend-circle blue"></span>
          <span>Actual Revenue</span>
        </div>
        <div className="legend-item-simple">
          <span className="legend-circle green"></span>
          <span>Predicted Revenue</span>
        </div>
      </div>

      {/* Chart SVG */}
      <svg viewBox={`0 0 ${width} ${height}`} className="enhanced-line-chart-svg">
        <defs>
          <linearGradient id="futureGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Minimal grid lines - only horizontal */}
        {yAxisLabels.slice(1).map((label, index) => {
          const y = padding.top + chartHeight - ((index + 1) / (yAxisSteps - 1)) * chartHeight;
          return (
            <line
              key={index}
              x1={padding.left}
              y1={y}
              x2={width - padding.right}
              y2={y}
              stroke="#f3f4f6"
              strokeWidth="1"
            />
          );
        })}

        {/* Future prediction area fill */}
        {futureAreaPath && (
          <path
            d={futureAreaPath}
            fill="url(#futureGradient)"
            opacity="0.8"
          />
        )}

        {/* Past data line (blue) - smooth curve */}
        <path
          d={pastPath}
          fill="none"
          stroke="#1877f2"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Future prediction line (green) - smooth curve */}
        <path
          d={futurePath}
          fill="none"
          stroke="#22c55e"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* X-axis labels - simplified */}
        {data.filter((_, i) => i % 4 === 0 || i === data.length - 1).map((item, index) => {
          const dataIndex = data.indexOf(item);
          const x = padding.left + (dataIndex / (data.length - 1)) * chartWidth;
          
          return (
            <text
              key={index}
              x={x}
              y={height - padding.bottom + 15}
              textAnchor="middle"
              fontSize="11"
              fill="#65676b"
            >
              {item.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
