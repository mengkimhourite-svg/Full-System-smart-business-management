import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Select from '../../components/common/Select.jsx';
import Icon from '../../components/common/Icon.jsx';
import ChartPlaceholder from '../../components/common/ChartPlaceholder.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import LineChart from '../../components/common/LineChart.jsx';
import Table from '../../components/common/Table.jsx';
import Alert from '../../components/common/Alert.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Badge from '../../components/common/Badge.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { formatCurrency, formatNumber } from '../../utils/format.js';
import { getSalesOverview } from '../../services/salesApi.js';
import {
  getReportDashboard,
  getSalesReport,
  getPurchasesReport,
  getInventoryReport,
  getExpensesReport,
  getProfitLoss,
} from '../../services/reportApi.js';

const FETCHERS = {
  sales: getSalesReport,
  purchases: getPurchasesReport,
  inventory: getInventoryReport,
  expenses: getExpensesReport,
  'profit-loss': getProfitLoss,
};

function ComparisonStat({ label, data }) {
  const { t } = useTranslation();
  if (!data?.comparison) return null;
  const { value, unit = '%', trend } = data.comparison;
  const variant = trend === 'down' ? 'danger' : 'success';
  const sign = value > 0 ? '+' : '';
  return (
    <StatCard
      label={label}
      value={formatCurrency(data.total)}
      icon="reports"
      trend={`${sign}${value}${unit}`}
      trendVariant={variant}
      hint={t('reports.vsPrevious')}
    />
  );
}

function ReportPanel({ tab, range }) {
  const { t } = useTranslation();
  const { data, loading, error } = useAsync(() => FETCHERS[tab]({ period: range }), [tab, range]);

  if (loading) return <Loading variant="page" text={t('reports.loading')} />;
  if (error) {
    return (
      <Alert variant="danger">
        {error.message || t('reports.errorTitle')}
      </Alert>
    );
  }
  if (!data) {
    return (
      <EmptyState
        icon={<Icon name="reports" size={36} />}
        title={t('reports.noData')}
        description={t('reports.noDataDesc')}
      />
    );
  }

  if (tab === 'sales') {
    return (
      <>
        <div className="stat-grid">
          <ComparisonStat label={t('reports.sales.totalSales')} data={data} />
          <StatCard label={t('reports.sales.monthsTracked')} value={data.labels?.length || 0} icon="sales" />
        </div>
        <Card title={t('reports.sales.title')} description={t('reports.sales.description', { range })}>
          <LineChart
            labels={data.labels || []}
            series={[{ name: t('reports.tabs.sales'), color: 'var(--color-primary)', values: data.data || [] }]}
            height={280}
          />
        </Card>
      </>
    );
  }

  if (tab === 'purchases') {
    return (
      <>
        <div className="stat-grid">
          <ComparisonStat label={t('reports.purchases.totalPurchases')} data={data} />
          <StatCard label={t('reports.purchases.monthsTracked')} value={data.labels?.length || 0} icon="products" />
        </div>
        <Card title={t('reports.purchases.title')} description={t('reports.purchases.description', { range })}>
          <LineChart
            labels={data.labels || []}
            series={[{ name: t('reports.tabs.purchases'), color: 'var(--color-success)', values: data.data || [] }]}
            height={280}
          />
        </Card>
      </>
    );
  }

  if (tab === 'expenses') {
    const categoryRows = (data.byCategory || []).map((c) => ({
      category: c.category,
      amount: c.amount,
    }));
    return (
      <>
        <div className="stat-grid">
          <ComparisonStat label={t('reports.expenses.totalExpenses')} data={data} />
          <StatCard label={t('reports.expenses.monthsTracked')} value={data.labels?.length || 0} icon="reports" />
        </div>
        <Card title={t('reports.expenses.title')} description={t('reports.expenses.description', { range })}>
          <LineChart
            labels={data.labels || []}
            series={[{ name: t('reports.tabs.expenses'), color: 'var(--color-warning)', values: data.data || [] }]}
            height={280}
          />
        </Card>
        <Card title={t('reports.expenses.byCategory')} description={t('reports.expenses.byCategoryDesc')}>
          <Table
            columns={[
              { key: 'category', header: t('reports.expenses.category'), render: (v) => <Badge variant="neutral">{v}</Badge> },
              {
                key: 'amount',
                header: t('reports.expenses.amount'),
                render: (v) => formatCurrency(v),
              },
            ]}
            data={categoryRows}
            rowKey="category"
            emptyState={<EmptyState icon={<Icon name="reports" size={32} />} title={t('reports.expenses.noCategories')} />}
          />
        </Card>
      </>
    );
  }

  if (tab === 'inventory') {
    return (
      <>
        <div className="stat-grid">
          <StatCard label={t('reports.inventory.totalStockValue')} value={formatCurrency(data.totalValue)} icon="inventory" />
          <StatCard label={t('reports.inventory.totalItems')} value={formatNumber(data.totalItems)} icon="products" />
          <StatCard
            label={t('reports.inventory.lowStockSKUs')}
            value={formatNumber(data.lowStock)}
            icon="alert"
            trendVariant="warning"
            hint={t('reports.inventory.needsReorder')}
          />
        </div>
        <Card title={t('reports.inventory.byCategory')} description={t('reports.inventory.byCategoryDesc')}>
          <Table
            columns={[
              { key: 'category', header: t('reports.inventory.category') },
              { key: 'value', header: t('reports.inventory.stockValue'), render: (v) => formatCurrency(v) },
              { key: 'items', header: t('reports.inventory.items'), render: (v) => formatNumber(v) },
            ]}
            data={data.byCategory || []}
            rowKey="category"
            emptyState={<EmptyState icon={<Icon name="inventory" size={32} />} title={t('reports.inventory.noInventory')} />}
          />
        </Card>
      </>
    );
  }

  // profit-loss
  return (
    <>
      <div className="stat-grid">
        <StatCard label={t('reports.profitLoss.revenue')} value={formatCurrency(data.revenue)} icon="sales" trendVariant="success" />
        <StatCard label={t('reports.profitLoss.expenses')} value={formatCurrency(data.expenses)} icon="reports" trendVariant="warning" />
        <StatCard label={t('reports.profitLoss.netProfit')} value={formatCurrency(data.profit)} icon="reports" trendVariant="success" />
        <StatCard label={t('reports.profitLoss.margin')} value={`${data.margin}%`} icon="reports" trendVariant="info" />
      </div>
      <Card title={t('reports.profitLoss.title')} description={t('reports.profitLoss.description', { range })}>
        <LineChart
          labels={data.monthly?.labels || []}
          series={[
            { name: t('reports.profitLoss.revenue'), color: 'var(--color-primary)', values: data.monthly?.revenue || [] },
            { name: t('reports.profitLoss.expenses'), color: 'var(--color-danger)', values: data.monthly?.expenses || [] },
          ]}
          height={280}
        />
      </Card>
    </>
  );
}

