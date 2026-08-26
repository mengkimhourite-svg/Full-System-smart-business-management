import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LineChart, Line, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import Icon from '../../components/common/Icon.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import ActionButtons from '../../components/common/actions/ActionButtons.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getAIInsights } from '../../services/aiApi.js';
import { formatCurrency, formatDate } from '../../utils/format.js';

const PAGE_SIZE = 10;

const categoryColors = {
  Sales: '#6366f1',
  Customers: '#22c55e',
  Inventory: '#f59e0b',
  Finance: '#06b6d4',
  Marketing: '#a855f7',
  Operations: '#f97316',
};

const priorityConfig = {
  High: { variant: 'danger', className: 'priority-badge--high' },
  Medium: { variant: 'warning', className: 'priority-badge--medium' },
  Low: { variant: 'success', className: 'priority-badge--low' },
};

function formatInsightId(id) {
  return `INS${String(id).padStart(3, '0')}`;
}

function KPICard({ title, value, change, trend, target, period, icon, color, isCurrency }) {
  const percentage = target ? Math.round((value / target) * 100) : null;
  
  return (
    <motion.div
      className="ai-insights-kpi-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="ai-insights-kpi-header">
        <div className="ai-insights-kpi-icon" style={{ backgroundColor: `${color}20`, color }}>
          <Icon name={icon} size={20} />
        </div>
        <div className={`ai-insights-kpi-change ${trend === 'up' ? 'positive' : 'negative'}`}>
          <Icon name={trend === 'up' ? 'arrow-right' : 'refresh'} size={14} />
          <span>{change > 0 ? '+' : ''}{change}%</span>
        </div>
      </div>
      <div className="ai-insights-kpi-value">
        {isCurrency ? formatCurrency(value) : value.toLocaleString()}
      </div>
      <div className="ai-insights-kpi-title">{title}</div>
      <div className="ai-insights-kpi-period">{period}</div>
      {percentage !== null && (
        <div className="ai-insights-kpi-progress">
          <div className="ai-insights-kpi-progress-bar">
            <div 
              className="ai-insights-kpi-progress-fill" 
              style={{ width: `${Math.min(percentage, 100)}%`, backgroundColor: color }}
            />
          </div>
          <span className="ai-insights-kpi-progress-text">{percentage}% of target</span>
        </div>
      )}
    </motion.div>
  );
}

