import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Alert from '../../components/common/Alert.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import LineChart from '../../components/common/LineChart.jsx';
import { formatCurrency } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getSalesForecast, getSalesPrediction } from '../../services/aiApi.js';

export default function SalesPrediction() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: forecast, loading } = useAsync(() => getSalesForecast(), []);
  const { data: stats } = useAsync(() => getSalesPrediction({ days: 180 }), []);

  const labels = forecast?.labels || [];
  const actual = forecast?.actual || [];
  const predicted = (forecast?.forecast || []).reduce((a, b) => a + (b || 0), 0);

  return (
    <div className="page-stack">
      <PageHeader
        title={t('ai.salesPrediction.salesForecastTitle')}
        
        actions={
          <Button variant="outline" leftIcon={<Icon name="arrow-right" size={18} />} onClick={() => navigate('/ai')}>
            AI Hub
          </Button>
        }
      />

      <div className="stat-grid">
        <StatCard
          label="Projected Revenue (6 mo)"
          value={formatCurrency(predicted)}
          icon="reports"
          hint="Linear extrapolation"
        />
        <StatCard
          label="Avg Daily Revenue"
          value={formatCurrency(stats?.average_daily_revenue || 0)}
          icon="sales"
          hint="Last 30 days"
        />
        <StatCard
          label="Forecast Window"
          value={`${stats?.predicted_period_days || 180} days`}
          icon="ai"
          hint={stats?.method ? 'Heuristic model' : ''}
        />
      </div>

      <Card title={t('ai.salesPrediction.revenueActualForecast')} description={t('ai.salesPrediction.revenueActualForecastDesc')}>
        {loading ? (
          <Loading variant="block" />
        ) : (
          <LineChart
            labels={labels}
            series={[
              { name: 'Actual', color: 'var(--color-primary)', values: actual },
              { name: 'Forecast', color: 'var(--color-secondary, #64748b)', values: forecast?.forecast || [], dashed: true },
            ]}
          />
        )}
      </Card>

      {forecast?.insight && (
        <Alert variant="info" className="ai-insight">
          <Icon name="sparkles" size={18} />
          <span>{forecast.insight}</span>
        </Alert>
      )}
    </div>
  );
}
