import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ComposedChart, ReferenceLine,
} from 'recharts';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import Icon from '../../components/common/Icon.jsx';
import Loading from '../../components/common/Loading.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useChartTheme } from '../../hooks/useChartTheme.js';
import { getSalesForecastFull } from '../../services/aiApi.js';
import { formatCurrency, formatDate } from '../../utils/format.js';

const PAGE_SIZE = 10;

const TABS = [
  { key: 'overview', label: 'Overview', icon: 'reports' },
  { key: 'forecast', label: 'Forecast', icon: 'ai' },
  { key: 'products', label: 'Product Demand', icon: 'inventory' },
  { key: 'seasonal', label: 'Seasonal Analysis', icon: 'refresh' },
  { key: 'table', label: 'Forecast Table', icon: 'sales' },
];

const statusConfig = {
  predicted: { variant: 'info', label: 'Predicted' },
  confirmed: { variant: 'success', label: 'Confirmed' },
  pending: { variant: 'warning', label: 'Pending' },
};

function formatForecastId(idx) {
  return `FC${String(idx + 1).padStart(3, '0')}`;
}

function KPICard({ title, value, change, trend, icon, color, isCurrency, subtitle }) {
  return (
    <motion.div
      className="sf-kpi-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="sf-kpi-header">
        <div className="sf-kpi-icon" style={{ backgroundColor: `${color}20`, color }}>
          <Icon name={icon} size={20} />
        </div>
        {change !== undefined && (
          <div className={`sf-kpi-change ${trend === 'up' ? 'positive' : 'negative'}`}>
            <Icon name={trend === 'up' ? 'arrow-right' : 'refresh'} size={14} />
            <span>{change > 0 ? '+' : ''}{change}%</span>
          </div>
        )}
      </div>
      <div className="sf-kpi-value">
        {isCurrency ? formatCurrency(value) : value?.toLocaleString?.() ?? value}
      </div>
      <div className="sf-kpi-title">{title}</div>
      {subtitle && <div className="sf-kpi-subtitle">{subtitle}</div>}
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="sf-chart-tooltip">
      <p className="sf-chart-tooltip-label">{label}</p>
      {payload.map((entry, idx) => (
        <p key={idx} className="sf-chart-tooltip-item" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' && Math.abs(entry.value) >= 1000
            ? formatCurrency(entry.value)
            : entry.value?.toFixed?.(entry.name === 'Confidence' ? 0 : 2) ?? entry.value}
        </p>
      ))}
    </div>
  );
};

function ConfidenceBar({ value }) {
  const theme = useChartTheme();
  const color = value >= 85 ? theme.status.success : value >= 70 ? theme.status.warning : theme.status.danger;
  return (
    <div className="sf-confidence-cell">
      <div className="sf-confidence-bar">
        <div className="sf-confidence-fill" style={{ width: `${value}%`, backgroundColor: color }} />
      </div>
      <span className="sf-confidence-value" style={{ color }}>{value}%</span>
    </div>
  );
}

function SeasonalHeatmap({ data }) {
  if (!data?.length) return null;
  const maxIntensity = Math.max(...data.map(d => d.intensity), 1);
  return (
    <div className="sf-seasonal-heatmap">
      {data.map((item, idx) => (
        <div key={idx} className="sf-seasonal-cell">
          <div
            className="sf-seasonal-bar"
            style={{
              height: `${(item.intensity / maxIntensity) * 100}%`,
              backgroundColor: item.intensity >= 80 ? 'var(--color-info)' : item.intensity >= 50 ? 'var(--color-info)' : item.intensity >= 25 ? 'var(--color-info-soft)' : 'var(--color-surface-tertiary)',
            }}
          />
          <span className="sf-seasonal-label">{item.month}</span>
          <span className="sf-seasonal-value">{formatCurrency(item.revenue)}</span>
        </div>
      ))}
    </div>
  );
}

