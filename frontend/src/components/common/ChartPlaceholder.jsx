import React from 'react';
import Typography from './Typography.jsx';

/* Visual chart placeholder — renders a token-styled bar chart from mock data.
   Intentionally NOT a real charting library; it reserves the space so a real
   Chart.js / API-driven chart can replace it later. */
export default function ChartPlaceholder({ title, subtitle, data = [], labels = [], height = 220 }) {
  const max = Math.max(...data, 1);

  return (
    <div className="chart-card">
      <div className="chart-card-header">
        <div>
          {title && (
            <Typography variant="h3" className="chart-title">
              {title}
            </Typography>
          )}
          {subtitle && (
            <Typography variant="body-sm" color="muted">
              {subtitle}
            </Typography>
          )}
        </div>
      </div>
      <div className="chart-area" style={{ height }}>
        <div className="chart-bars">
          {data.map((v, i) => (
            <div className="chart-col" key={i}>
              <div className="chart-track">
                <div className="chart-bar" style={{ height: `${(v / max) * 100}%` }} />
              </div>
              {labels[i] && <span className="chart-label">{labels[i]}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
