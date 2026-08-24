import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import LineChart from '../../components/common/LineChart.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import IconButton from '../../components/common/actions/IconButton.jsx';
import { formatCurrency, formatDate, statusVariant } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import {
  getDashboardSummary,
  getTopProducts,
  getRecentOrders,
  getLowStockItems,
} from '../../services/dashboardApi.js';
import { getSalesReport } from '../../services/reportApi.js';
import { getRecommendations } from '../../services/aiApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { loadDashboardLayout, saveDashboardLayout } from '../../services/dashboardLayout.js';
import DashboardGrid from '../../components/dashboard/DashboardGrid.jsx';
import CardColorManager from '../../components/common/CardColorManager.jsx';

const KPI_ORDER_DEFAULT = ['kpi-sales', 'kpi-revenue', 'kpi-orders', 'kpi-customers', 'kpi-products', 'kpi-lowstock'];
const MAIN_ORDER_DEFAULT = ['sales', 'insights', 'top', 'orders', 'lowstock'];
const DEFAULT_LAYOUT = { kpi: KPI_ORDER_DEFAULT, main: MAIN_ORDER_DEFAULT };

const KPI_LABELS = {
  'kpi-sales': 'Total Sales',
  'kpi-revenue': 'Revenue',
  'kpi-orders': 'Orders',
  'kpi-customers': 'Customers',
  'kpi-products': 'Products',
  'kpi-lowstock': 'Low Stock',
};

const MAIN_LABELS = {
  sales: 'Sales Trend',
  insights: 'AI Business Insights',
  top: 'Top Products',
  orders: 'Recent Orders',
  lowstock: 'Low Stock Alerts',
};

const MAIN_SPANS = {
  sales: 4,
  insights: 2,
  top: 3,
  orders: 3,
  lowstock: 6,
};

