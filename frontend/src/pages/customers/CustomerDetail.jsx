import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DetailHeader from '../../components/business/DetailHeader.jsx';
import InfoRow from '../../components/business/InfoRow.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Icon from '../../components/common/Icon.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import { formatCurrency, formatDate, statusVariant } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getCustomer, getCustomerOrders } from '../../services/customerApi.js';
import ActivityTimeline from '../../components/business/ActivityTimeline.jsx';
import { useTranslation } from 'react-i18next';

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const email = decodeURIComponent(id || '');
  const { t } = useTranslation();

  const { data: customer, loading } = useAsync(() => getCustomer(email), [email]);
  const { data: recent = [] } = useAsync(() => getCustomerOrders(email), [email]);

  if (loading) return <Loading variant="page" />;

  if (!customer) {
    return (
      <EmptyState
        icon={<Icon name="customers" size={36} />}
        title={t('customers.notFound')}
        description={t('customers.notFoundDesc')}
        action={<Button onClick={() => navigate('/customers')}>{t('customers.backToCustomers')}</Button>}
      />
    );
  }

  const avg = customer.orders ? customer.spent / customer.orders : 0;

  const orderColumns = [
    { key: 'id', header: t('customers.orderId') },
    { key: 'date', header: t('common.field.date'), render: (v) => formatDate(v) },
    { key: 'items', header: t('customers.items') },
    { key: 'total', header: t('common.field.total'), render: (v) => formatCurrency(v) },
    {
      key: 'status',
      header: t('common.field.status'),
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
  ];

  const activity = recent.map((o) => ({
    label: `Order ${o.id}`,
    description: `${o.items} item(s) • ${formatCurrency(o.total)}`,
    date: formatDate(o.date),
    variant: statusVariant(o.status),
  }));

  return (
    <div>
      <DetailHeader
        title={customer.name}
        subtitle={customer.email}
        status={customer.status}
        backTo="/customers"
      />

      <div className="detail-grid">
        <div className="detail-main">
          <Card title={t('customers.purchaseSummary')}>
            <div className="stat-stack">
              <StatCard label={t('customers.ordersCount')} value={customer.orders} icon="sales" />
              <StatCard label={t('customers.totalSpent')} value={formatCurrency(customer.spent)} icon="reports" trendVariant="success" />
              <StatCard label={t('customers.avgOrderValue')} value={formatCurrency(avg)} icon="products" />
            </div>
          </Card>

          <Card title={t('customers.recentOrders')} description={t('customers.recentOrdersDesc')}>
            <Table
              columns={orderColumns}
              data={recent}
              emptyState={
                <EmptyState
                  icon={<Icon name="sales" size={36} />}
                  title={t('customers.noOrders')}
                  description={t('customers.noOrdersDesc')}
                />
              }
            />
          </Card>

          <Card title={t('customers.customerActivity')}>
            {activity.length ? (
              <ActivityTimeline items={activity} />
            ) : (
              <EmptyState title={t('customers.noActivity')} description={t('customers.noActivityDesc')} />
            )}
          </Card>
        </div>

        <div className="detail-side">
          <Card title={t('customers.contactInformation')}>
            <div className="info-grid">
              <InfoRow label={t('common.field.email')} value={customer.email} />
              <InfoRow label={t('common.field.phone')} value={customer.phone} />
              <InfoRow label={t('common.field.status')} value={customer.status} />
              <InfoRow label={t('customers.customerSince')} value="2026-01-15" />
              <InfoRow label={t('customers.lastPurchase')} value={formatDate(customer.last)} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
