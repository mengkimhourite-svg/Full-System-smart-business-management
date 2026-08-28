import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Badge from '../../components/common/Badge.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import Loading from '../../components/common/Loading.jsx';
import ContentGrid, { GridItem } from '../../components/layout/ContentGrid.jsx';
import { formatCurrency } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import {
  getSalesForecast,
  getInventoryForecast,
  getRecommendations,
} from '../../services/aiApi.js';

const SURFACES = [
  { to: '/ai/sales-forecast', title: 'AI Sales Forecast', icon: 'ai', desc: 'Enterprise AI-powered sales forecasting with confidence scores.' },
  { to: '/ai/inventory-forecast', title: 'AI Inventory Forecast', icon: 'ai', desc: 'Enterprise AI-powered inventory forecasting with risk analysis.' },
  { to: '/ai/sales', title: 'Sales Forecast', icon: 'sales', desc: 'Projected revenue from recent sales velocity.' },
  { to: '/ai/inventory', title: 'Inventory Forecast', icon: 'inventory', desc: 'Reorder timing and stock-out risk.' },
  { to: '/ai/customers', title: 'Customer Insights', icon: 'customers', desc: 'Segments and top-customer analysis.' },
  { to: '/ai/recommendations', title: 'Recommendations', icon: 'ai', desc: 'Actionable, data-driven suggestions.' },
  { to: '/ai/chat', title: 'AI Chatbot', icon: 'chat', desc: 'Ask your business assistant anything.' },
];

export default function AIDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: sales } = useAsync(() => getSalesForecast(), []);
  const { data: inventory } = useAsync(() => getInventoryForecast(), []);
  const { data: recommendations, loading } = useAsync(() => getRecommendations(), []);

  const projected = (sales?.forecast || []).reduce((a, b) => a + (b || 0), 0);
  const atRisk = (inventory?.items || []).filter((i) => (i.recommendedReorder || 0) > 0).length;

  return (
    <div className="page-stack">
      <PageHeader
        title={t('ai.decisionSupport')}
        
      />

      <div className="stat-grid">
        <StatCard label="Projected Revenue (6 mo)" value={formatCurrency(projected)} icon="reports" hint="Heuristic forecast" />
        <StatCard label="At-Risk Inventory" value={atRisk} icon="inventory" trend={atRisk ? 'Needs attention' : 'Healthy'} trendVariant={atRisk ? 'warning' : 'success'} />
        <StatCard label="Recommendations" value={Array.isArray(recommendations) ? recommendations.length : 0} icon="ai" hint="Actionable items" />
      </div>

      <ContentGrid>
        {SURFACES.map((s) => (
          <GridItem key={s.to} span={4}>
            <button type="button" className="ai-surface-card" onClick={() => navigate(s.to)}>
              <span className="ai-surface-icon">
                <Icon name={s.icon} size={22} />
              </span>
              <Typography variant="h3" className="ai-surface-title">
                {s.title}
              </Typography>
              <Typography variant="body-sm" color="muted">
                {s.desc}
              </Typography>
              <span className="ai-surface-link">
                Open <Icon name="arrow-right" size={16} />
              </span>
            </button>
          </GridItem>
        ))}
      </ContentGrid>

      <Card title={t('ai.quickRecommendations')} description={t('ai.quickRecommendationsDesc')} className="mt-section">
        {loading ? (
          <Loading variant="block" />
        ) : Array.isArray(recommendations) && recommendations.length ? (
          <ul className="recommendation-list">
            {recommendations.slice(0, 3).map((rec, i) => (
              <li key={i} className="recommendation-item">
                <span className="recommendation-icon">
                  <Icon name="check" size={18} />
                </span>
                <Typography variant="body">{rec}</Typography>
              </li>
            ))}
          </ul>
        ) : (
          <Typography variant="body" color="muted">
            No outstanding recommendations.
          </Typography>
        )}
      </Card>
    </div>
  );
}
