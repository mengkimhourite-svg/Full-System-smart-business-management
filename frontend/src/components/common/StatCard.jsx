import React from 'react';
import Card from './Card.jsx';
import Icon from './Icon.jsx';
import Typography from './Typography.jsx';
import { useCardCustomization } from '../../context/CardCustomizationContext.jsx';
import { rgbaString, colorTint, readableAccent } from '../../utils/colorUtils.js';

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
        {icon && (
          <span className="stat-card-icon">
            <Icon name={icon} size={18} />
          </span>
        )}
      </div>
      {(trend || hint) && (
        <div className="stat-card-footer">
          {trend && (
            <span className={trendClass} style={trendStyle}>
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
