import React, { useState } from 'react';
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

const RANGES = ['Today', 'This Week', 'This Month', 'This Quarter', 'This Year'];

const TABS = [
  { key: 'sales', label: 'Sales' },
  { key: 'purchases', label: 'Purchases' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'profit-loss', label: 'Profit & Loss' },
];

const FETCHERS = {
  sales: getSalesReport,
  purchases: getPurchasesReport,
  inventory: getInventoryReport,
  expenses: getExpensesReport,
  'profit-loss': getProfitLoss,
};

function ComparisonStat({ label, data }) {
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
      hint="vs. previous period"
    />
  );
}

function ReportPanel({ tab, range }) {
  const { data, loading, error } = useAsync(() => FETCHERS[tab]({ period: range }), [tab, range]);

  if (loading) return <Loading variant="page" text="Loading report…" />;
  if (error) {
    return (
      <Alert variant="danger">
        {error.message || 'Failed to load this report.'}
      </Alert>
    );
  }
  if (!data) {
    return (
      <EmptyState
        icon={<Icon name="reports" size={36} />}
        title="No report data"
        description="There is nothing to show for this period."
      />
    );
  }

  if (tab === 'sales') {
    return (
      <>
        <div className="stat-grid">
          <ComparisonStat label="Total Sales" data={data} />
          <StatCard label="Months Tracked" value={data.labels?.length || 0} icon="sales" />
        </div>
        <Card title="Sales Trend" description={`Revenue over time (${range})`}>
          <LineChart
            labels={data.labels || []}
            series={[{ name: 'Sales', color: 'var(--color-primary)', values: data.data || [] }]}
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
          <ComparisonStat label="Total Purchases" data={data} />
          <StatCard label="Months Tracked" value={data.labels?.length || 0} icon="products" />
        </div>
        <Card title="Purchases Trend" description={`Procurement spend over time (${range})`}>
          <LineChart
            labels={data.labels || []}
            series={[{ name: 'Purchases', color: 'var(--color-success)', values: data.data || [] }]}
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
          <ComparisonStat label="Total Expenses" data={data} />
          <StatCard label="Months Tracked" value={data.labels?.length || 0} icon="reports" />
        </div>
        <Card title="Expenses Trend" description={`Expense outlay over time (${range})`}>
          <LineChart
            labels={data.labels || []}
            series={[{ name: 'Expenses', color: 'var(--color-warning)', values: data.data || [] }]}
            height={280}
          />
        </Card>
        <Card title="Expenses by Category" description="Breakdown of spend per category">
          <Table
            columns={[
              { key: 'category', header: 'Category', render: (v) => <Badge variant="neutral">{v}</Badge> },
              {
                key: 'amount',
                header: 'Amount',
                render: (v) => formatCurrency(v),
              },
            ]}
            data={categoryRows}
            rowKey="category"
            emptyState={<EmptyState icon={<Icon name="reports" size={32} />} title="No categories" />}
          />
        </Card>
      </>
    );
  }

  if (tab === 'inventory') {
    return (
      <>
        <div className="stat-grid">
          <StatCard label="Total Stock Value" value={formatCurrency(data.totalValue)} icon="inventory" />
          <StatCard label="Total Items" value={formatNumber(data.totalItems)} icon="products" />
          <StatCard
            label="Low Stock SKUs"
            value={formatNumber(data.lowStock)}
            icon="alert"
            trendVariant="warning"
            hint="Needs reorder"
          />
        </div>
        <Card title="Inventory by Category" description="Valuation and item counts per category">
          <Table
            columns={[
              { key: 'category', header: 'Category' },
              { key: 'value', header: 'Stock Value', render: (v) => formatCurrency(v) },
              { key: 'items', header: 'Items', render: (v) => formatNumber(v) },
            ]}
            data={data.byCategory || []}
            rowKey="category"
            emptyState={<EmptyState icon={<Icon name="inventory" size={32} />} title="No inventory" />}
          />
        </Card>
      </>
    );
  }

  // profit-loss
  return (
    <>
      <div className="stat-grid">
        <StatCard label="Revenue" value={formatCurrency(data.revenue)} icon="sales" trendVariant="success" />
        <StatCard label="Expenses" value={formatCurrency(data.expenses)} icon="reports" trendVariant="warning" />
        <StatCard label="Net Profit" value={formatCurrency(data.profit)} icon="reports" trendVariant="success" />
        <StatCard label="Margin" value={`${data.margin}%`} icon="reports" trendVariant="info" />
      </div>
      <Card title="Revenue vs Expenses" description={`Monthly performance (${range})`}>
        <LineChart
          labels={data.monthly?.labels || []}
          series={[
            { name: 'Revenue', color: 'var(--color-primary)', values: data.monthly?.revenue || [] },
            { name: 'Expenses', color: 'var(--color-danger)', values: data.monthly?.expenses || [] },
          ]}
          height={280}
        />
      </Card>
    </>
  );
}

export default function Reports() {
  const [range, setRange] = useState('This Month');
  const [tab, setTab] = useState('sales');

  const { data: overview, loading: overviewLoading } = useAsync(() => getSalesOverview(), []);
  const { data: dashboard, loading: dashboardLoading } = useAsync(() => getReportDashboard(), []);

  return (
    <div>
      <PageHeader
        title="Reports"
        
        actions={
          <Button variant="outline" leftIcon={<Icon name="reports" size={18} />}>
            Export
          </Button>
        }
      />

      <div className="stat-grid">
        <StatCard
          label="Total Sales"
          value={dashboardLoading ? '…' : formatCurrency(dashboard?.totalSales)}
          icon="sales"
        />
        <StatCard
          label="Total Expenses"
          value={dashboardLoading ? '…' : formatCurrency(dashboard?.totalExpenses)}
          icon="reports"
        />
        <StatCard
          label="Net Profit"
          value={dashboardLoading ? '…' : formatCurrency(dashboard?.netProfit)}
          icon="reports"
        />
        <StatCard label="Open Orders" value={dashboardLoading ? '…' : formatNumber(dashboard?.orders)} icon="products" />
      </div>

      <div className="page-toolbar">
        <div className="toolbar-field--sm">
          <Select
            label="Date range"
            options={RANGES}
            value={range}
            onChange={(e) => setRange(e.target.value)}
          />
        </div>
      </div>

      <div className="page-section">
        <ChartPlaceholder
          title="Sales Trend"
          subtitle={`Overview for ${range}`}
          data={overview?.data || []}
          labels={overview?.labels || []}
          height={240}
          loading={overviewLoading}
        />
      </div>

      <div className="tab-row">
        {TABS.map((t) => (
          <Button
            key={t.key}
            size="sm"
            variant={tab === t.key ? 'primary' : 'outline'}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      <ReportPanel tab={tab} range={range} />
    </div>
  );
}
