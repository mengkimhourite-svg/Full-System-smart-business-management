import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import Icon from '../../components/common/Icon.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import ActionButtons from '../../components/common/actions/ActionButtons.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useChartTheme } from '../../hooks/useChartTheme.js';
import { getReportsCenter } from '../../services/reportApi.js';
import { formatCurrency, formatDate } from '../../utils/format.js';

const PAGE_SIZE = 10;

const categoryConfig = {
  Sales: { color: 'var(--color-info)', icon: 'sales' },
  Purchases: { color: 'var(--color-success)', icon: 'cart' },
  Inventory: { color: 'var(--color-warning)', icon: 'inventory' },
  Products: { color: 'var(--color-info)', icon: 'products' },
  Customers: { color: 'var(--color-secondary)', icon: 'customers' },
  Suppliers: { color: 'var(--color-warning)', icon: 'suppliers' },
  Expenses: { color: 'var(--color-danger)', icon: 'reports' },
  Finance: { color: 'var(--color-success)', icon: 'reports' },
  'AI Insights': { color: 'var(--color-secondary)', icon: 'ai' },
};

const statusConfig = {
  Completed: { variant: 'success', className: 'report-status--completed' },
  Processing: { variant: 'info', className: 'report-status--processing' },
  Pending: { variant: 'warning', className: 'report-status--pending' },
  Failed: { variant: 'danger', className: 'report-status--failed' },
};

function formatReportId(id) {
  return `RPT${String(id).padStart(3, '0')}`;
}

function KPICard({ title, value, change, trend, period, icon, color, isCurrency }) {
  return (
    <motion.div
      className="reports-center-kpi-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="reports-center-kpi-header">
        <div className="reports-center-kpi-icon" style={{ backgroundColor: `${color}20`, color }}>
          <Icon name={icon} size={20} />
        </div>
        <div className={`reports-center-kpi-change ${trend === 'up' ? 'positive' : 'negative'}`}>
          <Icon name={trend === 'up' ? 'arrow-right' : 'refresh'} size={14} />
          <span>{change > 0 ? '+' : ''}{change}%</span>
        </div>
      </div>
      <div className="reports-center-kpi-value">
        {isCurrency ? formatCurrency(value) : value.toLocaleString()}
      </div>
      <div className="reports-center-kpi-title">{title}</div>
      <div className="reports-center-kpi-period">{period}</div>
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="reports-center-chart-tooltip">
      <p className="reports-center-chart-tooltip-label">{label}</p>
      {payload.map((entry, idx) => (
        <p key={idx} className="reports-center-chart-tooltip-item" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' && entry.value > 1000 
            ? formatCurrency(entry.value) 
            : entry.value}
        </p>
      ))}
    </div>
  );
};