export default function Reports() {
  const { t } = useTranslation();
  const [range, setRange] = useState('This Month');
  const [tab, setTab] = useState('sales');

  const { data: overview, loading: overviewLoading } = useAsync(() => getSalesOverview(), []);
  const { data: dashboard, loading: dashboardLoading } = useAsync(() => getReportDashboard(), []);

  const RANGES = [t('common.time.today'), t('common.time.thisWeek'), t('common.time.thisMonth'), t('common.time.thisQuarter'), t('common.time.thisYear')];

  const TABS = [
    { key: 'sales', label: t('reports.tabs.sales') },
    { key: 'purchases', label: t('reports.tabs.purchases') },
    { key: 'inventory', label: t('reports.tabs.inventory') },
    { key: 'expenses', label: t('reports.tabs.expenses') },
    { key: 'profit-loss', label: t('reports.tabs.profitLoss') },
  ];

  return (
    <div className="page-stack">
      <PageHeader
        title={t('reports.title')}
        
        actions={
          <Button variant="outline" leftIcon={<Icon name="reports" size={18} />}>
            {t('reports.export')}
          </Button>
        }
      />

      <div className="stat-grid">
        <StatCard
          label={t('reports.overview.totalSales')}
          value={dashboardLoading ? '…' : formatCurrency(dashboard?.totalSales)}
          icon="sales"
        />
        <StatCard
          label={t('reports.overview.totalExpenses')}
          value={dashboardLoading ? '…' : formatCurrency(dashboard?.totalExpenses)}
          icon="reports"
        />
        <StatCard
          label={t('reports.overview.netProfit')}
          value={dashboardLoading ? '…' : formatCurrency(dashboard?.netProfit)}
          icon="reports"
        />
        <StatCard label={t('reports.overview.openOrders')} value={dashboardLoading ? '…' : formatNumber(dashboard?.orders)} icon="products" />
      </div>

      <div className="page-toolbar">
        <div className="toolbar-field--sm">
          <Select
            label={t('reports.dateRange')}
            options={RANGES}
            value={range}
            onChange={(e) => setRange(e.target.value)}
          />
        </div>
      </div>

      <div className="page-section">
        <ChartPlaceholder
          title={t('reports.sales.title')}
          subtitle={t('reports.sales.description', { range })}
          data={overview?.data || []}
          labels={overview?.labels || []}
          height={240}
          loading={overviewLoading}
        />
      </div>

      <div className="tab-row">
        {TABS.map((tabItem) => (
          <Button
            key={tabItem.key}
            size="sm"
            variant={tab === tabItem.key ? 'primary' : 'outline'}
            onClick={() => setTab(tabItem.key)}
          >
            {tabItem.label}
          </Button>
        ))}
      </div>

      <ReportPanel tab={tab} range={range} />
    </div>
  );
}
