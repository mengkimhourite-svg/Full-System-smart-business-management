import React from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Alert from '../../components/common/Alert.jsx';
import Badge from '../../components/common/Badge.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import Button from '../../components/common/Button.jsx';
import Table from '../../components/common/Table.jsx';
import { formatCurrency } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getCustomerAnalysis } from '../../services/aiApi.js';

const SEGMENT_VARIANT = {
  VIP: 'primary',
  Loyal: 'success',
  Standard: 'neutral',
};

export default function CustomerInsights() {
  const navigate = useNavigate();
  const { data, loading } = useAsync(() => getCustomerAnalysis(), []);

  const customers = data?.customers || [];

  const columns = [
    { key: 'name', header: 'Customer' },
    {
      key: 'segment',
      header: 'Segment',
      render: (v) => <Badge variant={SEGMENT_VARIANT[v] || 'neutral'}>{v}</Badge>,
    },
    {
      key: 'spent',
      header: 'Total Spent',
      render: (v) => formatCurrency(v),
    },
    { key: 'orders', header: 'Orders' },
  ];

  return (
    <div>
      <PageHeader
        title="Customer Insights"
        
        actions={
          <Button variant="outline" leftIcon={<Icon name="arrow-right" size={18} />} onClick={() => navigate('/ai')}>
            AI Hub
          </Button>
        }
      />

      <Card title="Top Customers" description="Ranked by lifetime spend">
        <Table
          columns={columns}
          data={customers}
          loading={loading}
          emptyState={
            <div className="empty-state">
              <Typography variant="h4">No customer data</Typography>
              <Typography variant="body-sm" color="muted">
                Linked sales to customers will appear here once you record orders for existing customers.
              </Typography>
            </div>
          }
        />
      </Card>

      {data?.insight && (
        <Alert variant="info" className="ai-insight">
          <Icon name="sparkles" size={18} />
          <span>{data.insight}</span>
        </Alert>
      )}
    </div>
  );
}
