import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Alert from '../../components/common/Alert.jsx';
import Badge from '../../components/common/Badge.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getInventoryForecast } from '../../services/aiApi.js';

export default function InventoryPrediction() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data, loading } = useAsync(() => getInventoryForecast(), []);

  const items = data?.items || [];
  const atRisk = items.filter((i) => (i.recommendedReorder || 0) > 0);

  const columns = [
    { key: 'sku', header: 'SKU' },
    { key: 'product', header: 'Product' },
    { key: 'current', header: 'On Hand' },
    { key: 'min', header: 'Reorder Level' },
    {
      key: 'recommendedReorder',
      header: 'Recommended Reorder',
      render: (v) => (v > 0 ? v : '—'),
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) =>
        row.recommendedReorder > 0 ? (
          <Badge variant="danger">Reorder now</Badge>
        ) : (
          <Badge variant="success">Healthy</Badge>
        ),
    },
  ];

  return (
    <div className="page-stack">
      <PageHeader
        title={t('ai.inventoryPrediction.inventoryForecastTitle')}
        
        actions={
          <Button variant="outline" leftIcon={<Icon name="arrow-right" size={18} />} onClick={() => navigate('/ai')}>
            AI Hub
          </Button>
        }
      />

      <Card title={`At-Risk Items (${atRisk.length})`} description={t('ai.inventoryPrediction.reorderProductsDesc')}>
        {loading ? (
          <Loading variant="block" />
        ) : items.length === 0 ? (
          <EmptyState icon={<Icon name="inventory" size={32} />} title={t('ai.inventoryPrediction.noInventoryData')} description={t('ai.inventoryPrediction.noInventoryDataDesc')} />
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c.key}>{c.header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((row, idx) => (
                  <tr key={row.sku || idx} className={row.recommendedReorder > 0 ? 'row-warning' : ''}>
                    {columns.map((c) => (
                      <td key={c.key}>{c.render ? c.render(row[c.key], row) : row[c.key]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {data?.insight && (
        <Alert variant={atRisk.length ? 'warning' : 'success'} className="ai-insight">
          <Icon name="sparkles" size={18} />
          <span>{data.insight}</span>
        </Alert>
      )}
    </div>
  );
}
