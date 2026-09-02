import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ComposedChart,
} from 'recharts';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import Icon from '../../components/common/Icon.jsx';
import Loading from '../../components/common/Loading.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useChartTheme } from '../../hooks/useChartTheme.js';
import { getInventoryForecastFull } from '../../services/aiApi.js';
import { formatCurrency, formatDate } from '../../utils/format.js';

const PAGE_SIZE = 10;

const TABS = [
  { key: 'overview', label: 'Overview', icon: 'reports' },
  { key: 'forecast', label: 'Inventory Forecast', icon: 'ai' },
  { key: 'demand', label: 'Demand Analysis', icon: 'sales' },
  { key: 'safety', label: 'Safety Stock', icon: 'inventory' },
  { key: 'table', label: 'Forecast Table', icon: 'inventory' },
];

const riskConfig = {
  critical: { variant: 'danger', label: 'Critical', color: 'var(--color-danger)' },
  high: { variant: 'warning', label: 'High', color: 'var(--color-warning)' },
  medium: { variant: 'info', label: 'Medium', color: 'var(--color-info)' },
  low: { variant: 'success', label: 'Low', color: 'var(--color-success)' },
};

const statusConfig = {
  out_of_stock: { variant: 'danger', label: 'Out of Stock' },
  critical: { variant: 'danger', label: 'Critical' },
  reorder: { variant: 'warning', label: 'Reorder' },
  healthy: { variant: 'success', label: 'Healthy' },
};

function formatItemId(idx) {
  return `INV${String(idx + 1).padStart(3, '0')}`;
}

function KPICard({ title, value, change, trend, icon, color, isCurrency, subtitle }) {
  return (
    <motion.div
      className="if-kpi-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="if-kpi-header">
        <div className="if-kpi-icon" style={{ backgroundColor: `${color}20`, color }}>
          <Icon name={icon} size={20} />
        </div>
        {change !== undefined && (
          <div className={`if-kpi-change ${trend === 'up' ? 'positive' : 'negative'}`}>
            <Icon name={trend === 'up' ? 'arrow-right' : 'refresh'} size={14} />
            <span>{change > 0 ? '+' : ''}{change}%</span>
          </div>
        )}
      </div>
      <div className="if-kpi-value">
        {isCurrency ? formatCurrency(value) : value?.toLocaleString?.() ?? value}
      </div>
      <div className="if-kpi-title">{title}</div>
      {subtitle && <div className="if-kpi-subtitle">{subtitle}</div>}
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="if-chart-tooltip">
      <p className="if-chart-tooltip-label">{label}</p>
      {payload.map((entry, idx) => (
        <p key={idx} className="if-chart-tooltip-item" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' && Math.abs(entry.value) >= 1000
            ? formatCurrency(entry.value)
            : entry.value?.toFixed?.(2) ?? entry.value}
        </p>
      ))}
    </div>
  );
};

function ConfidenceBar({ value }) {
  const color = value >= 85 ? 'var(--color-success)' : value >= 70 ? 'var(--color-warning)' : value >= 50 ? 'var(--color-info)' : 'var(--color-danger)';
  return (
    <div className="if-confidence-cell">
      <div className="if-confidence-bar">
        <div className="if-confidence-fill" style={{ width: `${value}%`, backgroundColor: color }} />
      </div>
      <span className="if-confidence-value" style={{ color }}>{value}%</span>
    </div>
  );
}

function DaysBar({ days, maxDays = 90 }) {
  const pct = Math.min((days / maxDays) * 100, 100);
  const color = days <= 7 ? 'var(--color-danger)' : days <= 14 ? 'var(--color-warning)' : days <= 30 ? 'var(--color-info)' : 'var(--color-success)';
  return (
    <div className="if-days-cell">
      <div className="if-days-bar">
        <div className="if-days-fill" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="if-days-value" style={{ color }}>{days}d</span>
    </div>
  );
}

