import React from 'react';
import { useNavigate } from 'react-router-dom';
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
    { key: 'id', header: 'Order' },
    { key: 'customer', header: 'Customer' },
    { key: 'date', header: 'Date', render: (v) => formatDate(v) },
    { key: 'total', header: 'Amount', render: (v) => formatCurrency(v) },
    { key: 'status', header: 'Status', render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge> },
    {
      key: 'action',
      header: '',
      render: (_, row) => (
        <IconButton icon="eye" label="View details" onClick={() => navigate(`/orders/${row.id}`)} />
      ),
    },
  ];

  const topColumns = [
    { key: 'name', header: 'Product' },
    { key: 'sku', header: 'SKU' },
    { key: 'sold', header: 'Sold' },
    { key: 'revenue', header: 'Revenue', render: (v) => formatCurrency(v) },
  ];

  const lowStockColumns = [
    { key: 'name', header: 'Product' },
    { key: 'sku', header: 'SKU' },
    { key: 'current', header: 'Stock' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <Badge variant={row.current === 0 ? 'danger' : 'warning'}>{row.current === 0 ? 'Out of Stock' : 'Low Stock'}</Badge>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manager Dashboard"
        
        actions={
          <Button variant="outline" onClick={() => navigate('/manager/reports')}>
            View Reports
          </Button>
        }
      />

      <div className="stat-grid stat-grid--6">
        <StatCard cardId="kpi-sales" label="Total Sales" value={formatCurrency(totals.totalSales)} icon="reports" trend="+12.4%" trendVariant="success" />
        <StatCard cardId="kpi-revenue" label="Revenue" value={formatCurrency(totals.totalSales)} icon="sales" hint="This period" />
        <StatCard cardId="kpi-orders" label="Orders" value={totals.totalOrders} icon="sales" trend="+5.1%" trendVariant="success" />
        <StatCard cardId="kpi-customers" label="Customers" value={totals.totalCustomers} icon="customers" trend="+3.2%" trendVariant="info" />
        <StatCard cardId="kpi-products" label="Products" value={totals.totalProducts} icon="products" hint="Active catalog" />
        <StatCard cardId="kpi-lowstock" label="Low Stock" value={totals.lowStock} icon="inventory" trend="Needs attention" trendVariant="warning" />
      </div>

      <ContentGrid>
        <GridItem span={7}>
          <Card title="Sales Trend" description="Sales performance over time">
            {loading ? (
              <Loading variant="block" />
            ) : (
              <LineChart
                labels={overview?.labels || []}
                series={[{ name: 'Sales', color: 'var(--color-primary)', values: overview?.data || [] }]}
              />
            )}
          </Card>
        </GridItem>
        <GridItem span={5}>
          <Card title="Top Products" description="Best sellers by revenue">
            <Table columns={topColumns} data={topProducts} loading={loading} />
          </Card>
        </GridItem>
      </ContentGrid>

      <ContentGrid>
        <GridItem span={6}>
          <Card title="Recent Orders" description="Latest customer transactions">
            <Table
              columns={orderColumns}
              data={recentOrders}
              loading={loading}
              emptyState={<EmptyState icon={<Icon name="sales" size={32} />} title="No orders yet" />}
            />
          </Card>
        </GridItem>
        <GridItem span={6}>
          <Card title="Low Stock Alerts" description="Products that need replenishment">
            <Table
              columns={lowStockColumns}
              data={lowStock}
              loading={loading}
              emptyState={<EmptyState icon={<Icon name="inventory" size={32} />} title="All stocked up" />}
            />
          </Card>
        </GridItem>
      </ContentGrid>

      <Card title="Business Insights" description="AI-generated recommendations" className="manager-insights">
        {insights.length === 0 ? (
          <Typography variant="body" color="muted">
            No insights available right now.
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