function PredictionCard({ title, value, confidence, growth, icon, color, isCurrency }) {
  return (
    <motion.div
      className="ai-insights-prediction-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="ai-insights-prediction-icon" style={{ backgroundColor: `${color}20`, color }}>
        <Icon name={icon} size={20} />
      </div>
      <div className="ai-insights-prediction-content">
        <span className="ai-insights-prediction-title">{title}</span>
        <span className="ai-insights-prediction-value">
          {isCurrency ? formatCurrency(value) : value}
        </span>
        <div className="ai-insights-prediction-meta">
          <span className="ai-insights-prediction-confidence">
            <Icon name="ai" size={12} /> {confidence}% confidence
          </span>
          {growth && (
            <span className={`ai-insights-prediction-growth ${growth > 0 ? 'positive' : 'negative'}`}>
              {growth > 0 ? '+' : ''}{growth}%
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="ai-insights-chart-tooltip">
      <p className="ai-insights-chart-tooltip-label">{label}</p>
      {payload.map((entry, idx) => (
        <p key={idx} className="ai-insights-chart-tooltip-item" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' && entry.value > 1000 
            ? formatCurrency(entry.value) 
            : entry.value}
        </p>
      ))}
    </div>
  );
};

export default function AIInsights() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [sortKey, setSortKey] = useState('date');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState('overview');

  const { data, loading } = useAsync(() => getAIInsights(), []);

  const kpis = data?.kpis || {};
  const revenueTrend = data?.revenueTrend || {};
  const salesForecast = data?.salesForecast || {};
  const customerGrowth = data?.customerGrowth || {};
  const productPerformance = data?.productPerformance || [];
  const inventoryHealth = data?.inventoryHealth || {};
  const insights = data?.insights || [];
  const predictions = data?.predictions || {};

  const filteredInsights = useMemo(() => {
    return insights.filter((i) => {
      const matchesSearch = !search || 
        i.insight.toLowerCase().includes(search.toLowerCase()) ||
        formatInsightId(i.id).toLowerCase().includes(search.toLowerCase());
      const matchesCategory = !category || i.category === category;
      const matchesPriority = !priority || i.priority === priority;
      return matchesSearch && matchesCategory && matchesPriority;
    }).sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'id' || sortKey === 'confidence') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else if (sortKey === 'date') {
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
  }, [insights, search, category, priority, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredInsights.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredInsights.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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
    { key: 'id', header: 'ID', sortable: true, render: (v) => <span className="insight-id-badge">{formatInsightId(v)}</span> },
    { key: 'insight', header: 'Insight', sortable: true, render: (v) => <span className="insight-text">{v}</span> },
    { key: 'category', header: 'Category', sortable: true, className: 'text-center', render: (v) => (
      <span className="insight-category-badge" style={{ backgroundColor: `${categoryColors[v]}20`, color: categoryColors[v] }}>{v}</span>
    )},
    { key: 'priority', header: 'Priority', sortable: true, className: 'text-center', render: (v) => (
      <Badge variant={priorityConfig[v]?.variant || 'default'} className={`priority-badge ${priorityConfig[v]?.className || ''}`}>{v}</Badge>
    )},
    { key: 'confidence', header: 'Confidence', sortable: true, className: 'text-center', render: (v) => (
      <div className="insight-confidence-cell">
        <div className="insight-confidence-bar">
          <div className="insight-confidence-fill" style={{ width: `${v}%`, backgroundColor: v >= 90 ? '#22c55e' : v >= 75 ? '#f59e0b' : '#6b7280' }} />
        </div>
        <span className="insight-confidence-value">{v}%</span>
      </div>
    )},
    { key: 'date', header: 'Date', sortable: true, render: (v) => <span className="insight-date">{formatDate(v)}</span> },
    { key: 'action', header: 'Actions', headerClassName: 'actions-col', className: 'actions-col', render: (_, row) => (
      <ActionButtons onView={() => console.log('View', row)} onEdit={() => console.log('Edit', row)} onDelete={() => {}} />
    )},
  ];

  const PIE_COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444'];

  return (
    <div className="ai-insights-page">
      <PageHeader
        title="AI Business Intelligence"
        subtitle="Power BI style AI-powered analytics and insights dashboard"
        actions={
          <div className="ai-insights-header-actions">
            <Button variant="ghost" leftIcon={<Icon name="refresh" size={16} />}>Refresh</Button>
            <Button variant="outline" leftIcon={<Icon name="download" size={16} />}>Export</Button>
            <Button variant="outline" leftIcon={<Icon name="sparkles" size={18} />} onClick={() => navigate('/ai')}>AI Hub</Button>
          </div>
        }
      />

      {/* Tabs */}
      <div className="ai-insights-tabs">
        <button className={`ai-insights-tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>Overview</button>
        <button className={`ai-insights-tab ${activeTab === 'predictions' ? 'active' : ''}`} onClick={() => setActiveTab('predictions')}>Predictions</button>
        <button className={`ai-insights-tab ${activeTab === 'insights' ? 'active' : ''}`} onClick={() => setActiveTab('insights')}>Insights Table</button>
      </div>

      {activeTab === 'overview' && (
        <>
          {/* KPI Cards */}
          <div className="ai-insights-kpis">
            <KPICard title="Total Revenue" value={kpis.totalRevenue?.value || 0} change={kpis.totalRevenue?.change || 0} trend={kpis.totalRevenue?.trend || 'up'} target={kpis.totalRevenue?.target} period={kpis.totalRevenue?.period} icon="sales" color="#6366f1" isCurrency />
            <KPICard title="Total Sales" value={kpis.totalSales?.value || 0} change={kpis.totalSales?.change || 0} trend={kpis.totalSales?.trend || 'up'} target={kpis.totalSales?.target} period={kpis.totalSales?.period} icon="reports" color="#22c55e" />
            <KPICard title="Net Profit" value={kpis.netProfit?.value || 0} change={kpis.netProfit?.change || 0} trend={kpis.netProfit?.trend || 'up'} target={kpis.netProfit?.target} period={kpis.netProfit?.period} icon="sales" color="#06b6d4" isCurrency />
            <KPICard title="Business Health" value={kpis.businessHealth?.value || 0} change={kpis.businessHealth?.change || 0} trend={kpis.businessHealth?.trend || 'up'} target={kpis.businessHealth?.target} period={kpis.businessHealth?.period} icon="ai" color="#a855f7" />
            <KPICard title="Customer Growth" value={kpis.customerGrowth?.value || 0} change={kpis.customerGrowth?.change || 0} trend={kpis.customerGrowth?.trend || 'up'} target={kpis.customerGrowth?.target} period={kpis.customerGrowth?.period} icon="customers" color="#f59e0b" />
            <KPICard title="Inventory Health" value={kpis.inventoryHealth?.value || 0} change={kpis.inventoryHealth?.change || 0} trend={kpis.inventoryHealth?.trend || 'up'} target={kpis.inventoryHealth?.target} period={kpis.inventoryHealth?.period} icon="inventory" color="#f97316" />
          </div>

          {/* Charts Grid */}
          <div className="ai-insights-charts-grid">
            {/* Revenue Trend */}
            <motion.div className="ai-insights-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
              <div className="ai-insights-chart-header">
                <h3 className="ai-insights-chart-title">Revenue Trend</h3>
                <span className="ai-insights-chart-insight">{revenueTrend.insight}</span>
              </div>
              <div className="ai-insights-chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={revenueTrend.labels?.map((l, i) => ({ name: l, actual: revenueTrend.actual?.[i], forecast: revenueTrend.forecast?.[i] })) || []}>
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
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
                    <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Area type="monotone" dataKey="actual" stroke="#6366f1" fillOpacity={1} fill="url(#colorActual)" name="Actual" />
                    <Area type="monotone" dataKey="forecast" stroke="#a855f7" fillOpacity={1} fill="url(#colorForecast)" name="Forecast" strokeDasharray="5 5" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Sales Forecast */}
            <motion.div className="ai-insights-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
              <div className="ai-insights-chart-header">
                <h3 className="ai-insights-chart-title">Sales Forecast</h3>
                <span className="ai-insights-chart-insight">{salesForecast.insight}</span>
              </div>
              <div className="ai-insights-chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={salesForecast.labels?.map((l, i) => ({ name: l, predicted: salesForecast.predicted?.[i], confidence: salesForecast.confidence?.[i] })) || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
                    <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="predicted" fill="#22c55e" name="Predicted Revenue" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Customer Growth */}
            <motion.div className="ai-insights-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
              <div className="ai-insights-chart-header">
                <h3 className="ai-insights-chart-title">Customer Growth</h3>
                <span className="ai-insights-chart-insight">{customerGrowth.insight}</span>
              </div>
              <div className="ai-insights-chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={customerGrowth.labels?.map((l, i) => ({ name: l, newCustomers: customerGrowth.newCustomers?.[i], churned: customerGrowth.churned?.[i] })) || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
                    <YAxis stroke="#6b7280" fontSize={12} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Line type="monotone" dataKey="newCustomers" stroke="#22c55e" strokeWidth={2} dot={{ r: 4 }} name="New Customers" />
                    <Line type="monotone" dataKey="churned" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} name="Churned" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Product Performance */}
            <motion.div className="ai-insights-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}>
              <div className="ai-insights-chart-header">
                <h3 className="ai-insights-chart-title">Product Performance</h3>
                <span className="ai-insights-chart-insight">Top 5 products by revenue</span>
              </div>
              <div className="ai-insights-chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={productPerformance} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis type="number" stroke="#6b7280" fontSize={12} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                    <YAxis type="category" dataKey="name" stroke="#6b7280" fontSize={11} width={120} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="revenue" fill="#6366f1" name="Revenue" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Inventory Health Pie */}
            <motion.div className="ai-insights-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.5 }}>
              <div className="ai-insights-chart-header">
                <h3 className="ai-insights-chart-title">Inventory Health</h3>
                <span className="ai-insights-chart-insight">{inventoryHealth.insight}</span>
              </div>
              <div className="ai-insights-chart-container ai-insights-chart-container--pie">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'In Stock', value: inventoryHealth.inStock || 0 },
                        { name: 'Low Stock', value: inventoryHealth.lowStock || 0 },
                        { name: 'Out of Stock', value: inventoryHealth.outOfStock || 0 },
                      ]}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {[0, 1, 2].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
                <div className="ai-insights-inventory-stats">
                  <div className="ai-insights-inventory-stat">
                    <span className="ai-insights-inventory-stat-value">{inventoryHealth.turnoverRate || 0}x</span>
                    <span className="ai-insights-inventory-stat-label">Turnover Rate</span>
                  </div>
                  <div className="ai-insights-inventory-stat">
                    <span className="ai-insights-inventory-stat-value">{inventoryHealth.daysOfSupply || 0}</span>
                    <span className="ai-insights-inventory-stat-label">Days of Supply</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Category Distribution */}
            <motion.div className="ai-insights-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.6 }}>
              <div className="ai-insights-chart-header">
                <h3 className="ai-insights-chart-title">Insights by Category</h3>
                <span className="ai-insights-chart-insight">{insights.length} total insights</span>
              </div>
              <div className="ai-insights-chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={Object.entries(categoryColors).map(([name]) => ({
                        name,
                        value: insights.filter((i) => i.category === name).length,
                      })).filter((d) => d.value > 0)}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {Object.values(categoryColors).map((color, index) => (
                        <Cell key={`cell-${index}`} fill={color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </div>
        </>
      )}

      {activeTab === 'predictions' && (
        <>
          <div className="ai-insights-predictions-grid">
            <PredictionCard title="Sales Forecast (Next Month)" value={predictions.sales?.nextMonth || 0} confidence={predictions.sales?.confidence || 0} growth={predictions.sales?.growth || 0} icon="sales" color="#6366f1" isCurrency />
            <PredictionCard title="Revenue Forecast (Next Month)" value={predictions.revenue?.nextMonth || 0} confidence={predictions.revenue?.confidence || 0} growth={predictions.revenue?.growth || 0} icon="reports" color="#22c55e" isCurrency />
            <PredictionCard title="Items to Reorder" value={predictions.inventory?.reorderItems || 0} confidence={95} icon="inventory" color="#f59e0b" />
            <PredictionCard title="Projected New Customers" value={predictions.customers?.projectedGrowth || 0} confidence={predictions.customers?.retentionRate || 0} growth={5.7} icon="customers" color="#a855f7" />
          </div>

          <motion.div className="ai-insights-prediction-details" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
            <h3 className="ai-insights-section-title">AI Analysis Summary</h3>
            <div className="ai-insights-analysis-grid">
              <div className="ai-insights-analysis-card">
                <div className="ai-insights-analysis-icon" style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)', color: '#6366f1' }}>
                  <Icon name="sales" size={20} />
                </div>
                <div className="ai-insights-analysis-content">
                  <span className="ai-insights-analysis-title">Revenue Analysis</span>
                  <span className="ai-insights-analysis-text">Revenue shows 12.5% growth. Q3 projected to exceed targets by 8%. December peak expected at $215,000.</span>
                </div>
              </div>
              <div className="ai-insights-analysis-card">
                <div className="ai-insights-analysis-icon" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
                  <Icon name="customers" size={20} />
                </div>
                <div className="ai-insights-analysis-content">
                  <span className="ai-insights-analysis-title">Customer Analysis</span>
                  <span className="ai-insights-analysis-text">Retention at 87%. Top 10 customers generate 42% of revenue. VIP program recommended.</span>
                </div>
              </div>
              <div className="ai-insights-analysis-card">
                <div className="ai-insights-analysis-icon" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
                  <Icon name="inventory" size={20} />
                </div>
                <div className="ai-insights-analysis-content">
                  <span className="ai-insights-analysis-title">Inventory Analysis</span>
                  <span className="ai-insights-analysis-text">Turnover at 9.2x. 5 items critically low. Immediate reorder recommended for Sugar, Tea, and Salt.</span>
                </div>
              </div>
              <div className="ai-insights-analysis-card">
                <div className="ai-insights-analysis-icon" style={{ backgroundColor: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4' }}>
                  <Icon name="reports" size={20} />
                </div>
                <div className="ai-insights-analysis-content">
                  <span className="ai-insights-analysis-title">Profitability Analysis</span>
                  <span className="ai-insights-analysis-text">Net profit margin at 27.3%. Operating costs reduced 4.6%. Efficiency gains driving profitability.</span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}

      {activeTab === 'insights' && (
        <>
          {/* Filters */}
          <motion.div className="ai-insights-filters" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
            <div className="ai-insights-search">
              <Icon name="search" size={16} className="ai-insights-search-icon" />
              <input
                type="text"
                placeholder="Search insights..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="ai-insights-search-input"
              />
              {search && (
                <button className="ai-insights-search-clear" onClick={() => setSearch('')}>
                  <Icon name="close" size={14} />
                </button>
              )}
            </div>
            <div className="ai-insights-filters-right">
              <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="ai-insights-select">
                <option value="">All Categories</option>
                {Object.keys(categoryColors).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }} className="ai-insights-select">
                <option value="">All Priorities</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <Button variant="ghost" onClick={() => { setSearch(''); setCategory(''); setPriority(''); setPage(1); }} className="ai-insights-reset-btn">
                <Icon name="refresh" size={14} /> Reset
              </Button>
            </div>
          </motion.div>

          {/* Table */}
          <motion.div className="ai-insights-table-wrapper" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
            <div className="ai-insights-table">
              <div className="ai-insights-table-header">
                <div className="ai-insights-table-row">
                  {columns.map((col) => (
                    <div
                      key={col.key}
                      className={`ai-insights-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
                      onClick={() => col.sortable && handleSort(col.key)}
                    >
                      {col.header}
                      {col.sortable && <span className="sort-indicator">{getSortIndicator(col.key) || ' ↕'}</span>}
                    </div>
                  ))}
                </div>
              </div>
              <div className="ai-insights-table-body">
                {loading ? (
                  <div className="ai-insights-table-loading">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="ai-insights-table-row skeleton-row">
                        {columns.map((col) => (
                          <div key={col.key} className={`ai-insights-table-cell ${col.className || ''}`}><div className="skeleton-block" /></div>
                        ))}
                      </div>
                    ))}
                  </div>
                ) : pageRows.length === 0 ? (
                  <div className="ai-insights-empty">
                    <Icon name="ai" size={48} className="ai-insights-empty-icon" />
                    <h3>No insights found</h3>
                    <p>Try adjusting your search criteria</p>
                  </div>
                ) : (
                  pageRows.map((row, idx) => (
                    <motion.div
                      key={row.id || idx}
                      className="ai-insights-table-row"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.03 }}
                    >
                      {columns.map((col) => (
                        <div key={col.key} className={`ai-insights-table-cell ${col.className || ''}`}>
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
          <div className="ai-insights-pagination">
            <div className="ai-insights-pagination-info">
              Showing {filteredInsights.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
              {Math.min(safePage * PAGE_SIZE, filteredInsights.length)} of {filteredInsights.length} insights
            </div>
            <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </>
      )}
    </div>
  );
}