function AIInsightCard({ icon, title, text, color }) {
  return (
    <motion.div
      className="if-ai-insight-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="if-ai-insight-icon" style={{ backgroundColor: `${color}20`, color }}>
        <Icon name={icon} size={20} />
      </div>
      <div className="if-ai-insight-content">
        <span className="if-ai-insight-title">{title}</span>
        <span className="if-ai-insight-text">{text}</span>
      </div>
    </motion.div>
  );
}

export default function InventoryForecast() {
  const theme = useChartTheme();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [horizon, setHorizon] = useState(30);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [sortKey, setSortKey] = useState('riskLevel');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  const { data, loading } = useAsync(() => getInventoryForecastFull({ horizon }), [horizon]);

  const kpis = data?.kpis || {};
  const items = data?.items || [];
  const trends = data?.trends || {};
  const consumption = data?.consumption || [];
  const reorderForecast = data?.reorderForecast || [];
  const riskDistribution = data?.riskDistribution || [];
  const categoryDistribution = data?.categoryDistribution || [];
  const safetyStock = data?.safetyStock || [];

  // Filtered items for table
  const filteredItems = useMemo(() => {
    return items.filter((i) => {
      const matchesSearch = !search ||
        i.product.toLowerCase().includes(search.toLowerCase()) ||
        i.sku.toLowerCase().includes(search.toLowerCase()) ||
        i.category.toLowerCase().includes(search.toLowerCase());
      const matchesRisk = !riskFilter || i.riskLevel === riskFilter;
      return matchesSearch && matchesRisk;
    }).sort((a, b) => {
      const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      if (sortKey === 'riskLevel') {
        const ra = riskOrder[a.riskLevel] ?? 4;
        const rb = riskOrder[b.riskLevel] ?? 4;
        return sortDir === 'asc' ? ra - rb : rb - ra;
      }
      if (['currentStock', 'predictedDemand', 'daysRemaining', 'recommendedReorder', 'confidence'].includes(sortKey)) {
        const aVal = Number(a[sortKey]);
        const bVal = Number(b[sortKey]);
        return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
      }
      const aVal = String(a[sortKey] || '').toLowerCase();
      const bVal = String(b[sortKey] || '').toLowerCase();
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [items, search, riskFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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

  // Inventory levels trend chart data
  const trendChart = useMemo(() => {
    return (trends.labels || []).map((label, i) => ({
      name: label,
      stockIn: trends.stockIn?.[i] || 0,
      stockOut: trends.stockOut?.[i] || 0,
      net: (trends.stockIn?.[i] || 0) - (trends.stockOut?.[i] || 0),
    }));
  }, [trends]);

  // Consumption chart data
  const consumptionChart = useMemo(() => {
    return consumption.map((c) => ({
      name: c.product?.length > 12 ? c.product.substring(0, 12) + '...' : c.product,
      consumed: c.consumed,
      purchased: c.purchased,
    }));
  }, [consumption]);

  // Risk trend chart (items at each risk level)
  const riskTrendChart = useMemo(() => {
    const atRisk = items.filter((i) => i.riskLevel !== 'low');
    const byCategory = {};
    atRisk.forEach((i) => {
      if (!byCategory[i.category]) byCategory[i.category] = { critical: 0, high: 0, medium: 0 };
      byCategory[i.category][i.riskLevel]++;
    });
    return Object.entries(byCategory).map(([cat, vals]) => ({
      category: cat,
      ...vals,
    }));
  }, [items]);

  // Forecast table columns
  const tableColumns = [
    { key: 'id', header: 'ID', sortable: false, render: (_, row) => <span className="if-table-id">{row._id}</span> },
    { key: 'product', header: 'Product', sortable: true, render: (v, row) => (
      <div className="if-table-product">
        <span className="if-table-product-name">{v}</span>
        <span className="if-table-product-sku">{row.sku}</span>
      </div>
    )},
    { key: 'currentStock', header: 'Current Stock', sortable: true, className: 'text-right', render: (v, row) => (
      <span className={`if-table-stock ${v <= row.reorderLevel ? 'low' : ''}`}>{v.toLocaleString()}</span>
    )},
    { key: 'predictedDemand', header: 'Predicted Demand', sortable: true, className: 'text-right', render: (v) => (
      <span className="if-table-demand">{v.toLocaleString()}</span>
    )},
    { key: 'daysRemaining', header: 'Days Remaining', sortable: true, className: 'text-center', render: (v) => (
      <DaysBar days={v} />
    )},
    { key: 'recommendedReorder', header: 'Reorder Qty', sortable: true, className: 'text-right', render: (v) => (
      <span className={`if-table-reorder ${v > 0 ? 'needed' : ''}`}>{v > 0 ? v.toLocaleString() : '---'}</span>
    )},
    { key: 'riskLevel', header: 'Risk Level', sortable: true, className: 'text-center', render: (v) => {
      const config = riskConfig[v] || riskConfig.low;
      return <Badge variant={config.variant}>{config.label}</Badge>;
    }},
    { key: 'status', header: 'Status', sortable: true, className: 'text-center', render: (v) => {
      const config = statusConfig[v] || statusConfig.healthy;
      return <Badge variant={config.variant}>{config.label}</Badge>;
    }},
  ];

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html><head><title>Inventory Forecast Report</title>
      <style>body{font-family:system-ui;padding:20px;}table{width:100%;border-collapse:collapse;margin-top:20px;}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left;}th{background:#f5f5f5;font-weight:600;}.kpi{display:inline-block;margin:10px;padding:15px;border:1px solid #ddd;border-radius:8px;min-width:150px;}.kpi-value{font-size:24px;font-weight:700;}.kpi-label{font-size:12px;color:#666;}</style>
      </head><body>
      <h1>AI Inventory Forecast Report</h1>
      <p>Generated: ${new Date().toLocaleDateString()} | Horizon: ${horizon} days</p>
      <div>
        <div class="kpi"><div class="kpi-value">${kpis.totalInventory?.toLocaleString() || 0}</div><div class="kpi-label">Total Inventory</div></div>
        <div class="kpi"><div class="kpi-value">${formatCurrency(kpis.totalValue || 0)}</div><div class="kpi-label">Total Value</div></div>
        <div class="kpi"><div class="kpi-value">${kpis.lowStockItems || 0}</div><div class="kpi-label">Low Stock Items</div></div>
        <div class="kpi"><div class="kpi-value">${kpis.predictedStockOuts || 0}</div><div class="kpi-label">Predicted Stock Outs</div></div>
        <div class="kpi"><div class="kpi-value">${kpis.reorderRecommendations || 0}</div><div class="kpi-label">Reorder Recommendations</div></div>
        <div class="kpi"><div class="kpi-value">${kpis.forecastAccuracy || 0}%</div><div class="kpi-label">Forecast Accuracy</div></div>
      </div>
      <h2>Forecast Details</h2>
      <table>
        <tr><th>Product</th><th>SKU</th><th>Current Stock</th><th>Predicted Demand</th><th>Days Remaining</th><th>Reorder Qty</th><th>Risk</th><th>Status</th></tr>
        ${items.map(r => `<tr><td>${r.product}</td><td>${r.sku}</td><td>${r.currentStock}</td><td>${r.predictedDemand}</td><td>${r.daysRemaining}</td><td>${r.recommendedReorder}</td><td>${r.riskLevel}</td><td>${r.status}</td></tr>`).join('')}
      </table>
      </body></html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const handleExportExcel = () => {
    const headers = ['Product', 'SKU', 'Category', 'Current Stock', 'Available', 'Reorder Level', 'Predicted Demand', 'Days Remaining', 'Reorder Qty', 'Risk Level', 'Status', 'Confidence', 'Avg Daily Outflow', 'Trend %'];
    const rows = items.map(r => [r.product, r.sku, r.category, r.currentStock, r.availableStock, r.reorderLevel, r.predictedDemand, r.daysRemaining, r.recommendedReorder, r.riskLevel, r.status, r.confidence, r.avgDailyOutflow, r.trend]);
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory-forecast-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="if-page">
      <PageHeader
        title={t('ai.invForecast.title')}
        subtitle={t('ai.invForecast.subtitle')}
        actions={
          <div className="if-header-actions">
            <select
              value={horizon}
              onChange={(e) => { setHorizon(Number(e.target.value)); setPage(1); setSearch(''); setRiskFilter(''); }}
              className="if-horizon-select"
            >
              <option value={14}>14 Days</option>
              <option value={30}>30 Days</option>
              <option value={60}>60 Days</option>
              <option value={90}>90 Days</option>
            </select>
            <Button variant="ghost" leftIcon={<Icon name="download" size={16} />} onClick={handleExportPDF}>PDF</Button>
            <Button variant="ghost" leftIcon={<Icon name="download" size={16} />} onClick={handleExportExcel}>Excel</Button>
            <Button variant="outline" leftIcon={<Icon name="sparkles" size={18} />} onClick={() => navigate('/ai')}>AI Hub</Button>
          </div>
        }
      />

      {/* Tabs */}
      <div className="if-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            className={`if-tab ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            <Icon name={tab.icon} size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="if-loading">
          <Loading variant="block" />
          <p className="if-loading-text">{t('ai.loading')}</p>
        </div>
      ) : (
        <>
          {/* ===== OVERVIEW TAB ===== */}
          {activeTab === 'overview' && (
            <>
              <div className="if-kpis">
                <KPICard
                  title={t('ai.invForecast.totalInventory')}
                  value={kpis.totalInventory || 0}
                  icon="inventory"
                  color="#6366f1"
                  subtitle={`${kpis.totalProducts || 0} products tracked`}
                />
                <KPICard
                  title={t('ai.invForecast.inventoryValue')}
                  value={kpis.totalValue || 0}
                  icon="reports"
                  color="#22c55e"
                  isCurrency
                  subtitle={t('ai.invForecast.atCostPrice')}
                />
                <KPICard
                  title={t('ai.invForecast.lowStockItems')}
                  value={kpis.lowStockItems || 0}
                  icon="refresh"
                  color={kpis.lowStockItems > 0 ? theme.status.warning : theme.status.success}
                  subtitle={t('ai.invForecast.needAttention')}
                />
                <KPICard
                  title={t('ai.invForecast.predictedStockOuts')}
                  value={kpis.predictedStockOuts || 0}
                  icon="sales"
                  color={kpis.predictedStockOuts > 0 ? theme.status.danger : theme.status.success}
                  subtitle={`${horizon}-day horizon`}
                />
                <KPICard
                  title={t('ai.invForecast.reorderRecommendations')}
                  value={kpis.reorderRecommendations || 0}
                  icon="ai"
                  color="#a855f7"
                  subtitle={t('ai.invForecast.actionItems')}
                />
                <KPICard
                  title={t('ai.invForecast.forecastAccuracy')}
                  value={`${kpis.forecastAccuracy || 0}%`}
                  icon="ai"
                  color="#06b6d4"
                  subtitle={t('ai.invForecast.confidenceLevel')}
                />
              </div>

              {/* Charts Grid */}
              <div className="if-charts-grid">
                {/* Inventory Levels Trend */}
                <motion.div className="if-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
                  <div className="if-chart-header">
                    <h3 className="if-chart-title">{t('ai.invForecast.invTabForecast')}</h3>
                    <span className="if-chart-subtitle">Stock in vs stock out over 6 months</span>
                  </div>
                  <div className="if-chart-container">
                    <ResponsiveContainer width="100%" height={300}>
                      <ComposedChart data={trendChart}>
                        <defs>
                          <linearGradient id="ifColorIn" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="ifColorOut" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                        <XAxis dataKey="name" stroke={theme.tick} fontSize={11} />
                        <YAxis stroke={theme.tick} fontSize={11} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        <Area type="monotone" dataKey="stockIn" stroke="#22c55e" fillOpacity={1} fill="url(#ifColorIn)" name="Stock In" strokeWidth={2} />
                        <Area type="monotone" dataKey="stockOut" stroke="#ef4444" fillOpacity={1} fill="url(#ifColorOut)" name="Stock Out" strokeWidth={2} />
                        <Line type="monotone" dataKey="net" stroke="#6366f1" strokeWidth={2} strokeDasharray="5 5" name="Net Change" dot={{ r: 3 }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>

                {/* Risk Distribution */}
                <motion.div className="if-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
                  <div className="if-chart-header">
                    <h3 className="if-chart-title">Risk Distribution</h3>
                    <span className="if-chart-subtitle">Products by risk level</span>
                  </div>
                  <div className="if-chart-container if-chart-container--pie">
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={riskDistribution.filter((d) => d.value > 0)}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {riskDistribution.filter((d) => d.value > 0).map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend
                          verticalAlign="bottom"
                          height={36}
                          formatter={(value) => <span style={{ color: 'var(--color-text-secondary)' }}>{value}</span>}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>

                {/* Product Consumption Trend */}
                <motion.div className="if-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
                  <div className="if-chart-header">
                    <h3 className="if-chart-title">Product Consumption Trend</h3>
                    <span className="if-chart-subtitle">Top 10 products: consumed vs purchased (30 days)</span>
                  </div>
                  <div className="if-chart-container">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={consumptionChart} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                        <XAxis type="number" stroke={theme.tick} fontSize={11} />
                        <YAxis type="category" dataKey="name" stroke={theme.tick} fontSize={11} width={100} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        <Bar dataKey="consumed" fill="#ef4444" name="Consumed" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="purchased" fill="#22c55e" name="Purchased" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>

                {/* Category Distribution */}
                <motion.div className="if-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}>
                  <div className="if-chart-header">
                    <h3 className="if-chart-title">Category Distribution</h3>
                    <span className="if-chart-subtitle">Inventory by product category</span>
                  </div>
                  <div className="if-chart-container">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={categoryDistribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                        <XAxis dataKey="category" stroke={theme.tick} fontSize={11} angle={-45} textAnchor="end" height={80} />
                        <YAxis stroke={theme.tick} fontSize={11} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        <Bar dataKey="totalStock" fill="#6366f1" name="Total Stock" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="atRisk" fill="#f59e0b" name="At Risk" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>
              </div>

              {/* AI Insight Banner */}
              {data?.insight && (
                <motion.div className="if-ai-insight-banner" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.5 }}>
                  <Icon name="sparkles" size={20} />
                  <span>{data.insight}</span>
                </motion.div>
              )}

              {/* AI Feature Cards */}
              <div className="if-ai-features">
                <AIInsightCard
                  icon="inventory"
                  title={t('ai.invForecast.invTabForecast')}
                  text={`${kpis.totalProducts || 0} products analyzed over ${horizon}-day horizon with ${kpis.forecastAccuracy || 0}% accuracy`}
                  color="#6366f1"
                />
                <AIInsightCard
                  icon="sales"
                  title={t('ai.invForecast.invTabDemand')}
                  text={`${kpis.predictedStockOuts || 0} products predicted to stock out, ${kpis.lowStockItems || 0} below reorder level`}
                  color="#ef4444"
                />
                <AIInsightCard
                  icon="refresh"
                  title={t('ai.invForecast.invTabStockOut')}
                  text={`Critical: ${riskDistribution.find(r => r.name === 'Critical')?.value || 0} items, High risk: ${riskDistribution.find(r => r.name === 'High')?.value || 0} items`}
                  color="#f59e0b"
                />
                <AIInsightCard
                  icon="ai"
                  title={t('ai.invForecast.invTabReorder')}
                  text={`${kpis.reorderRecommendations || 0} products recommended for reorder to maintain safety stock levels`}
                  color="#22c55e"
                />
                <AIInsightCard
                  icon="reports"
                  title={t('ai.invForecast.invTabSafety')}
                  text={`${safetyStock.filter((s) => s.isBelowSafety).length} products below 7-day safety stock threshold`}
                  color="#a855f7"
                />
                <AIInsightCard
                  icon="arrow-right"
                  title={t('ai.invForecast.invTabSeasonal')}
                  text={`Consumption trend shows ${consumption[0]?.product || 'N/A'} as highest demand product`}
                  color="#06b6d4"
                />
              </div>
            </>
          )}

          {/* ===== INVENTORY FORECAST TAB ===== */}
          {activeTab === 'forecast' && (
            <>
              <div className="if-kpis">
                <KPICard title={t('ai.invForecast.invKpiTotalStock')} value={kpis.totalInventory || 0} icon="inventory" color="#6366f1" subtitle={t('ai.invForecast.invKpiCurrentLevels')} />
                <KPICard title={t('ai.invForecast.invKpiStockOuts')} value={kpis.predictedStockOuts || 0} icon="sales" color="#ef4444" subtitle={t('ai.invForecast.invKpiPredicted')} />
                <KPICard title={t('ai.invForecast.invKpiBelowReorder')} value={kpis.lowStockItems || 0} icon="refresh" color="#f59e0b" subtitle={t('ai.invForecast.invKpiNeedReorder')} />
                <KPICard title={t('ai.invForecast.invKpiHealthy')} value={(kpis.totalProducts || 0) - (kpis.lowStockItems || 0)} icon="ai" color="#22c55e" subtitle={t('ai.invForecast.invKpiAboveReorder')} />
              </div>

              {/* Risk Trend by Category */}
              {riskTrendChart.length > 0 && (
                <motion.div className="if-chart-card if-chart-card--full" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                  <div className="if-chart-header">
                    <h3 className="if-chart-title">Risk by Category</h3>
                    <span className="if-chart-subtitle">At-risk items broken down by product category</span>
                  </div>
                  <div className="if-chart-container">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={riskTrendChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                        <XAxis dataKey="category" stroke={theme.tick} fontSize={11} />
                        <YAxis stroke={theme.tick} fontSize={11} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        <Bar dataKey="critical" stackId="a" fill="#ef4444" name="Critical" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="high" stackId="a" fill="#f59e0b" name="High" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="medium" stackId="a" fill="#06b6d4" name="Medium" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>
              )}

              {/* Reorder Forecast */}
              {reorderForecast.length > 0 && (
                <motion.div className="if-reorder-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
                  <h3 className="if-section-title">Reorder Forecast</h3>
                  <div className="if-reorder-grid">
                    {reorderForecast.map((item, idx) => (
                      <motion.div
                        key={idx}
                        className="if-reorder-card"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: idx * 0.05 }}
                      >
                        <div className="if-reorder-card-header">
                          <span className="if-reorder-product">{item.product}</span>
                          <span className="if-reorder-sku">{item.sku}</span>
                        </div>
                        <div className="if-reorder-card-body">
                          <div className="if-reorder-stat">
                            <span className="if-reorder-stat-label">Current</span>
                            <span className="if-reorder-stat-value">{item.currentStock}</span>
                          </div>
                          <div className="if-reorder-stat">
                            <span className="if-reorder-stat-label">Reorder At</span>
                            <span className="if-reorder-stat-value">{item.reorderLevel}</span>
                          </div>
                          <div className="if-reorder-stat">
                            <span className="if-reorder-stat-label">Order Qty</span>
                            <span className="if-reorder-stat-value if-reorder-stat-value--highlight">{item.recommendedQty}</span>
                          </div>
                          <div className="if-reorder-stat">
                            <span className="if-reorder-stat-label">Days Left</span>
                            <span className="if-reorder-stat-value" style={{ color: item.daysRemaining <= 7 ? 'var(--color-danger)' : 'var(--color-warning)' }}>{item.daysRemaining}d</span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </>
          )}

          {/* ===== DEMAND ANALYSIS TAB ===== */}
          {activeTab === 'demand' && (
            <>
              <motion.div className="if-chart-card if-chart-card--full" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                <div className="if-chart-header">
                  <h3 className="if-chart-title">Product Consumption Analysis</h3>
                  <span className="if-chart-subtitle">Items consumed vs purchased in the last 30 days</span>
                </div>
                <div className="if-chart-container">
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={consumptionChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                      <XAxis dataKey="name" stroke={theme.tick} fontSize={10} angle={-45} textAnchor="end" height={80} />
                      <YAxis stroke={theme.tick} fontSize={11} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Bar dataKey="consumed" fill="#ef4444" name="Consumed" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="purchased" fill="#22c55e" name="Purchased" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Demand Table */}
              <motion.div className="if-demand-table-wrapper" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
                <h3 className="if-section-title">Demand Details</h3>
                <div className="if-demand-table">
                  <div className="if-demand-table-header">
                    <div className="if-demand-table-row">
                      <div className="if-demand-table-header-cell">#</div>
                      <div className="if-demand-table-header-cell">Product</div>
                      <div className="if-demand-table-header-cell text-right">Consumed (30d)</div>
                      <div className="if-demand-table-header-cell text-right">Purchased (30d)</div>
                      <div className="if-demand-table-header-cell text-right">Net Flow</div>
                    </div>
                  </div>
                  <div className="if-demand-table-body">
                    {consumption.map((item, idx) => (
                      <motion.div
                        key={idx}
                        className="if-demand-table-row"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: idx * 0.03 }}
                      >
                        <div className="if-demand-table-cell">{idx + 1}</div>
                        <div className="if-demand-table-cell if-demand-product-name">{item.product}</div>
                        <div className="if-demand-table-cell text-right if-demand-consumed">{item.consumed}</div>
                        <div className="if-demand-table-cell text-right if-demand-purchased">{item.purchased}</div>
                        <div className="if-demand-table-cell text-right">
                          <span style={{ color: item.purchased >= item.consumed ? 'var(--color-success)' : 'var(--color-danger)', fontWeight: 600 }}>
                            {item.purchased - item.consumed >= 0 ? '+' : ''}{item.purchased - item.consumed}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </>
          )}

          {/* ===== SAFETY STOCK TAB ===== */}
          {activeTab === 'safety' && (
            <>
              <motion.div className="if-chart-card if-chart-card--full" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                <div className="if-chart-header">
                  <h3 className="if-chart-title">Safety Stock Analysis</h3>
                  <span className="if-chart-subtitle">Products compared against 7-day, 14-day, and 30-day safety stock levels</span>
                </div>
                <div className="if-chart-container">
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={safetyStock}>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                      <XAxis dataKey="product" stroke={theme.tick} fontSize={10} angle={-45} textAnchor="end" height={80} />
                      <YAxis stroke={theme.tick} fontSize={11} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Bar dataKey="currentStock" fill="#6366f1" name="Current Stock" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="safety7Days" fill="#ef4444" name="7-Day Safety" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="safety14Days" fill="#f59e0b" name="14-Day Safety" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="safety30Days" fill="#06b6d4" name="30-Day Safety" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Safety Stock Table */}
              <motion.div className="if-safety-table-wrapper" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
                <h3 className="if-section-title">Safety Stock Details</h3>
                <div className="if-safety-table">
                  <div className="if-safety-table-header">
                    <div className="if-safety-table-row">
                      <div className="if-safety-table-header-cell">Product</div>
                      <div className="if-safety-table-header-cell">SKU</div>
                      <div className="if-safety-table-header-cell text-right">Current</div>
                      <div className="if-safety-table-header-cell text-right">Avg/Day</div>
                      <div className="if-safety-table-header-cell text-right">7-Day</div>
                      <div className="if-safety-table-header-cell text-right">14-Day</div>
                      <div className="if-safety-table-header-cell text-right">30-Day</div>
                      <div className="if-safety-table-header-cell text-center">Below 7-Day</div>
                    </div>
                  </div>
                  <div className="if-safety-table-body">
                    {safetyStock.map((item, idx) => (
                      <motion.div
                        key={idx}
                        className={`if-safety-table-row ${item.isBelowSafety ? 'if-safety-table-row--danger' : ''}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: idx * 0.03 }}
                      >
                        <div className="if-safety-table-cell if-safety-product-name">{item.product}</div>
                        <div className="if-safety-table-cell if-safety-sku">{item.sku}</div>
                        <div className="if-safety-table-cell text-right">{item.currentStock}</div>
                        <div className="if-safety-table-cell text-right">{item.avgDailyOutflow}</div>
                        <div className="if-safety-table-cell text-right" style={{ color: 'var(--color-danger)', fontWeight: 600 }}>{item.safety7Days}</div>
                        <div className="if-safety-table-cell text-right" style={{ color: 'var(--color-warning)', fontWeight: 600 }}>{item.safety14Days}</div>
                        <div className="if-safety-table-cell text-right" style={{ color: 'var(--color-info)', fontWeight: 600 }}>{item.safety30Days}</div>
                        <div className="if-safety-table-cell text-center">
                          {item.isBelowSafety ? (
                            <Badge variant="danger">Yes</Badge>
                          ) : (
                            <Badge variant="success">No</Badge>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </>
          )}

          {/* ===== FORECAST TABLE TAB ===== */}
          {activeTab === 'table' && (
            <>
              {/* Filters */}
              <motion.div className="if-filters" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                <div className="if-search">
                  <Icon name="search" size={16} className="if-search-icon" />
                  <input
                    type="text"
                    placeholder={t('ai.invForecast.invSearch')}
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    className="if-search-input"
                  />
                  {search && (
                    <button className="if-search-clear" onClick={() => { setSearch(''); setPage(1); }}>
                      <Icon name="close" size={14} />
                    </button>
                  )}
                </div>
                <div className="if-filters-right">
                  <select value={riskFilter} onChange={(e) => { setRiskFilter(e.target.value); setPage(1); }} className="if-risk-select">
                    <option value="">All Risk Levels</option>
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                  <Button variant="ghost" onClick={() => { setSearch(''); setRiskFilter(''); setPage(1); }}>
                    <Icon name="refresh" size={14} /> Reset
                  </Button>
                </div>
              </motion.div>

              {/* Table */}
              <motion.div className="if-table-wrapper" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
                <div className="if-table">
                  <div className="if-table-header">
                    <div className="if-table-row">
                      {tableColumns.map((col) => (
                        <div
                          key={col.key}
                          className={`if-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
                          onClick={() => col.sortable && handleSort(col.key)}
                        >
                          {col.header}
                          {col.sortable && (
                            <span className="sort-indicator">{getSortIndicator(col.key) || ' ↕'}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="if-table-body">
                    {pageRows.length === 0 ? (
                      <div className="if-empty">
                        <Icon name="inventory" size={48} className="if-empty-icon" />
                        <h3>{t('ai.invForecast.noForecastData')}</h3>
                        <p>Try adjusting your search or filter criteria.</p>
                      </div>
                    ) : (
                      pageRows.map((row, idx) => (
                        <motion.div
                          key={row.product_id || idx}
                          className="if-table-row"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2, delay: idx * 0.03 }}
                        >
                          {tableColumns.map((col) => (
                            <div key={col.key} className={`if-table-cell ${col.className || ''}`}>
                              {col.render ? col.render(col.key === 'id' ? formatItemId((safePage - 1) * PAGE_SIZE + idx) : row[col.key], { ...row, _id: formatItemId((safePage - 1) * PAGE_SIZE + idx) }) : row[col.key]}
                            </div>
                          ))}
                        </motion.div>
                      ))
                    )}
                  </div>
                </div>
              </motion.div>

              <div className="if-pagination">
                <div className="if-pagination-info">
                  Showing {filteredItems.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
                  {Math.min(safePage * PAGE_SIZE, filteredItems.length)} of {filteredItems.length} items
                </div>
                <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
