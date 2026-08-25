import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import LineChart from '../../components/common/LineChart.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import IconButton from '../../components/common/actions/IconButton.jsx';
import ContentGrid, { GridItem } from '../../components/layout/ContentGrid.jsx';
import { formatCurrency, formatDate, statusVariant } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getDashboardSummary, getTopProducts, getRecentOrders, getLowStockItems } from '../../services/dashboardApi.js';
import { getSalesReport } from '../../services/reportApi.js';
import { getRecommendations } from '../../services/aiApi.js';

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data: summary, loading } = useAsync(() => getDashboardSummary(), []);
  const { data: overview } = useAsync(() => getSalesReport(), []);
  const { data: topProducts = [] } = useAsync(() => getTopProducts(), []);
  const { data: recentOrders = [] } = useAsync(() => getRecentOrders(), []);
  const { data: lowStock = [] } = useAsync(() => getLowStockItems(), []);
  const { data: insights = [] } = useAsync(() => getRecommendations(), []);

  const totals = summary || {
    totalSales: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalProducts: 0,
    lowStock: 0,
  };

  const orderColumns = [
    { key: 'id', header: t('recentOrders.order') },
    { key: 'customer', header: t('recentOrders.customer') },
    { key: 'date', header: t('recentOrders.date'), render: (v) => formatDate(v) },
    { key: 'total', header: t('recentOrders.amount'), render: (v) => formatCurrency(v) },
    { key: 'status', header: t('recentOrders.status'), render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge> },
    {
      key: 'action',
      header: '',
      render: (_, row) => (
        <IconButton icon="eye" label={t('recentOrders.viewDetails')} onClick={() => navigate(`/orders/${row.id}`)} />
      ),
    },
  ];

  const topColumns = [
    { key: 'name', header: t('topProducts.product') },
    { key: 'sku', header: t('topProducts.sku') },
    { key: 'sold', header: t('topProducts.sold') },
    { key: 'revenue', header: t('topProducts.revenue'), render: (v) => formatCurrency(v) },
  ];

  const lowStockColumns = [
    { key: 'name', header: t('lowStock.product') },
    { key: 'sku', header: t('lowStock.sku') },
    { key: 'current', header: t('lowStock.stock') },
    {
      key: 'status',
      header: t('lowStock.status'),
      render: (_, row) => (
        <Badge variant={row.current === 0 ? 'danger' : 'warning'}>{row.current === 0 ? t('lowStock.outOfStock') : t('lowStock.lowStock')}</Badge>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('title')}
        
        actions={
          <Button variant="outline" onClick={() => navigate('/manager/reports')}>
            {t('viewReports')}
          </Button>
        }
      />

      <div className="stat-grid stat-grid--6">
        <StatCard cardId="kpi-sales" label={t('kpi.totalSales')} value={formatCurrency(totals.totalSales)} icon="reports" trend="+12.4%" trendVariant="success" />
        <StatCard cardId="kpi-revenue" label={t('kpi.revenue')} value={formatCurrency(totals.totalSales)} icon="sales" hint={t('kpi.thisPeriod')} />
        <StatCard cardId="kpi-orders" label={t('kpi.orders')} value={totals.totalOrders} icon="sales" trend="+5.1%" trendVariant="success" />
        <StatCard cardId="kpi-customers" label={t('kpi.customers')} value={totals.totalCustomers} icon="customers" trend="+3.2%" trendVariant="info" />
        <StatCard cardId="kpi-products" label={t('kpi.products')} value={totals.totalProducts} icon="products" hint={t('kpi.activeCatalog')} />
        <StatCard cardId="kpi-lowstock" label={t('kpi.lowStock')} value={totals.lowStock} icon="inventory" trend={t('kpi.needsAttention')} trendVariant="warning" />
      </div>

      <ContentGrid>
        <GridItem span={7}>
          <Card title={t('salesTrend.title')} description={t('salesTrend.description')}>
            {loading ? (
              <Loading variant="block" />
            ) : (
              <LineChart
                labels={overview?.labels || []}
                series={[{ name: t('salesTrend.title'), color: 'var(--color-primary)', values: overview?.data || [] }]}
              />
            )}
          </Card>
        </GridItem>
        <GridItem span={5}>
          <Card title={t('topProducts.title')} description={t('topProducts.description')}>
            <Table columns={topColumns} data={topProducts} loading={loading} />
          </Card>
        </GridItem>
      </ContentGrid>

      <ContentGrid className="mt-section">
        <GridItem span={6}>
          <Card title={t('recentOrders.title')} description={t('recentOrders.description')}>
            <Table
              columns={orderColumns}
              data={recentOrders}
              loading={loading}
              emptyState={<EmptyState icon={<Icon name="sales" size={32} />} title={t('recentOrders.emptyTitle')} />}
            />
          </Card>
        </GridItem>
        <GridItem span={6}>
          <Card title={t('lowStock.title')} description={t('lowStock.description')}>
            <Table
              columns={lowStockColumns}
              data={lowStock}
              loading={loading}
              emptyState={<EmptyState icon={<Icon name="inventory" size={32} />} title={t('lowStock.emptyTitle')} />}
            />
          </Card>
        </GridItem>
      </ContentGrid>

      <Card title={t('insights.title')} description={t('insights.description')} className="mt-section manager-insights">
        {insights.length === 0 ? (
          <Typography variant="body" color="muted">
            {t('insights.emptyTitle')}
          </Typography>
        ) : (
          <ul className="insights-list">
            {insights.slice(0, 5).map((item, i) => (
              <li key={i}>
                <Icon name="check" size={16} /> {item}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
