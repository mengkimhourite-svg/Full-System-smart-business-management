import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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

const KPI_KEYS = {
  'kpi-sales': 'totalSales',
  'kpi-revenue': 'revenue',
  'kpi-orders': 'orders',
  'kpi-customers': 'customers',
  'kpi-products': 'products',
  'kpi-lowstock': 'lowStock',
};

const MAIN_KEYS = {
  sales: 'salesTrend.title',
  insights: 'insights.title',
  top: 'topProducts.title',
  orders: 'recentOrders.title',
  lowstock: 'lowStock.title',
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
  const { t } = useTranslation();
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
    { key: 'id', header: t('dashboard.recentOrders.order') },
    { key: 'customer', header: t('dashboard.recentOrders.customer') },
    { key: 'date', header: t('dashboard.recentOrders.date'), render: (v) => formatDate(v) },
    { key: 'total', header: t('dashboard.recentOrders.amount'), render: (v) => formatCurrency(v) },
    {
      key: 'status',
      header: t('dashboard.recentOrders.status'),
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    {
      key: 'action',
      header: '',
      render: (_, row) => (
        <IconButton icon="eye" label={t('dashboard.recentOrders.viewDetails')} onClick={() => navigate(`/orders/${row.id}`)} />
      ),
    },
  ];

  const topColumns = [
    { key: 'name', header: t('dashboard.topProducts.product') },
    { key: 'sku', header: t('dashboard.topProducts.sku') },
    { key: 'sold', header: t('dashboard.topProducts.sold') },
    { key: 'revenue', header: t('dashboard.topProducts.revenue'), render: (v) => formatCurrency(v) },
  ];

  const lowStockColumns = [
    { key: 'name', header: t('dashboard.lowStock.product') },
    { key: 'sku', header: t('dashboard.lowStock.sku') },
    { key: 'current', header: t('dashboard.lowStock.stock') },
    {
      key: 'status',
      header: t('dashboard.lowStock.status'),
      render: (_, row) => (
        <Badge variant={row.current === 0 ? 'danger' : 'warning'}>
          {row.current === 0 ? t('dashboard.lowStock.outOfStock') : t('dashboard.lowStock.lowStock')}
        </Badge>
      ),
    },
  ];

  const kpiCards = {
    'kpi-sales': (
      <StatCard cardId="kpi-sales" label={t('dashboard.kpi.totalSales')} value={formatCurrency(totals.totalSales)} icon="reports" trend="+12.4%" trendVariant="success" />
    ),
    'kpi-revenue': (
      <StatCard cardId="kpi-revenue" label={t('dashboard.kpi.revenue')} value={formatCurrency(totals.totalSales)} icon="sales" hint={t('dashboard.kpi.thisPeriod')} />
    ),
    'kpi-orders': (
      <StatCard cardId="kpi-orders" label={t('dashboard.kpi.orders')} value={totals.totalOrders} icon="sales" trend="+5.1%" trendVariant="success" />
    ),
    'kpi-customers': (
      <StatCard cardId="kpi-customers" label={t('dashboard.kpi.customers')} value={totals.totalCustomers} icon="customers" trend="+3.2%" trendVariant="info" />
    ),
    'kpi-products': (
      <StatCard cardId="kpi-products" label={t('dashboard.kpi.products')} value={totals.totalProducts} icon="products" hint={t('dashboard.kpi.activeCatalog')} />
    ),
    'kpi-lowstock': (
      <StatCard cardId="kpi-lowstock" label={t('dashboard.kpi.lowStock')} value={totals.lowStock} icon="inventory" trend={t('dashboard.kpi.needsAttention')} trendVariant="warning" />
    ),
  };

  const mainCards = {
    sales: (
      <Card title={t('dashboard.salesTrend.title')} description={t('dashboard.salesTrend.description')}>
        {salesLoading ? (
          <Loading variant="block" text={t('dashboard.salesTrend.loading')} />
        ) : salesError ? (
          <EmptyState
            icon={<Icon name="alert" size={32} />}
            title={t('dashboard.salesTrend.errorTitle')}
            description={t('dashboard.salesTrend.errorDesc')}
            action={
              <Button size="sm" variant="outline" leftIcon={<Icon name="refresh" size={16} />} onClick={refetchSales}>
                {t('common.retry')}
              </Button>
            }
          />
        ) : overview?.labels?.length ? (
          <LineChart
            labels={overview.labels}
            series={[{ name: t('dashboard.topProducts.revenue'), color: 'var(--color-primary)', values: overview.data || [] }]}
          />
        ) : (
          <EmptyState
            icon={<Icon name="reports" size={32} />}
            title={t('dashboard.salesTrend.emptyTitle')}
            description={t('dashboard.salesTrend.emptyDesc')}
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
              <Typography variant="h3">{t('dashboard.insights.title')}</Typography>
              <Typography variant="body-sm" color="muted">
                {t('dashboard.insights.subtitle')}
              </Typography>
            </div>
          </div>
        }
      >
        {insightsLoading ? (
          <Loading variant="block" text={t('dashboard.insights.loading')} />
        ) : insightsError ? (
          <EmptyState
            icon={<Icon name="alert" size={32} />}
            title={t('dashboard.insights.errorTitle')}
            description={t('dashboard.insights.errorDesc')}
            action={
              <Button size="sm" variant="outline" leftIcon={<Icon name="refresh" size={16} />} onClick={refetchInsights}>
                {t('common.retry')}
              </Button>
            }
          />
        ) : insights.length === 0 ? (
          <EmptyState
            icon={<Icon name="sparkles" size={32} />}
            title={t('dashboard.insights.emptyTitle')}
            description={t('dashboard.insights.emptyDesc')}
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
        title={t('dashboard.topProducts.title')}
        description={t('dashboard.topProducts.description')}
        action={
          <Button size="sm" variant="ghost" onClick={() => navigate('/products')}>
            {t('dashboard.viewAll')}
          </Button>
        }
      >
        <Table columns={topColumns} data={topProducts} loading={loading} />
      </Card>
    ),
    orders: (
      <Card
        title={t('dashboard.recentOrders.title')}
        description={t('dashboard.recentOrders.description')}
        action={
          <Button size="sm" variant="ghost" onClick={() => navigate('/orders')}>
            {t('dashboard.viewAll')}
          </Button>
        }
      >
        <Table
          columns={orderColumns}
          data={recentOrders}
          loading={loading}
          emptyState={
            <EmptyState icon={<Icon name="sales" size={32} />} title={t('dashboard.recentOrders.emptyTitle')} description={t('dashboard.recentOrders.emptyDesc')} />
          }
        />
      </Card>
    ),
    lowstock: (
      <Card
        title={t('dashboard.lowStock.title')}
        description={t('dashboard.lowStock.description')}
        action={
          <Button size="sm" variant="ghost" onClick={() => navigate('/inventory')}>
            {t('dashboard.viewAll')}
          </Button>
        }
      >
        <Table
          columns={lowStockColumns}
          data={lowStock}
          loading={loading}
          emptyState={
            <EmptyState icon={<Icon name="inventory" size={32} />} title={t('dashboard.lowStock.emptyTitle')} description={t('dashboard.lowStock.emptyDesc')} />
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
      ? KPI_ORDER_DEFAULT.map((id) => ({ id, label: t(`dashboard.kpi.${KPI_KEYS[id]}`), span: 1, node: <SkeletonKpi key={id} /> }))
      : layout.kpi.map((id) => ({ id, label: t(`dashboard.kpi.${KPI_KEYS[id]}`), span: 1, node: kpiCards[id] }))
  ).filter(Boolean);

  const mainItems = layout.main
    .map((id) => ({ id, label: t(`dashboard.${MAIN_KEYS[id]}`), span: MAIN_SPANS[id], node: mainCards[id] }))
    .filter(Boolean);

  return (
    <div>
      <PageHeader
        title={t('dashboard.welcomeBack', { name: user?.name?.split(' ')[0] || '' })}
        subtitle={t('dashboard.subtitle')}
        actions={
          <>
            <CardColorManager />
            <Button variant="outline" leftIcon={<Icon name="refresh" size={18} />} onClick={refreshAll}>
              {t('dashboard.refresh')}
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
