import React from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Lightweight, dependency-free SVG line chart.
 *   labels:   string[]            — x-axis labels
 *   series:   { name, color, values:number[], dashed?:boolean }[]
 *   height:   number
 * Renders each series as a polyline with dots; forecast series are drawn
 * dashed to visually separate projection from actuals.
 */
export default function LineChart({ labels = [], series = [], height = 260 }) {
  const { t } = useTranslation();
  const width = 720;
  const padX = 40;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const allValues = series.flatMap((s) => s.values);
  const max = Math.max(1, ...allValues);
  const min = Math.min(0, ...allValues);
  const range = max - min || 1;

  const x = (i) => padX + (labels.length <= 1 ? plotW / 2 : (i / (labels.length - 1)) * plotW);
  const y = (v) => padY + plotH - ((v - min) / range) * plotH;

  const toPath = (values) =>
    values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');

  if (!labels.length || !series.length) {
    return (
      <div className="chart-empty" style={{ height }}>
        <span>{t('common.noData')}</span>
      </div>
    );
  }

  const gridLines = 4;
  const ticks = Array.from({ length: gridLines + 1 }, (_, i) => min + (range * i) / gridLines);

  return (
    <div className="line-chart">
      <svg viewBox={`0 0 ${width} ${height}`} className="line-chart-svg" role="img" aria-label="Forecast chart">
        {ticks.map((t, i) => {
          const ty = y(t);
          return (
            <g key={i}>
              <line x1={padX} y1={ty} x2={width - padX} y2={ty} className="line-chart-grid" />
              <text x={padX - 8} y={ty + 4} className="line-chart-axis" textAnchor="end">
                {Math.round(t)}
              </text>
            </g>
          );
        })}

        {series.map((s, si) => (
          <g key={si}>
            <path
              d={toPath(s.values)}
              fill="none"
              stroke={s.color}
              strokeWidth={2.5}
              strokeDasharray={s.dashed ? '6 6' : undefined}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {s.values.map((v, i) => (
              <circle key={i} cx={x(i)} cy={y(v)} r={3} fill={s.color} />
            ))}
          </g>
        ))}

        {labels.map((l, i) => (
          <text key={i} x={x(i)} y={height - 6} className="line-chart-axis" textAnchor="middle">
            {l}
          </text>
        ))}
      </svg>
      {series.length > 1 && (
        <div className="line-chart-legend">
          {series.map((s, i) => (
            <span key={i} className="line-chart-legend-item">
              <span className="line-chart-swatch" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