function SkeletonKpi() {
  return (
    <Card className="stat-card stat-card-skeleton">
      <div className="stat-card-skeleton-body">
        <div className="skeleton-bar skeleton-bar--icon" />
        <div className="skeleton-bar skeleton-bar--lg" />
        <div className="skeleton-bar skeleton-bar--sm" />
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [layout, setLayout] = useState(DEFAULT_LAYOUT);

  const { data: summary, loading, refetch: refetchSummary } = useAsync(() => getDashboardSummary(), []);
  const { data: overview, loading: salesLoading, error: salesError, refetch: refetchSales } = useAsync(() => getSalesReport(), []);
  const { data: topProducts = [], refetch: refetchTop } = useAsync(() => getTopProducts(), []);
  const { data: recentOrders = [], refetch: refetchOrders } = useAsync(() => getRecentOrders(), []);
  const { data: lowStock = [], refetch: refetchLow } = useAsync(() => getLowStockItems(), []);
  const { data: insights = [], loading: insightsLoading, error: insightsError, refetch: refetchInsights } = useAsync(() => getRecommendations(), []);

  useEffect(() => {
    let active = true;
    loadDashboardLayout(DEFAULT_LAYOUT).then((res) => {
      if (active) setLayout(res);
    });
    return () => {
      active = false;
    };
  }, []);

  const initialLoading = loading && !summary;

  const refreshAll = () => {
    refetchSummary();
    refetchSales();
    refetchTop();
    refetchOrders();
    refetchLow();
    refetchInsights();
  };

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
    {
      key: 'status',
      header: 'Status',
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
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
        <Badge variant={row.current === 0 ? 'danger' : 'warning'}>
          {row.current === 0 ? 'Out of Stock' : 'Low Stock'}
        </Badge>
      ),
    },
  ];

  const kpiCards = {
    'kpi-sales': (
      <StatCard cardId="kpi-sales" label="Total Sales" value={formatCurrency(totals.totalSales)} icon="reports" trend="+12.4%" trendVariant="success" />
    ),
    'kpi-revenue': (
      <StatCard cardId="kpi-revenue" label="Revenue" value={formatCurrency(totals.totalSales)} icon="sales" hint="This period" />
    ),
    'kpi-orders': (
      <StatCard cardId="kpi-orders" label="Orders" value={totals.totalOrders} icon="sales" trend="+5.1%" trendVariant="success" />
    ),
    'kpi-customers': (
      <StatCard cardId="kpi-customers" label="Customers" value={totals.totalCustomers} icon="customers" trend="+3.2%" trendVariant="info" />
    ),
    'kpi-products': (
      <StatCard cardId="kpi-products" label="Products" value={totals.totalProducts} icon="products" hint="Active catalog" />
    ),
    'kpi-lowstock': (
      <StatCard cardId="kpi-lowstock" label="Low Stock" value={totals.lowStock} icon="inventory" trend="Needs attention" trendVariant="warning" />
    ),
  };

  const mainCards = {
    sales: (
      <Card title="Sales Trend" description="Sales performance over time">
        {salesLoading ? (
          <Loading variant="block" text="Loading sales trend…" />
        ) : salesError ? (
          <EmptyState
            icon={<Icon name="alert" size={32} />}
            title="Couldn't load sales data"
            description="Something went wrong while fetching the trend."
            action={
              <Button size="sm" variant="outline" leftIcon={<Icon name="refresh" size={16} />} onClick={refetchSales}>
                Retry
              </Button>
            }
          />
        ) : overview?.labels?.length ? (
          <LineChart
            labels={overview.labels}
            series={[{ name: 'Sales', color: 'var(--color-primary)', values: overview.data || [] }]}
          />
        ) : (
          <EmptyState
            icon={<Icon name="reports" size={32} />}
            title="No sales data"
            description="No sales data available for this period."
          />
        )}
      </Card>
    ),
    insights: (
      <Card
        className="ai-insights"
        header={
          <div className="ai-insights-head">
            <span className="ai-insights-badge">
              <Icon name="sparkles" size={20} />
            </span>
            <div className="ai-insights-titles">
              <Typography variant="h3">AI Business Insights</Typography>
              <Typography variant="body-sm" color="muted">
                Generated from your latest business data.
              </Typography>
            </div>
          </div>
        }
      >
        {insightsLoading ? (
          <Loading variant="block" text="Analyzing your data…" />
        ) : insightsError ? (
          <EmptyState
            icon={<Icon name="alert" size={32} />}
            title="Insights unavailable"
            description="We couldn't generate insights right now."
            action={
              <Button size="sm" variant="outline" leftIcon={<Icon name="refresh" size={16} />} onClick={refetchInsights}>
                Retry
              </Button>
            }
          />
        ) : insights.length === 0 ? (
          <EmptyState
            icon={<Icon name="sparkles" size={32} />}
            title="No insights yet"
            description="Insights will appear here once more data is available."
          />
        ) : (
          <ul className="insights-list">
            {insights.slice(0, 5).map((item, i) => (
              <li key={i}>
                <Icon name="check" size={16} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    ),
    top: (
      <Card
        title="Top Products"
        description="Best sellers by revenue"
        action={
          <Button size="sm" variant="ghost" onClick={() => navigate('/products')}>
            View All
          </Button>
        }
      >
        <Table columns={topColumns} data={topProducts} loading={loading} />
      </Card>
    ),
    orders: (
      <Card
        title="Recent Orders"
        description="Latest customer transactions"
        action={
          <Button size="sm" variant="ghost" onClick={() => navigate('/orders')}>
            View All
          </Button>
        }
      >
        <Table
          columns={orderColumns}
          data={recentOrders}
          loading={loading}
          emptyState={
            <EmptyState icon={<Icon name="sales" size={32} />} title="No orders yet" description="Orders will appear here." />
          }
        />
      </Card>
    ),
    lowstock: (
      <Card
        title="Low Stock Alerts"
        description="Products that need replenishment"
        action={
          <Button size="sm" variant="ghost" onClick={() => navigate('/inventory')}>
            View All
          </Button>
        }
      >
        <Table
          columns={lowStockColumns}
          data={lowStock}
          loading={loading}
          emptyState={
            <EmptyState icon={<Icon name="inventory" size={32} />} title="All stocked up" description="No low-stock items." />
          }
        />
      </Card>
    ),
  };

  const handleReorder = (key) => (ids) => {
    const next = { ...layout, [key]: ids };
    setLayout(next);
    saveDashboardLayout(next);
  };

  const kpiItems = (
    initialLoading
      ? KPI_ORDER_DEFAULT.map((id) => ({ id, label: KPI_LABELS[id], span: 1, node: <SkeletonKpi key={id} /> }))
      : layout.kpi.map((id) => ({ id, label: KPI_LABELS[id], span: 1, node: kpiCards[id] }))
  ).filter(Boolean);

  const mainItems = layout.main
    .map((id) => ({ id, label: MAIN_LABELS[id], span: MAIN_SPANS[id], node: mainCards[id] }))
    .filter(Boolean);

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'there'} 👋`}
        subtitle="Here's what's happening with your business today."
        actions={
          <>
            <CardColorManager />
            <Button variant="outline" leftIcon={<Icon name="refresh" size={18} />} onClick={refreshAll}>
              Refresh
            </Button>
          </>
        }
      />

      <DashboardGrid
        variant="kpi"
        ariaLabel="KPI widgets — drag to reorder"
        items={kpiItems}
        onReorder={handleReorder('kpi')}
        disabled={initialLoading}
      />

      <DashboardGrid
        variant="main"
        ariaLabel="Dashboard widgets — drag to reorder"
        items={mainItems}
        onReorder={handleReorder('main')}
      />
    </div>
  );
}
