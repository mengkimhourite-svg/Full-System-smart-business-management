import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import PageHeader from '../../components/common/PageHeader.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import ActionButtons from '../../components/common/actions/ActionButtons.jsx';
import { useTranslation } from 'react-i18next';
import { useAsync } from '../../hooks/useAsync.js';
import { useChartTheme } from '../../hooks/useChartTheme.js';
import { getCustomerAnalysis } from '../../services/aiApi.js';
import { formatCurrency } from '../../utils/format.js';

const PAGE_SIZE = 10;

const segmentConfig = {
  VIP: { variant: 'warning', className: 'segment-badge--vip' },
  Loyal: { variant: 'success', className: 'segment-badge--loyal' },
  Regular: { variant: 'default', className: 'segment-badge--regular' },
  New: { variant: 'info', className: 'segment-badge--new' },
  AtRisk: { variant: 'danger', className: 'segment-badge--at-risk' },
};

function formatCustomerId(id) {
  return `CUS${String(id).padStart(3, '0')}`;
}

export default function CustomerInsights() {
  const theme = useChartTheme();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState('');
  const [sortKey, setSortKey] = useState('ai_score');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const SEGMENT_COLORS = [theme.status.warning, theme.status.success, 'var(--color-text-muted)', theme.series.revenue, theme.status.danger];

  const { data, loading } = useAsync(() => getCustomerAnalysis(), []);

  const customers = data?.customers || [];
  const summary = data?.summary || {};
  const segmentDistribution = data?.segmentDistribution || {};
  const customerGrowth = data?.customerGrowth || { labels: [], data: [] };
  const revenueByCustomer = data?.revenueByCustomer || [];
  const retentionRate = data?.retentionRate || { labels: [], data: [] };

  const filtered = useMemo(() => {
    let result = customers.filter((c) => {
      const matchesSearch =
        !search ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.email?.toLowerCase().includes(search.toLowerCase()) ||
        formatCustomerId(c.id).toLowerCase().includes(search.toLowerCase());
      const matchesSegment = !segment || c.segment === segment || (segment === 'At Risk' && c.churn_risk === 'High');
      return matchesSearch && matchesSegment;
    });

    result.sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'id' || sortKey === 'ai_score' || sortKey === 'clv' || sortKey === 'spent' || sortKey === 'orders') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else {
        aVal = String(aVal || '').toLowerCase();
        bVal = String(bVal || '').toLowerCase();
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [customers, search, segment, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const getSortIndicator = (key) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? ' ↑' : ' ↓';
  };

  const columns = [
    {
      key: 'id',
      header: 'ID',
      sortable: true,
      render: (v) => (
        <span className="customer-insight-id-badge">{formatCustomerId(v)}</span>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (v) => (
        <span className="customer-insight-name">{v}</span>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      sortable: true,
      render: (v) => (
        <span className="customer-insight-phone">{v || '—'}</span>
      ),
    },
    {
      key: 'orders',
      header: 'Total Orders',
      sortable: true,
      className: 'text-center',
      render: (v) => (
        <span className="customer-insight-orders">{v || 0}</span>
      ),
    },
    {
      key: 'spent',
      header: 'Total Spent',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="customer-insight-spent">{formatCurrency(v || 0)}</span>
      ),
    },
    {
      key: 'last',
      header: 'Last Purchase',
      sortable: true,
      render: (v) => (
        <span className="customer-insight-last-purchase">{v || '—'}</span>
      ),
    },
    {
      key: 'ai_score',
      header: 'AI Score',
      sortable: true,
      className: 'text-center',
      render: (v) => {
        const score = v || 0;
        const color = score >= 80 ? 'var(--color-success)' : score >= 60 ? 'var(--color-warning)' : 'var(--color-danger)';
        return (
          <div className="ai-score-cell">
            <div className="ai-score-bar">
              <div className="ai-score-fill" style={{ width: `${score}%`, backgroundColor: color }} />
            </div>
            <span className="ai-score-value" style={{ color }}>{score}</span>
          </div>
        );
      },
    },
    {
      key: 'segment',
      header: 'Segment',
      sortable: true,
      className: 'text-center',
      render: (v, row) => {
        const segment = row.churn_risk === 'High' ? 'At Risk' : v;
        const config = segmentConfig[segment] || segmentConfig.Regular;
        return (
          <Badge variant={config.variant} className={`segment-badge ${config.className}`}>
            {segment}
          </Badge>
        );
      },
    },
    {
      key: 'action',
      header: 'Actions',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <ActionButtons
          onView={() => navigate(`/customers/${encodeURIComponent(row.email)}`)}
          onEdit={() => navigate(`/customers/${encodeURIComponent(row.email)}/edit`)}
          onDelete={() => {}}
        />
      ),
    },
  ];

  // Chart data transformations
  const customerGrowthData = customerGrowth.labels?.map((label, idx) => ({
    name: label,
    customers: customerGrowth.data?.[idx] || 0,
  })) || [];

  const revenueByCustomerData = revenueByCustomer.map((c) => ({
    name: c.name,
    revenue: c.revenue,
  }));

  const retentionRateData = retentionRate.labels?.map((label, idx) => ({
    name: label,
    rate: retentionRate.data?.[idx] || 0,
  })) || [];

  const segmentDistributionData = Object.entries(segmentDistribution).map(([name, value]) => ({
    name,
    value,
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="chart-tooltip">
          <p className="chart-tooltip-label">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="chart-tooltip-value" style={{ color: entry.color }}>
              {entry.name}: {typeof entry.value === 'number' && entry.value > 1000 ? formatCurrency(entry.value) : entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="customer-insights-page">
      <PageHeader
        title={t('ai.customerInsights.customerInsightsTitle')}
        subtitle={t('ai.customerInsights.customerInsightsSub')}
        actions={
          <Button variant="outline" leftIcon={<Icon name="sparkles" size={18} />} onClick={() => navigate('/ai')}>
            AI Hub
          </Button>
        }
      />

      {/* KPI Cards */}
      <motion.div
        className="customer-insights-kpis"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="kpi-card">
          <div className="kpi-icon kpi-icon--total">
            <Icon name="customers" size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-value">{summary.totalCustomers || 0}</span>
            <span className="kpi-label">{t('ai.customerInsights.totalCustomers')}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon kpi-icon--active">
            <Icon name="check" size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-value">{summary.activeCustomers || 0}</span>
            <span className="kpi-label">{t('ai.customerInsights.activeCustomers')}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon kpi-icon--new">
            <Icon name="plus" size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-value">{summary.newCustomers || 0}</span>
            <span className="kpi-label">{t('ai.customerInsights.newCustomers')}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon kpi-icon--returning">
            <Icon name="refresh" size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-value">{summary.returningCustomers || 0}</span>
            <span className="kpi-label">{t('ai.customerInsights.returningCustomers')}</span>
          </div>
        </div>
      </motion.div>

      {/* AI Analytics Cards */}
      <motion.div
        className="customer-insights-ai-analytics"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <div className="ai-analytics-card">
          <div className="ai-analytics-icon">
            <Icon name="sparkles" size={24} />
          </div>
          <div className="ai-analytics-content">
            <span className="ai-analytics-label">{t('ai.customerInsights.avgCLV')}</span>
            <span className="ai-analytics-value">{formatCurrency(summary.avgCLV || 0)}</span>
          </div>
        </div>
        <div className="ai-analytics-card">
          <div className="ai-analytics-icon">
            <Icon name="reports" size={24} />
          </div>
          <div className="ai-analytics-content">
            <span className="ai-analytics-label">{t('ai.customerInsights.totalRevenue')}</span>
            <span className="ai-analytics-value">{formatCurrency(summary.totalRevenue || 0)}</span>
          </div>
        </div>
        <div className="ai-analytics-card">
          <div className="ai-analytics-icon">
            <Icon name="ai" size={24} />
          </div>
          <div className="ai-analytics-content">
            <span className="ai-analytics-label">{t('ai.customerInsights.avgAIScore')}</span>
            <span className="ai-analytics-value">{summary.avgScore || 0}</span>
          </div>
        </div>
      </motion.div>

      {/* Charts Row */}
      <motion.div
        className="customer-insights-charts"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <div className="chart-card">
          <div className="chart-card-header">
            <h3 className="chart-card-title">{t('ai.customerInsights.customerGrowthChart')}</h3>
            <span className="chart-card-subtitle">{t('ai.customerInsights.newPerMonth')}</span>
          </div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={customerGrowthData}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                <XAxis dataKey="name" stroke={theme.tick} fontSize={12} />
                <YAxis stroke={theme.tick} fontSize={12} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="customers" stroke={theme.series.customers} strokeWidth={2} dot={{ fill: theme.series.customers, strokeWidth: 2 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="chart-card">
          <div className="chart-card-header">
            <h3 className="chart-card-title">{t('ai.customerInsights.revenueByCustomer')}</h3>
            <span className="chart-card-subtitle">{t('ai.customerInsights.top5Customers')}</span>
          </div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueByCustomerData}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                <XAxis dataKey="name" stroke={theme.tick} fontSize={12} />
                <YAxis stroke={theme.tick} fontSize={12} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="revenue" fill={theme.series.customers} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="chart-card">
          <div className="chart-card-header">
            <h3 className="chart-card-title">{t('ai.customerInsights.retentionRate')}</h3>
            <span className="chart-card-subtitle">{t('ai.customerInsights.monthlyRetention')}</span>
          </div>
          <div className="chart-card-body">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={retentionRateData}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                <XAxis dataKey="name" stroke={theme.tick} fontSize={12} />
                <YAxis stroke={theme.tick} fontSize={12} domain={[0, 100]} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="rate" stroke={theme.status.success} strokeWidth={2} dot={{ fill: theme.status.success, strokeWidth: 2 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="chart-card">
          <div className="chart-card-header">
            <h3 className="chart-card-title">{t('ai.customerInsights.customerSegments')}</h3>
            <span className="chart-card-subtitle">{t('ai.customerInsights.segmentDistribution')}</span>
          </div>
          <div className="chart-card-body chart-card-body--doughnut">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={segmentDistributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {segmentDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={SEGMENT_COLORS[index % SEGMENT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value) => <span style={{ color: 'var(--color-text-secondary)' }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>

      {/* AI Insight */}
      {data?.insight && (
        <motion.div
          className="customer-insights-ai-insight"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
        >
          <div className="ai-insight-icon">
            <Icon name="sparkles" size={20} />
          </div>
          <div className="ai-insight-content">
            <span className="ai-insight-label">{t('ai.customerInsights.aiInsight')}</span>
            <span className="ai-insight-text">{data.insight}</span>
          </div>
        </motion.div>
      )}

      {/* Filters */}
      <motion.div
        className="customer-insights-filters"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.5 }}
      >
        <div className="customer-insights-search">
          <Icon name="search" size={16} className="customer-insights-search-icon" />
          <input
            type="text"
            placeholder={t('ai.customerInsights.searchCustomers')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="customer-insights-search-input"
          />
          {search && (
            <button
              className="customer-insights-search-clear"
              onClick={() => setSearch('')}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="customer-insights-filters-right">
          <select
            value={segment}
            onChange={(e) => { setSegment(e.target.value); setPage(1); }}
            className="customer-insights-segment-select"
          >
            <option value="">{t('ai.customerInsights.allSegments')}</option>
            <option value="VIP">{t('ai.customerInsights.vip')}</option>
            <option value="Loyal">{t('ai.customerInsights.loyal')}</option>
            <option value="Regular">{t('ai.customerInsights.regular')}</option>
            <option value="New">{t('ai.customerInsights.newCustomersOpt')}</option>
            <option value="At Risk">{t('ai.customerInsights.atRisk')}</option>
          </select>
          <Button variant="ghost" onClick={() => { setSearch(''); setSegment(''); setPage(1); }} className="customer-insights-reset-btn">
            <Icon name="refresh" size={14} />
            Reset
          </Button>
        </div>
      </motion.div>

      {/* Table */}
      <motion.div
        className="customer-insights-table-wrapper"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.6 }}
      >
        <div className="customer-insights-table">
          <div className="customer-insights-table-header">
            <div className="customer-insights-table-row">
              {columns.map((col) => (
                <div
                  key={col.key}
                  className={`customer-insights-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  {col.header}
                  {col.sortable && (
                    <span className="sort-indicator">
                      {getSortIndicator(col.key) || ' ↕'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="customer-insights-table-body">
            {loading ? (
              <div className="customer-insights-table-loading">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="customer-insights-table-row skeleton-row">
                    {columns.map((col) => (
                      <div key={col.key} className={`customer-insights-table-cell ${col.className || ''}`}>
                        <div className="skeleton-block" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : pageRows.length === 0 ? (
              <div className="customer-insights-empty">
                <Icon name="customers" size={48} className="customer-insights-empty-icon" />
                <h3>{t('ai.customerInsights.noCustomersFound')}</h3>
                <p>{t('ai.customerInsights.tryAdjusting')}</p>
              </div>
            ) : (
              pageRows.map((row, idx) => (
                <motion.div
                  key={row.id || idx}
                  className="customer-insights-table-row"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.03 }}
                >
                  {columns.map((col) => (
                    <div key={col.key} className={`customer-insights-table-cell ${col.className || ''}`}>
                      {col.render ? col.render(row[col.key], row) : row[col.key]}
                    </div>
                  ))}
                </motion.div>
              ))
            )}
          </div>
        </div>
      </motion.div>

      {/* Pagination */}
      <div className="customer-insights-pagination">
        <div className="customer-insights-pagination-info">
          Showing {filtered.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
          {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} customers
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>

      {/* Recommendations */}
      {data?.recommendations && data.recommendations.length > 0 && (
        <motion.div
          className="customer-insights-recommendations"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.7 }}
        >
          <div className="recommendations-header">
            <Icon name="ai" size={20} />
            <h3 className="recommendations-title">{t('ai.recommendations.recommendationsTitle')}</h3>
          </div>
          <div className="recommendations-list">
            {data.recommendations.map((rec, idx) => (
              <div key={idx} className="recommendation-item">
                <Icon name="check" size={16} className="recommendation-icon" />
                <span className="recommendation-text">{rec}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