export default function ReportsCenter() {
  const theme = useChartTheme();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [sortKey, setSortKey] = useState('generatedDate');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState('overview');

  const { data, loading } = useAsync(() => getReportsCenter(), []);

  const kpis = data?.kpis || {};
  const reports = data?.reports || [];
  const charts = data?.charts || {};

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchesSearch = !search || 
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        formatReportId(r.id).toLowerCase().includes(search.toLowerCase());
      const matchesCategory = !category || r.category === category;
      const matchesStatus = !status || r.status === status;
      return matchesSearch && matchesCategory && matchesStatus;
    }).sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'id') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else if (sortKey === 'generatedDate') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      } else {
        aVal = String(aVal || '').toLowerCase();
        bVal = String(bVal || '').toLowerCase();
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [reports, search, category, status, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredReports.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const getSortIndicator = (key) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? ' ↑' : ' ↓';
  };

  const columns = [
    { key: 'id', header: 'ID', sortable: true, render: (v) => <span className="report-id-badge">{formatReportId(v)}</span> },
    { key: 'name', header: 'Report Name', sortable: true, render: (v) => <span className="report-name">{v}</span> },
    { key: 'category', header: 'Category', sortable: true, className: 'text-center', render: (v) => {
      const config = categoryConfig[v] || { color: 'var(--color-text-muted)', icon: 'reports' };
      return (
        <span className="report-category-badge" style={{ backgroundColor: `${config.color}20`, color: config.color }}>
          <Icon name={config.icon} size={12} />
          {v}
        </span>
      );
    }},
    { key: 'generatedBy', header: 'Generated By', sortable: true, render: (v) => (
      <div className="report-generated-by">
        <span className="report-generated-avatar">
          <Icon name={v === 'AI System' ? 'ai' : 'customers'} size={12} />
        </span>
        <span>{v}</span>
      </div>
    )},
    { key: 'dateRange', header: 'Date Range', sortable: true, render: (v) => <span className="report-date-range">{v}</span> },
    { key: 'generatedDate', header: 'Generated Date', sortable: true, render: (v) => <span className="report-generated-date">{formatDate(v)}</span> },
    { key: 'status', header: 'Status', sortable: true, className: 'text-center', render: (v) => {
      const config = statusConfig[v] || statusConfig.Pending;
      return (
        <Badge variant={config.variant} className={`report-status-badge ${config.className}`}>
          <span className="report-status-dot" />
          {v}
        </Badge>
      );
    }},
    { key: 'action', header: 'Actions', headerClassName: 'actions-col', className: 'actions-col', render: (_, row) => (
      <ActionButtons
        onView={() => console.log('View', row)}
        onPrint={() => console.log('Print', row)}
        onEdit={() => console.log('Export', row)}
      />
    )},
  ];

  const PIE_COLORS = [theme.series.customers, theme.status.success, theme.status.warning, theme.status.danger, theme.series.bar];

  return (
    <div className="reports-center-page">
      <PageHeader
        title="Reports Center"
        subtitle="Enterprise business intelligence and analytics reports"
        actions={
          <div className="reports-center-header-actions">
            <Button variant="ghost" leftIcon={<Icon name="download" size={16} />}>Export All</Button>
            <Button variant="ghost" leftIcon={<Icon name="refresh" size={16} />}>Refresh</Button>
            <Button leftIcon={<Icon name="plus" size={18} />} onClick={() => console.log('Generate Report')}>Generate Report</Button>
          </div>
        }
      />

      {/* Tabs */}
      <div className="reports-center-tabs">
        <button className={`reports-center-tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>Overview</button>
        <button className={`reports-center-tab ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}>All Reports</button>
        <button className={`reports-center-tab ${activeTab === 'analytics' ? 'active' : ''}`} onClick={() => setActiveTab('analytics')}>Analytics</button>
      </div>

      {activeTab === 'overview' && (
        <>
          {/* KPI Cards */}
          <div className="reports-center-kpis">
            <KPICard title="Total Revenue" value={kpis.totalRevenue?.value || 0} change={kpis.totalRevenue?.change || 0} trend={kpis.totalRevenue?.trend || 'up'} period={kpis.totalRevenue?.period} icon="sales" color="#6366f1" isCurrency />
            <KPICard title="Total Sales" value={kpis.totalSales?.value || 0} change={kpis.totalSales?.change || 0} trend={kpis.totalSales?.trend || 'up'} period={kpis.totalSales?.period} icon="reports" color="#22c55e" isCurrency />
            <KPICard title="Total Purchases" value={kpis.totalPurchases?.value || 0} change={kpis.totalPurchases?.change || 0} trend={kpis.totalPurchases?.trend || 'up'} period={kpis.totalPurchases?.period} icon="cart" color="#f59e0b" isCurrency />
            <KPICard title="Total Expenses" value={kpis.totalExpenses?.value || 0} change={kpis.totalExpenses?.change || 0} trend={kpis.totalExpenses?.trend || 'up'} period={kpis.totalExpenses?.period} icon="reports" color="#ef4444" isCurrency />
            <KPICard title="Net Profit" value={kpis.netProfit?.value || 0} change={kpis.netProfit?.change || 0} trend={kpis.netProfit?.trend || 'up'} period={kpis.netProfit?.period} icon="reports" color="#10b981" isCurrency />
          </div>

          {/* Charts Grid */}
          <div className="reports-center-charts-grid">
            {/* Revenue Trend */}
            <motion.div className="reports-center-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
              <div className="reports-center-chart-header">
                <h3 className="reports-center-chart-title">Revenue Trend</h3>
                <span className="reports-center-chart-subtitle">Actual vs Forecast</span>
              </div>
              <div className="reports-center-chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={charts.revenueTrend?.labels?.map((l, i) => ({ name: l, actual: charts.revenueTrend.actual?.[i], forecast: charts.revenueTrend.forecast?.[i] })) || []}>
                    <defs>
                      <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                    <XAxis dataKey="name" stroke={theme.tick} fontSize={12} />
                    <YAxis stroke={theme.tick} fontSize={12} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Area type="monotone" dataKey="actual" stroke="#6366f1" fillOpacity={1} fill="url(#colorActual)" name="Actual" />
                    <Area type="monotone" dataKey="forecast" stroke="#a855f7" fillOpacity={1} fill="url(#colorForecast)" name="Forecast" strokeDasharray="5 5" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Sales Performance */}
            <motion.div className="reports-center-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
              <div className="reports-center-chart-header">
                <h3 className="reports-center-chart-title">Sales Performance</h3>
                <span className="reports-center-chart-subtitle">Revenue & Orders</span>
              </div>
              <div className="reports-center-chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={charts.salesPerformance?.labels?.map((l, i) => ({ name: l, revenue: charts.salesPerformance.revenue?.[i], orders: charts.salesPerformance.orders?.[i] })) || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                    <XAxis dataKey="name" stroke={theme.tick} fontSize={12} />
                    <YAxis yAxisId="left" stroke={theme.tick} fontSize={12} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                    <YAxis yAxisId="right" orientation="right" stroke={theme.tick} fontSize={12} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar yAxisId="left" dataKey="revenue" fill="#6366f1" name="Revenue" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="right" dataKey="orders" fill="#22c55e" name="Orders" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Expense Analysis */}
            <motion.div className="reports-center-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
              <div className="reports-center-chart-header">
                <h3 className="reports-center-chart-title">Expense Analysis</h3>
                <span className="reports-center-chart-subtitle">By Category</span>
              </div>
              <div className="reports-center-chart-container reports-center-chart-container--pie">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={charts.expenseAnalysis?.labels?.map((l, i) => ({ name: l, value: charts.expenseAnalysis.values?.[i] })) || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {(charts.expenseAnalysis?.labels || []).map((_, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Profit Overview */}
            <motion.div className="reports-center-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}>
              <div className="reports-center-chart-header">
                <h3 className="reports-center-chart-title">Profit Overview</h3>
                <span className="reports-center-chart-subtitle">Revenue, Expenses & Profit</span>
              </div>
              <div className="reports-center-chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={charts.profitOverview?.labels?.map((l, i) => ({ name: l, revenue: charts.profitOverview.revenue?.[i], expenses: charts.profitOverview.expenses?.[i], profit: charts.profitOverview.profit?.[i] })) || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                    <XAxis dataKey="name" stroke={theme.tick} fontSize={12} />
                    <YAxis stroke={theme.tick} fontSize={12} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} name="Revenue" />
                    <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} name="Expenses" />
                    <Line type="monotone" dataKey="profit" stroke="#22c55e" strokeWidth={2} dot={{ r: 4 }} name="Profit" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Product Performance */}
            <motion.div className="reports-center-chart-card reports-center-chart-card--wide" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.5 }}>
              <div className="reports-center-chart-header">
                <h3 className="reports-center-chart-title">Product Performance</h3>
                <span className="reports-center-chart-subtitle">Top 5 Products by Revenue</span>
              </div>
              <div className="reports-center-chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={charts.productPerformance || []} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                    <XAxis type="number" stroke={theme.tick} fontSize={12} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                    <YAxis type="category" dataKey="name" stroke={theme.tick} fontSize={11} width={140} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="revenue" fill="#6366f1" name="Revenue" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </div>

          {/* Recent Reports */}
          <motion.div className="reports-center-recent" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.6 }}>
            <div className="reports-center-recent-header">
              <h3 className="reports-center-recent-title">Recent Reports</h3>
              <Button variant="ghost" onClick={() => setActiveTab('reports')}>View All</Button>
            </div>
            <div className="reports-center-recent-list">
              {reports.slice(0, 5).map((report) => {
                const config = categoryConfig[report.category] || { color: 'var(--color-text-muted)', icon: 'reports' };
                return (
                  <div key={report.id} className="reports-center-recent-item">
                    <div className="reports-center-recent-icon" style={{ backgroundColor: `${config.color}20`, color: config.color }}>
                      <Icon name={config.icon} size={18} />
                    </div>
                    <div className="reports-center-recent-content">
                      <span className="reports-center-recent-name">{report.name}</span>
                      <span className="reports-center-recent-meta">{report.category} • {formatDate(report.generatedDate)}</span>
                    </div>
                    <Badge variant={statusConfig[report.status]?.variant || 'default'} className={`report-status-badge ${statusConfig[report.status]?.className || ''}`}>
                      {report.status}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </>
      )}

      {activeTab === 'reports' && (
        <>
          {/* Filters */}
          <motion.div className="reports-center-filters" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
            <div className="reports-center-search">
              <Icon name="search" size={16} className="reports-center-search-icon" />
              <input
                type="text"
                placeholder="Search reports..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="reports-center-search-input"
              />
              {search && (
                <button className="reports-center-search-clear" onClick={() => setSearch('')}>
                  <Icon name="close" size={14} />
                </button>
              )}
            </div>
            <div className="reports-center-filters-right">
              <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="reports-center-select">
                <option value="">All Categories</option>
                {Object.keys(categoryConfig).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="reports-center-select">
                <option value="">All Status</option>
                <option value="Completed">Completed</option>
                <option value="Processing">Processing</option>
                <option value="Pending">Pending</option>
                <option value="Failed">Failed</option>
              </select>
              <Button variant="ghost" onClick={() => { setSearch(''); setCategory(''); setStatus(''); setPage(1); }} className="reports-center-reset-btn">
                <Icon name="refresh" size={14} /> Reset
              </Button>
            </div>
          </motion.div>

          {/* Table */}
          <motion.div className="reports-center-table-wrapper" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
            <div className="reports-center-table">
              <div className="reports-center-table-header">
                <div className="reports-center-table-row">
                  {columns.map((col) => (
                    <div
                      key={col.key}
                      className={`reports-center-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
                      onClick={() => col.sortable && handleSort(col.key)}
                    >
                      {col.header}
                      {col.sortable && <span className="sort-indicator">{getSortIndicator(col.key) || ' ↕'}</span>}
                    </div>
                  ))}
                </div>
              </div>
              <div className="reports-center-table-body">
                {loading ? (
                  <div className="reports-center-table-loading">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="reports-center-table-row skeleton-row">
                        {columns.map((col) => (
                          <div key={col.key} className={`reports-center-table-cell ${col.className || ''}`}><div className="skeleton-block" /></div>
                        ))}
                      </div>
                    ))}
                  </div>
                ) : pageRows.length === 0 ? (
                  <div className="reports-center-empty">
                    <Icon name="reports" size={48} className="reports-center-empty-icon" />
                    <h3>No reports found</h3>
                    <p>Try adjusting your search criteria or generate a new report</p>
                  </div>
                ) : (
                  pageRows.map((row, idx) => (
                    <motion.div
                      key={row.id || idx}
                      className="reports-center-table-row"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.03 }}
                    >
                      {columns.map((col) => (
                        <div key={col.key} className={`reports-center-table-cell ${col.className || ''}`}>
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
          <div className="reports-center-pagination">
            <div className="reports-center-pagination-info">
              Showing {filteredReports.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
              {Math.min(safePage * PAGE_SIZE, filteredReports.length)} of {filteredReports.length} reports
            </div>
            <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </>
      )}

      {activeTab === 'analytics' && (
        <div className="reports-center-analytics">
          <div className="reports-center-analytics-grid">
            <motion.div className="reports-center-analytics-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
              <div className="reports-center-analytics-icon" style={{ backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
                <Icon name="sales" size={24} />
              </div>
              <h4 className="reports-center-analytics-title">Sales Analytics</h4>
              <p className="reports-center-analytics-text">Revenue up 12.5% this month. Top product: Premium Rice 25kg.</p>
              <Button variant="ghost" onClick={() => navigate('/ai/sales')}>View Details</Button>
            </motion.div>
            <motion.div className="reports-center-analytics-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
              <div className="reports-center-analytics-icon" style={{ backgroundColor: 'var(--color-success-soft)', color: 'var(--color-success)' }}>
                <Icon name="customers" size={24} />
              </div>
              <h4 className="reports-center-analytics-title">Customer Analytics</h4>
              <p className="reports-center-analytics-text">932 customers. Retention rate: 87%. Top 10 generate 42% revenue.</p>
              <Button variant="ghost" onClick={() => navigate('/ai/customers')}>View Details</Button>
            </motion.div>
            <motion.div className="reports-center-analytics-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
              <div className="reports-center-analytics-icon" style={{ backgroundColor: 'var(--color-warning-soft)', color: 'var(--color-warning)' }}>
                <Icon name="inventory" size={24} />
              </div>
              <h4 className="reports-center-analytics-title">Inventory Analytics</h4>
              <p className="reports-center-analytics-text">Turnover rate: 9.2x. 5 items critically low. Reorder recommended.</p>
              <Button variant="ghost" onClick={() => navigate('/ai/inventory')}>View Details</Button>
            </motion.div>
            <motion.div className="reports-center-analytics-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}>
              <div className="reports-center-analytics-icon" style={{ backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
                <Icon name="ai" size={24} />
              </div>
              <h4 className="reports-center-analytics-title">AI Insights</h4>
              <p className="reports-center-analytics-text">Business health score: 87/100. 10 actionable insights available.</p>
              <Button variant="ghost" onClick={() => navigate('/ai/insights')}>View Details</Button>
            </motion.div>
          </div>
        </div>
      )}
    </div>
  );
}
