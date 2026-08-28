import React from 'react';
import Card from './Card.jsx';
import Icon from './Icon.jsx';
import Typography from './Typography.jsx';
import { useCardCustomization } from '../../context/CardCustomizationContext.jsx';
import { rgbaString, colorTint, readableAccent } from '../../utils/colorUtils.js';

function MiniSparkline({ data = [], width = 60, height = 24, color = 'var(--color-primary)' }) {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return `${x},${y}`;
  }).join(' ');
  const areaPoints = `0,${height} ${points} ${width},${height}`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="stat-sparkline">
      <defs>
        <linearGradient id={`spark-grad-${color.replace(/[^a-z0-9]/gi, '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#spark-grad-${color.replace(/[^a-z0-9]/gi, '')})`} />
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* Compact KPI card. `trend` is a short string (e.g. "+12.4%"), `trendVariant`
   maps to a Badge-like color. When `cardId` is provided the card reads its
   appearance customization from the CardCustomization context and applies it
   live (accent, icon tint, subtle background, and per-role font colors). */
export default function StatCard({
  label,
  value,
  icon,
  trend,
  trendVariant = 'neutral',
  hint,
  cardId,
  sparkline,
}) {
  const trendClass = trend ? `stat-trend stat-trend-${trendVariant}` : '';
  const { getCard } = useCardCustomization();

  let rootStyle;
  let titleStyle;
  let valueStyle;
  let secondaryStyle;
  let trendStyle;

  if (cardId) {
    const cust = getCard(cardId);
    if (cust.cardColor) {
      rootStyle = {
        '--cc-accent': cust.cardColor,
        '--cc-icon-bg': rgbaString(cust.cardColor, 0.14),
        '--cc-icon-fg': readableAccent(cust.cardColor),
        '--cc-tint': colorTint(cust.cardColor, 'var(--color-surface)', 6),
      };
    }
    const f = cust.font || {};
    if (f.title && f.title !== 'auto') titleStyle = { color: f.title };
    if (f.value && f.value !== 'auto') valueStyle = { color: f.value };
    if (f.secondary && f.secondary !== 'auto') secondaryStyle = { color: f.secondary };
    if (f.trend && f.trend !== 'auto') trendStyle = { color: f.trend };
  }

  const trendArrow = trend ? (trend.startsWith('+') ? '↑' : trend.startsWith('-') ? '↓' : '') : '';

  return (
    <Card className="stat-card" style={rootStyle}>
      <div className="stat-card-top">
        <div className="stat-card-meta">
          <span className="stat-card-label" style={titleStyle}>
            {label}
          </span>
          <Typography variant="h2" className="stat-card-value" style={valueStyle}>
            {value}
          </Typography>
        </div>
        <div className="stat-card-icon-group">
          {sparkline && (
            <MiniSparkline
              data={sparkline}
              color={trendVariant === 'danger' ? 'var(--color-danger)' : trendVariant === 'warning' ? 'var(--color-warning)' : 'var(--color-primary)'}
            />
          )}
          {icon && (
            <span className="stat-card-icon">
              <Icon name={icon} size={18} />
            </span>
          )}
        </div>
      </div>
      {(trend || hint) && (
        <div className="stat-card-footer">
          {trend && (
            <span className={trendClass} style={trendStyle}>
              {trendArrow && <span className="stat-trend-arrow">{trendArrow}</span>}
              {trend}
            </span>
          )}
          {hint && (
            <span className="stat-hint" style={secondaryStyle}>
              {hint}
            </span>
          )}
        </div>
      )}
    </Card>
  );
}