function AIInsightCard({ icon, title, text, color }) {
  return (
    <motion.div
      className="sf-ai-insight-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="sf-ai-insight-icon" style={{ backgroundColor: `${color}20`, color }}>
        <Icon name={icon} size={20} />
      </div>
      <div className="sf-ai-insight-content">
        <span className="sf-ai-insight-title">{title}</span>
        <span className="sf-ai-insight-text">{text}</span>
      </div>
    </motion.div>
  );
}

export default function SalesForecast() {
  const theme = useChartTheme();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [forecastMonths, setForecastMonths] = useState(6);
  const [sortKey, setSortKey] = useState('period');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  const { data, loading } = useAsync(() => getSalesForecastFull({ months: forecastMonths }), [forecastMonths]);

  const kpis = data?.kpis || {};
  const historical = data?.historical || {};
  const forecast = data?.forecast || {};
  const productDemand = data?.productDemand || [];
  const seasonalTrends = data?.seasonalTrends || [];
  const inventory = data?.inventory || {};

  // Combine historical + forecast for the main chart
  const combinedChart = useMemo(() => {
    const allLabels = [...(historical.labels || []), ...(forecast.labels || [])];
    const allRevenue = [
      ...(historical.revenue || []),
      ...(forecast.revenue || []).map(() => null),
    ];
    const allForecastRevenue = [
      ...(historical.revenue || []).map(() => null),
      ...(forecast.revenue || []),
    ];
    return allLabels.map((label, i) => ({
      name: label,
      actual: allRevenue[i],
      forecast: allForecastRevenue[i],
    }));
  }, [historical, forecast]);

  // Orders chart data
  const ordersChart = useMemo(() => {
    const allLabels = [...(historical.labels || []), ...(forecast.labels || [])];
    const allActualOrders = [
      ...(historical.orders || []),
      ...(forecast.orders || []).map(() => null),
    ];
    const allForecastOrders = [
      ...(historical.orders || []).map(() => null),
      ...(forecast.orders || []),
    ];
    return allLabels.map((label, i) => ({
      name: label,
      actual: allActualOrders[i],
      forecast: allForecastOrders[i],
    }));
  }, [historical, forecast]);

  // Confidence chart data
  const confidenceChart = useMemo(() => {
    return (forecast.labels || []).map((label, i) => ({
      name: label,
      confidence: forecast.confidence?.[i] || 0,
    }));
  }, [forecast]);

  // Forecast table data
  const forecastTable = useMemo(() => {
    return (forecast.labels || []).map((period, i) => ({
      id: formatForecastId(i),
      period,
      predictedSales: forecast.orders?.[i] || 0,
      expectedRevenue: forecast.revenue?.[i] || 0,
      growthPercentage: i === 0 ? kpis.growthRate || 0 : Math.round((kpis.growthRate || 0) * (i + 1) / (forecast.labels?.length || 1) * 10) / 10,
      confidenceScore: forecast.confidence?.[i] || 0,
      status: i === 0 ? 'confirmed' : 'predicted',
    }));
  }, [forecast, kpis]);

  const filteredTable = useMemo(() => {
    return [...forecastTable].sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (['predictedSales', 'expectedRevenue', 'growthPercentage', 'confidenceScore'].includes(sortKey)) {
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
  }, [forecastTable, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredTable.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredTable.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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

  const handleExportPDF = () => {
    const content = document.querySelector('.sf-page');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html><head><title>Sales Forecast Report</title>
      <style>body{font-family:system-ui;padding:20px;}table{width:100%;border-collapse:collapse;margin-top:20px;}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left;}th{background:#f5f5f5;font-weight:600;}.kpi{display:inline-block;margin:10px;padding:15px;border:1px solid #ddd;border-radius:8px;min-width:150px;}.kpi-value{font-size:24px;font-weight:700;}.kpi-label{font-size:12px;color:#666;}</style>
      </head><body>
      <h1>AI Sales Forecast Report</h1>
      <p>Generated: ${new Date().toLocaleDateString()}</p>
      <div>
        <div class="kpi"><div class="kpi-value">${formatCurrency(kpis.predictedRevenue || 0)}</div><div class="kpi-label">Predicted Revenue</div></div>
        <div class="kpi"><div class="kpi-value">${kpis.predictedOrders?.toLocaleString() || 0}</div><div class="kpi-label">Predicted Orders</div></div>
        <div class="kpi"><div class="kpi-value">${kpis.growthRate || 0}%</div><div class="kpi-label">Growth Rate</div></div>
        <div class="kpi"><div class="kpi-value">${kpis.forecastAccuracy || 0}%</div><div class="kpi-label">Forecast Accuracy</div></div>
      </div>
      <h2>Forecast Details</h2>
      <table>
        <tr><th>ID</th><th>Period</th><th>Predicted Sales</th><th>Expected Revenue</th><th>Growth %</th><th>Confidence</th><th>Status</th></tr>
        ${forecastTable.map(r => `<tr><td>${r.id}</td><td>${r.period}</td><td>${r.predictedSales}</td><td>${formatCurrency(r.expectedRevenue)}</td><td>${r.growthPercentage}%</td><td>${r.confidenceScore}%</td><td>${r.status}</td></tr>`).join('')}
      </table>
      ${productDemand.length ? `<h2>Product Demand Forecast</h2><table><tr><th>Product</th><th>SKU</th><th>Monthly Sales</th><th>Monthly Revenue</th><th>Demand Score</th></tr>${productDemand.map(p => `<tr><td>${p.product}</td><td>${p.sku}</td><td>${p.monthlySales}</td><td>${formatCurrency(p.monthlyRevenue)}</td><td>${p.demandScore}</td></tr>`).join('')}</table>` : ''}
      </body></html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const handleExportExcel = () => {
    const headers = ['ID', 'Period', 'Predicted Sales', 'Expected Revenue', 'Growth %', 'Confidence', 'Status'];
    const rows = forecastTable.map(r => [r.id, r.period, r.predictedSales, r.expectedRevenue, r.growthPercentage, r.confidenceScore, r.status]);
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-forecast-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tableColumns = [
    { key: 'id', header: 'ID', sortable: true, render: (v) => <span className="sf-table-id">{v}</span> },
    { key: 'period', header: 'Period', sortable: true, render: (v) => <span className="sf-table-period">{v}</span> },
    { key: 'predictedSales', header: 'Predicted Sales', sortable: true, className: 'text-right', render: (v) => <span className="sf-table-sales">{v?.toLocaleString()}</span> },
    { key: 'expectedRevenue', header: 'Expected Revenue', sortable: true, className: 'text-right', render: (v) => <span className="sf-table-revenue">{formatCurrency(v)}</span> },
    { key: 'growthPercentage', header: 'Growth %', sortable: true, className: 'text-center', render: (v) => (
      <span className={`sf-table-growth ${v >= 0 ? 'positive' : 'negative'}`}>
        {v > 0 ? '+' : ''}{v}%
      </span>
    )},
    { key: 'confidenceScore', header: 'Confidence', sortable: true, className: 'text-center', render: (v) => <ConfidenceBar value={v} /> },
    { key: 'status', header: 'Status', sortable: true, className: 'text-center', render: (v) => {
      const config = statusConfig[v] || statusConfig.pending;
      return <Badge variant={config.variant}>{config.label}</Badge>;
    }},
  ];

  return (
    <div className="sf-page">
      <PageHeader
        title="AI Sales Forecast"
        subtitle="Enterprise-grade AI-powered sales forecasting with confidence scores and seasonal analysis"
        actions={
          <div className="sf-header-actions">
            <select
              value={forecastMonths}
              onChange={(e) => { setForecastMonths(Number(e.target.value)); setPage(1); }}
              className="sf-months-select"
            >
              <option value={3}>3 Months</option>
              <option value={6}>6 Months</option>
              <option value={9}>9 Months</option>
              <option value={12}>12 Months</option>
            </select>
            <Button variant="ghost" leftIcon={<Icon name="download" size={16} />} onClick={handleExportPDF}>PDF</Button>
            <Button variant="ghost" leftIcon={<Icon name="download" size={16} />} onClick={handleExportExcel}>Excel</Button>
            <Button variant="outline" leftIcon={<Icon name="sparkles" size={18} />} onClick={() => navigate('/ai')}>AI Hub</Button>
          </div>
        }
      />

      {/* Tabs */}
      <div className="sf-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            className={`sf-tab ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            <Icon name={tab.icon} size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="sf-loading">
          <Loading variant="block" />
          <p className="sf-loading-text">Analyzing sales data and generating forecasts...</p>
        </div>
      ) : (
        <>
          {/* ===== OVERVIEW TAB ===== */}
          {activeTab === 'overview' && (
            <>
              <div className="sf-kpis">
                <KPICard
                  title="Predicted Revenue"
                  value={kpis.predictedRevenue || 0}
                  change={kpis.growthRate}
                  trend={kpis.growthRate >= 0 ? 'up' : 'down'}
                  icon="reports"
                  color="#6366f1"
                  isCurrency
                  subtitle={`${forecastMonths}-month forecast`}
                />
                <KPICard
                  title="Predicted Orders"
                  value={kpis.predictedOrders || 0}
                  change={kpis.growthRate}
                  trend={kpis.growthRate >= 0 ? 'up' : 'down'}
                  icon="sales"
                  color="#22c55e"
                  subtitle={`${forecastMonths}-month forecast`}
                />
                <KPICard
                  title="Growth Rate"
                  value={`${kpis.growthRate || 0}%`}
                  icon="arrow-right"
                  color={kpis.growthRate >= 0 ? theme.series.forecast : theme.status.danger}
                  subtitle="Month over month"
                />
                <KPICard
                  title="Forecast Accuracy"
                  value={`${kpis.forecastAccuracy || 0}%`}
                  icon="ai"
                  color="#a855f7"
                  subtitle="Confidence level"
                />
              </div>

              {/* Main Combined Chart */}
              <motion.div className="sf-chart-card sf-chart-card--full" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
                <div className="sf-chart-header">
                  <div>
                    <h3 className="sf-chart-title">Revenue: Historical vs Forecast</h3>
                    <span className="sf-chart-subtitle">Solid line = actual, dashed = projected revenue</span>
                  </div>
                </div>
                <div className="sf-chart-container">
                  <ResponsiveContainer width="100%" height={350}>
                    <AreaChart data={combinedChart}>
                      <defs>
                        <linearGradient id="sfColorActual" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="sfColorForecast" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                      <XAxis dataKey="name" stroke={theme.tick} fontSize={11} angle={-45} textAnchor="end" height={60} />
                      <YAxis stroke={theme.tick} fontSize={11} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Area type="monotone" dataKey="actual" stroke="#6366f1" fillOpacity={1} fill="url(#sfColorActual)" name="Actual Revenue" strokeWidth={2} />
                      <Area type="monotone" dataKey="forecast" stroke="#a855f7" fillOpacity={1} fill="url(#sfColorForecast)" name="Forecast Revenue" strokeDasharray="5 5" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Secondary Charts */}
              <div className="sf-charts-grid">
                <motion.div className="sf-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
                  <div className="sf-chart-header">
                    <h3 className="sf-chart-title">Orders: Historical vs Forecast</h3>
                    <span className="sf-chart-subtitle">Monthly order count projections</span>
                  </div>
                  <div className="sf-chart-container">
                    <ResponsiveContainer width="100%" height={280}>
                      <ComposedChart data={ordersChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                        <XAxis dataKey="name" stroke={theme.tick} fontSize={11} angle={-45} textAnchor="end" height={60} />
                        <YAxis stroke={theme.tick} fontSize={11} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        <Bar dataKey="actual" fill="#22c55e" name="Actual Orders" radius={[4, 4, 0, 0]} opacity={0.8} />
                        <Line type="monotone" dataKey="forecast" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" name="Forecast Orders" dot={{ r: 3 }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>

                <motion.div className="sf-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
                  <div className="sf-chart-header">
                    <h3 className="sf-chart-title">Forecast Confidence</h3>
                    <span className="sf-chart-subtitle">Confidence score decreases over time</span>
                  </div>
                  <div className="sf-chart-container">
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={confidenceChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                        <XAxis dataKey="name" stroke={theme.tick} fontSize={11} />
                        <YAxis stroke={theme.tick} fontSize={11} domain={[0, 100]} />
                        <Tooltip content={<CustomTooltip />} />
                        <ReferenceLine y={80} stroke={theme.status.success} strokeDasharray="3 3" label={{ value: 'High', fill: theme.status.success, fontSize: 10 }} />
                        <ReferenceLine y={60} stroke={theme.status.warning} strokeDasharray="3 3" label={{ value: 'Medium', fill: theme.status.warning, fontSize: 10 }} />
                        <Bar dataKey="confidence" name="Confidence %" radius={[4, 4, 0, 0]}>
                          {confidenceChart.map((entry, idx) => (
                            <Cell key={idx} fill={entry.confidence >= 85 ? theme.status.success : entry.confidence >= 70 ? theme.status.warning : theme.status.danger} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>
              </div>

              {/* AI Insights */}
              {data?.insight && (
                <motion.div className="sf-ai-insight-banner" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}>
                  <Icon name="sparkles" size={20} />
                  <span>{data.insight}</span>
                </motion.div>
              )}

              {/* AI Feature Cards */}
              <div className="sf-ai-features">
                <AIInsightCard
                  icon="reports"
                  title="Monthly Sales Forecast"
                  text={`Projected ${kpis.avgMonthlyOrders || 0} orders/month at ${formatCurrency(kpis.avgMonthlyRevenue || 0)} avg revenue`}
                  color="#6366f1"
                />
                <AIInsightCard
                  icon="sales"
                  title="Revenue Forecast"
                  text={`${kpis.growthRate >= 0 ? 'Growth' : 'Decline'} of ${Math.abs(kpis.growthRate || 0)}% expected over ${forecastMonths} months`}
                  color="#22c55e"
                />
                <AIInsightCard
                  icon="inventory"
                  title="Product Demand"
                  text={`${productDemand.length} products analyzed. Top demand: ${productDemand[0]?.product || 'N/A'}`}
                  color="#f59e0b"
                />
                <AIInsightCard
                  icon="refresh"
                  title="Seasonal Trends"
                  text={`${seasonalTrends.length} months of seasonal data analyzed for pattern detection`}
                  color="#06b6d4"
                />
                <AIInsightCard
                  icon="inventory"
                  title="Inventory Forecast"
                  text={`${inventory.reorderCount || 0} items need reorder within 30 days`}
                  color="#f97316"
                />
                <AIInsightCard
                  icon="arrow-right"
                  title="Growth Opportunities"
                  text={kpis.growthRate >= 0 ? `Positive momentum: ${kpis.growthRate}% growth trend detected` : 'Declining trend: Consider promotional strategies'}
                  color="#a855f7"
                />
              </div>
            </>
          )}

          {/* ===== FORECAST TAB ===== */}
          {activeTab === 'forecast' && (
            <>
              <div className="sf-kpis">
                <KPICard title="Total Predicted Revenue" value={kpis.predictedRevenue || 0} icon="reports" color="#6366f1" isCurrency subtitle="Full forecast period" />
                <KPICard title="Total Predicted Orders" value={kpis.predictedOrders || 0} icon="sales" color="#22c55e" subtitle="Full forecast period" />
                <KPICard title="Avg Monthly Revenue" value={kpis.avgMonthlyRevenue || 0} icon="reports" color="#06b6d4" isCurrency subtitle="Based on recent data" />
                <KPICard title="Avg Monthly Orders" value={kpis.avgMonthlyOrders || 0} icon="sales" color="#f59e0b" subtitle="Based on recent data" />
              </div>

              {/* Revenue Forecast Chart */}
              <motion.div className="sf-chart-card sf-chart-card--full" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                <div className="sf-chart-header">
                  <h3 className="sf-chart-title">Revenue Prediction</h3>
                  <span className="sf-chart-subtitle">Month-by-month revenue forecast with confidence bands</span>
                </div>
                <div className="sf-chart-container">
                  <ResponsiveContainer width="100%" height={350}>
                    <AreaChart data={forecast.labels?.map((l, i) => ({
                      name: l,
                      revenue: forecast.revenue?.[i] || 0,
                      upper: (forecast.revenue?.[i] || 0) * 1.1,
                      lower: (forecast.revenue?.[i] || 0) * 0.9,
                    })) || []}>
                      <defs>
                        <linearGradient id="sfRevenueBand" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                      <XAxis dataKey="name" stroke={theme.tick} fontSize={11} />
                      <YAxis stroke={theme.tick} fontSize={11} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="upper" stroke="none" fill="url(#sfRevenueBand)" name="Upper Bound" />
                      <Area type="monotone" dataKey="lower" stroke="none" fill="transparent" name="Lower Bound" />
                      <Line type="monotone" dataKey="revenue" stroke={theme.series.customers} strokeWidth={3} name="Predicted Revenue" dot={{ fill: theme.series.customers, strokeWidth: 2, r: 5 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Orders Forecast Chart */}
              <motion.div className="sf-chart-card sf-chart-card--full" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
                <div className="sf-chart-header">
                  <h3 className="sf-chart-title">Orders Prediction</h3>
                  <span className="sf-chart-subtitle">Monthly order volume forecast</span>
                </div>
                <div className="sf-chart-container">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={forecast.labels?.map((l, i) => ({
                      name: l,
                      orders: forecast.orders?.[i] || 0,
                    })) || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                      <XAxis dataKey="name" stroke={theme.tick} fontSize={11} />
                      <YAxis stroke={theme.tick} fontSize={11} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="orders" fill="#22c55e" name="Predicted Orders" radius={[6, 6, 0, 0]}>
                        {(forecast.labels || []).map((_, idx) => (
                          <Cell key={idx} fillOpacity={0.6 + (idx * 0.4 / Math.max(forecast.labels.length, 1))} fill="#22c55e" />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            </>
          )}

          {/* ===== PRODUCT DEMAND TAB ===== */}
          {activeTab === 'products' && (
            <>
              {productDemand.length > 0 ? (
                <>
                  <div className="sf-charts-grid">
                    <motion.div className="sf-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                      <div className="sf-chart-header">
                        <h3 className="sf-chart-title">Product Demand Forecast</h3>
                        <span className="sf-chart-subtitle">Top products by projected revenue</span>
                      </div>
                      <div className="sf-chart-container">
                        <ResponsiveContainer width="100%" height={350}>
                          <BarChart data={productDemand} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                            <XAxis type="number" stroke={theme.tick} fontSize={11} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                            <YAxis type="category" dataKey="product" stroke={theme.tick} fontSize={11} width={120} />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="monthlyRevenue" fill="#6366f1" name="Monthly Revenue" radius={[0, 4, 4, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </motion.div>

                    <motion.div className="sf-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
                      <div className="sf-chart-header">
                        <h3 className="sf-chart-title">Demand Score Distribution</h3>
                        <span className="sf-chart-subtitle">Product demand intensity scores</span>
                      </div>
                      <div className="sf-chart-container">
                        <ResponsiveContainer width="100%" height={350}>
                          <BarChart data={productDemand}>
                            <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                            <XAxis dataKey="product" stroke={theme.tick} fontSize={10} angle={-45} textAnchor="end" height={80} />
                            <YAxis stroke={theme.tick} fontSize={11} domain={[0, 100]} />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="demandScore" name="Demand Score" radius={[4, 4, 0, 0]}>
                              {productDemand.map((entry, idx) => (
                                <Cell key={idx} fill={entry.demandScore >= 80 ? theme.status.success : entry.demandScore >= 50 ? theme.status.warning : theme.series.customers} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </motion.div>
                  </div>

                  {/* Product Demand Table */}
                  <motion.div className="sf-product-table-wrapper" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
                    <h3 className="sf-section-title">Product Demand Details</h3>
                    <div className="sf-product-table">
                      <div className="sf-product-table-header">
                        <div className="sf-product-table-row">
                          <div className="sf-product-table-header-cell">#</div>
                          <div className="sf-product-table-header-cell">Product</div>
                          <div className="sf-product-table-header-cell">SKU</div>
                          <div className="sf-product-table-header-cell text-right">Monthly Sales</div>
                          <div className="sf-product-table-header-cell text-right">Monthly Revenue</div>
                          <div className="sf-product-table-header-cell text-center">Demand Score</div>
                        </div>
                      </div>
                      <div className="sf-product-table-body">
                        {productDemand.map((item, idx) => (
                          <motion.div
                            key={idx}
                            className="sf-product-table-row"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2, delay: idx * 0.03 }}
                          >
                            <div className="sf-product-table-cell">{idx + 1}</div>
                            <div className="sf-product-table-cell sf-product-name">{item.product}</div>
                            <div className="sf-product-table-cell sf-product-sku">{item.sku}</div>
                            <div className="sf-product-table-cell text-right">{item.monthlySales.toLocaleString()}</div>
                            <div className="sf-product-table-cell text-right sf-product-revenue">{formatCurrency(item.monthlyRevenue)}</div>
                            <div className="sf-product-table-cell text-center"><ConfidenceBar value={item.demandScore} /></div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                </>
              ) : (
                <div className="sf-empty">
                  <Icon name="inventory" size={48} className="sf-empty-icon" />
                  <h3>No product demand data</h3>
                  <p>Sales data is needed to generate product demand forecasts.</p>
                </div>
              )}
            </>
          )}

          {/* ===== SEASONAL ANALYSIS TAB ===== */}
          {activeTab === 'seasonal' && (
            <>
              <motion.div className="sf-chart-card sf-chart-card--full" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                <div className="sf-chart-header">
                  <h3 className="sf-chart-title">Seasonal Trend Analysis</h3>
                  <span className="sf-chart-subtitle">Revenue patterns across months of the year</span>
                </div>
                <div className="sf-chart-container">
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={seasonalTrends}>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                      <XAxis dataKey="month" stroke={theme.tick} fontSize={12} />
                      <YAxis stroke={theme.tick} fontSize={11} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="revenue" name="Revenue" radius={[6, 6, 0, 0]}>
                        {seasonalTrends.map((entry, idx) => (
                          <Cell key={idx} fill={entry.intensity >= 80 ? theme.series.bar : entry.intensity >= 50 ? theme.series.sales : entry.intensity >= 25 ? theme.series.forecast : theme.status.success} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              <motion.div className="sf-chart-card sf-chart-card--full" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
                <div className="sf-chart-header">
                  <h3 className="sf-chart-title">Seasonal Heatmap</h3>
                  <span className="sf-chart-subtitle">Visual intensity of revenue across months</span>
                </div>
                <SeasonalHeatmap data={seasonalTrends} />
              </motion.div>

              <div className="sf-charts-grid">
                <motion.div className="sf-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
                  <div className="sf-chart-header">
                    <h3 className="sf-chart-title">Seasonal Pattern</h3>
                    <span className="sf-chart-subtitle">Revenue trend across months</span>
                  </div>
                  <div className="sf-chart-container">
                    <ResponsiveContainer width="100%" height={280}>
                      <LineChart data={seasonalTrends}>
                        <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                        <XAxis dataKey="month" stroke={theme.tick} fontSize={11} />
                        <YAxis stroke={theme.tick} fontSize={11} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                        <Tooltip content={<CustomTooltip />} />
                        <Line type="monotone" dataKey="revenue" stroke={theme.series.customers} strokeWidth={3} dot={{ fill: theme.series.customers, strokeWidth: 2, r: 5 }} name="Revenue" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>

                <motion.div className="sf-chart-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
                  <div className="sf-chart-header">
                    <h3 className="sf-chart-title">Peak vs Low Months</h3>
                    <span className="sf-chart-subtitle">Highest and lowest performing months</span>
                  </div>
                  <div className="sf-peak-analysis">
                    {seasonalTrends.length > 0 && (() => {
                      const sorted = [...seasonalTrends].sort((a, b) => b.revenue - a.revenue);
                      const top3 = sorted.slice(0, 3);
                      const bottom3 = sorted.slice(-3).reverse();
                      return (
                        <>
                          <div className="sf-peak-section">
                            <h4 className="sf-peak-label sf-peak-label--top">Peak Months</h4>
                            {top3.map((item, idx) => (
                              <div key={idx} className="sf-peak-item">
                                <span className="sf-peak-rank">#{idx + 1}</span>
                                <span className="sf-peak-month">{item.month}</span>
                                <span className="sf-peak-revenue">{formatCurrency(item.revenue)}</span>
                                <span className="sf-peak-intensity" style={{ color: 'var(--color-success)' }}>{item.intensity}%</span>
                              </div>
                            ))}
                          </div>
                          <div className="sf-peak-section">
                            <h4 className="sf-peak-label sf-peak-label--low">Low Months</h4>
                            {bottom3.map((item, idx) => (
                              <div key={idx} className="sf-peak-item">
                                <span className="sf-peak-rank">#{12 - idx}</span>
                                <span className="sf-peak-month">{item.month}</span>
                                <span className="sf-peak-revenue">{formatCurrency(item.revenue)}</span>
                                <span className="sf-peak-intensity" style={{ color: 'var(--color-danger)' }}>{item.intensity}%</span>
                              </div>
                            ))}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </motion.div>
              </div>
            </>
          )}

          {/* ===== FORECAST TABLE TAB ===== */}
          {activeTab === 'table' && (
            <>
              <motion.div className="sf-table-wrapper" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                <div className="sf-table">
                  <div className="sf-table-header">
                    <div className="sf-table-row">
                      {tableColumns.map((col) => (
                        <div
                          key={col.key}
                          className={`sf-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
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
                  <div className="sf-table-body">
                    {pageRows.length === 0 ? (
                      <div className="sf-empty">
                        <Icon name="ai" size={48} className="sf-empty-icon" />
                        <h3>No forecast data</h3>
                        <p>Adjust the forecast period to generate predictions.</p>
                      </div>
                    ) : (
                      pageRows.map((row, idx) => (
                        <motion.div
                          key={row.id || idx}
                          className="sf-table-row"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2, delay: idx * 0.03 }}
                        >
                          {tableColumns.map((col) => (
                            <div key={col.key} className={`sf-table-cell ${col.className || ''}`}>
                              {col.render ? col.render(row[col.key], row) : row[col.key]}
                            </div>
                          ))}
                        </motion.div>
                      ))
                    )}
                  </div>
                </div>
              </motion.div>

              <div className="sf-pagination">
                <div className="sf-pagination-info">
                  Showing {filteredTable.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
                  {Math.min(safePage * PAGE_SIZE, filteredTable.length)} of {filteredTable.length} forecasts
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
