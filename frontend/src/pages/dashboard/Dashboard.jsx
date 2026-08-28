import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import PageHeader from '../../components/common/PageHeader.jsx';
import Icon from '../../components/common/Icon.jsx';
import Button from '../../components/common/Button.jsx';
import { formatCurrency } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import {
  getDashboardSummary,
  getTopProducts,
  getRecentOrders,
  getLowStockItems,
  getCustomerGrowth,
  getRecentActivity,
} from '../../services/dashboardApi.js';
import { getSalesReport } from '../../services/reportApi.js';
import { getProfitLoss } from '../../services/reportApi.js';
import { getRecommendations } from '../../services/aiApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import CardColorManager from '../../components/common/CardColorManager.jsx';
import AnimatedBackground from '../../components/dashboard/AnimatedBackground.jsx';
import AnimatedKpiCard from '../../components/dashboard/AnimatedKpiCard.jsx';
import RevenueChart from '../../components/dashboard/RevenueChart.jsx';
import SalesTrendChart from '../../components/dashboard/SalesTrendChart.jsx';
import ProfitExpenseChart from '../../components/dashboard/ProfitExpenseChart.jsx';
import AIInsightsPanel from '../../components/dashboard/AIInsightsPanel.jsx';
import RecentOrdersTable from '../../components/dashboard/RecentOrdersTable.jsx';
import TopProductsList from '../../components/dashboard/TopProductsList.jsx';
import LowStockAlerts from '../../components/dashboard/LowStockAlerts.jsx';
import ActivityTimeline from '../../components/dashboard/ActivityTimeline.jsx';
import QuickActions from '../../components/dashboard/QuickActions.jsx';
import CustomerGrowthChart from '../../components/dashboard/CustomerGrowthChart.jsx';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

const MOCK_REVENUE_DATA = [];

const MOCK_SALES_DATA = [];

const MOCK_PROFIT_DATA = [];

const MOCK_CUSTOMER_DATA = [];

const MOCK_ACTIVITIES = [];

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');

  const { data: summary, loading, refetch: refetchSummary } = useAsync(() => getDashboardSummary(), []);
  const { data: overview, loading: salesLoading, refetch: refetchSales } = useAsync(() => getSalesReport(), []);
  const { data: topProducts = [], refetch: refetchTop } = useAsync(() => getTopProducts(), []);
  const { data: recentOrders = [], refetch: refetchOrders } = useAsync(() => getRecentOrders(), []);
  const { data: lowStock = [], refetch: refetchLow } = useAsync(() => getLowStockItems(), []);
  const { data: insights = [], refetch: refetchInsights } = useAsync(() => getRecommendations(), []);
  const { data: profitLossData, refetch: refetchProfitLoss } = useAsync(() => getProfitLoss(), []);
  const { data: customerGrowthData, refetch: refetchCustomerGrowth } = useAsync(() => getCustomerGrowth(), []);
  const { data: activityData = [], refetch: refetchActivity } = useAsync(() => getRecentActivity(), []);

  const refreshAll = () => {
    refetchSummary();
    refetchSales();
    refetchTop();
    refetchOrders();
    refetchLow();
    refetchInsights();
    refetchProfitLoss();
    refetchCustomerGrowth();
    refetchActivity();
  };

  const totals = summary || {
    totalSales: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalProducts: 0,
    lowStock: 0,
  };

  const kpiItems = useMemo(() => [
    {
      label: t('dashboard.kpi.totalSales'),
      value: formatCurrency(totals.totalSales),
      icon: 'reports',
      trend: '+12.4%',
      trendVariant: 'success',
      color: 'emerald',
      sparklineData: [4200, 5100, 4800, 6200, 5900, 7100, 6800, 8200, 7600, 8900, 9400, 10200],
    },
    {
      label: t('dashboard.kpi.revenue'),
      value: formatCurrency(totals.totalSales * 0.85),
      icon: 'sales',
      trend: '+8.2%',
      trendVariant: 'success',
      color: 'sky',
      sparklineData: [3570, 4335, 4080, 5270, 5015, 6035, 5780, 6970, 6460, 7565, 7990, 8670],
    },
    {
      label: t('dashboard.kpi.orders'),
      value: totals.totalOrders,
      icon: 'cart',
      trend: '+5.1%',
      trendVariant: 'success',
      color: 'violet',
      sparklineData: [320, 410, 380, 520, 490, 610, 580, 720, 660, 790, 840, 920],
    },
    {
      label: t('dashboard.kpi.customers'),
      value: totals.totalCustomers,
      icon: 'customers',
      trend: '+3.2%',
      trendVariant: 'success',
      color: 'blue',
      sparklineData: [120, 135, 148, 167, 182, 201, 218, 240, 258, 279, 298, 320],
    },
    {
      label: t('dashboard.kpi.products'),
      value: totals.totalProducts,
      icon: 'products',
      hint: t('dashboard.kpi.activeCatalog'),
      color: 'amber',
      sparklineData: [180, 185, 190, 195, 200, 205, 210, 215, 220, 225, 230, 235],
    },
    {
      label: t('dashboard.kpi.lowStock'),
      value: totals.lowStock,
      icon: 'inventory',
      trend: t('dashboard.kpi.needsAttention'),
      trendVariant: 'danger',
      color: 'rose',
      sparklineData: [8, 12, 10, 15, 11, 14, 9, 13, 16, 12, 10, 8],
    },
  ], [totals, t]);

  const revenueData = overview?.labels?.length
    ? overview.labels.map((label, i) => ({ month: label, revenue: overview.data?.[i] || 0, forecast: (overview.data?.[i] || 0) * 1.08 }))
    : MOCK_REVENUE_DATA;

  const chartData = overview?.labels?.length
    ? overview.labels.map((label, i) => ({ month: label, sales: overview.data?.[i] || 0, trend: (overview.data?.[i] || 0) * 0.95 }))
    : MOCK_SALES_DATA;

  const profitData = profitLossData?.monthly?.labels?.length
    ? profitLossData.monthly.labels.map((label, i) => ({
        month: label,
        profit: profitLossData.monthly.profit?.[i] || 0,
        expenses: profitLossData.monthly.expenses?.[i] || 0,
        margin: profitLossData.monthly.margin?.[i] || 0,
      }))
    : MOCK_PROFIT_DATA;

  const customerData = customerGrowthData?.labels?.length
    ? customerGrowthData.labels.map((label, i) => ({
        month: label,
        customers: customerGrowthData.customers?.[i] || 0,
        newCustomers: customerGrowthData.newCustomers?.[i] || 0,
      }))
    : MOCK_CUSTOMER_DATA;

  const quickActions = useMemo(() => [
    { label: t('nav.items.sales', 'New Sale'), icon: 'sales', onClick: () => navigate('/sales'), variant: 'primary' },
    { label: t('nav.items.orders', 'New Order'), icon: 'cart', onClick: () => navigate('/orders/create'), variant: 'success' },
    { label: t('nav.items.products', 'Products'), icon: 'products', onClick: () => navigate('/products'), variant: 'info' },
    { label: t('nav.items.reports', 'Reports'), icon: 'reports', onClick: () => navigate('/reports'), variant: 'warning' },
    { label: t('nav.items.customers', 'Customers'), icon: 'customers', onClick: () => navigate('/customers'), variant: 'neutral' },
    { label: t('nav.items.aiInsights', 'AI Insights'), icon: 'ai', onClick: () => navigate('/ai'), variant: 'primary' },
  ], [navigate, t]);

  const orderData = useMemo(() =>
    recentOrders.map((o) => ({
      id: o.id,
      customer: o.customer,
      date: o.date,
      total: o.total,
      status: o.status,
    })), [recentOrders]);

  const topProductData = useMemo(() =>
    topProducts.map((p) => ({
      name: p.name,
      sku: p.sku,
      sold: p.sold,
      revenue: p.revenue,
    })), [topProducts]);

  const lowStockData = useMemo(() =>
    lowStock.map((item) => ({
      name: item.name,
      sku: item.sku,
      current: item.current,
      status: item.current === 0 ? 'out_of_stock' : 'low',
    })), [lowStock]);

  return (
    <div className="relative min-h-full page-stack">
      <AnimatedBackground />

      <div className="relative z-10">
        <PageHeader
          title={t('dashboard.welcomeBack', { name: user?.name?.split(' ')[0] || '' })}
          subtitle={t('dashboard.subtitle')}
          icon={<Icon name="dashboard" size={24} className="text-white" />}
          search={{
            placeholder: 'Search dashboard...',
            value: searchQuery,
            onChange: (e) => setSearchQuery(e.target.value),
          }}
          actions={
            <div className="flex items-center gap-3">
              <CardColorManager />
              <Button variant="outline" leftIcon={<Icon name="refresh" size={18} />} onClick={refreshAll}>
                {t('dashboard.refresh')}
              </Button>
            </div>
          }
        />

        <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {kpiItems.map((kpi, i) => (
              <motion.div key={i} variants={item}>
                <AnimatedKpiCard {...kpi} delay={i * 0.1} />
              </motion.div>
            ))}
          </div>

          {/* AI Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <motion.div variants={item}>
              <button
                type="button"
                className="ai-feature-card ai-feature-card--sales"
                onClick={() => navigate('/ai/sales-prediction')}
                aria-label="Open Sales Prediction"
              >
                <div className="ai-feature-card-icon">
                  <Icon name="sparkles" size={28} />
                </div>
                <div className="ai-feature-card-content">
                  <h3 className="ai-feature-card-title">Sales Prediction</h3>
                  <p className="ai-feature-card-desc">AI-powered sales forecasting with growth analysis and revenue projections</p>
                </div>
                <div className="ai-feature-card-arrow">
                  <Icon name="arrow-right" size={20} />
                </div>
              </button>
            </motion.div>

            <motion.div variants={item}>
              <button
                type="button"
                className="ai-feature-card ai-feature-card--analytics"
                onClick={() => navigate('/ai')}
                aria-label="Open Smart Analytics"
              >
                <div className="ai-feature-card-icon">
                  <Icon name="ai" size={28} />
                </div>
                <div className="ai-feature-card-content">
                  <h3 className="ai-feature-card-title">Smart Analytics</h3>
                  <p className="ai-feature-card-desc">Comprehensive KPI metrics, revenue, profit, inventory and customer analytics</p>
                </div>
                <div className="ai-feature-card-arrow">
                  <Icon name="arrow-right" size={20} />
                </div>
              </button>
            </motion.div>

            <motion.div variants={item}>
              <button
                type="button"
                className="ai-feature-card ai-feature-card--chat"
                onClick={() => navigate('/ai/chat')}
                aria-label="Open Business Assistant"
              >
                <div className="ai-feature-card-icon">
                  <Icon name="chat" size={28} />
                </div>
                <div className="ai-feature-card-content">
                  <h3 className="ai-feature-card-title">Business Assistant</h3>
                  <p className="ai-feature-card-desc">Ask AI-powered questions about your business data and get instant insights</p>
                </div>
                <div className="ai-feature-card-arrow">
                  <Icon name="arrow-right" size={20} />
                </div>
              </button>
            </motion.div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <motion.div variants={item} className="xl:col-span-2">
              <RevenueChart data={revenueData} height={380} />
            </motion.div>
            <motion.div variants={item} className="xl:col-span-1">
              <AIInsightsPanel
                healthScore={Math.min(100, Math.max(0, 100 - ((summary?.lowStock || 0) * 5) - ((summary?.pendingOrders || 0) * 2)))}
                revenue={{ predicted: summary?.totalSales || 0, growth: overview?.comparison?.value || 0 }}
                risks={lowStock.slice(0, 3).map(item => ({
                  title: 'Stock Alert',
                  message: `${item.name || item.product || 'Product'} — ${item.current || item.quantity || 0} units remaining`,
                  severity: (item.current || item.quantity || 0) === 0 ? 'danger' : 'warning',
                  confidence: 90,
                }))}
                opportunities={insights.slice(0, 2).map((rec, i) => ({
                  title: typeof rec === 'string' ? rec.split('—')[0]?.trim() || 'Insight' : rec.title || 'Insight',
                  message: typeof rec === 'string' ? rec : rec.description || rec.message || '',
                  impact: i === 0 ? 'high' : 'medium',
                  confidence: 80 + i * 5,
                }))}
                recommendations={insights.slice(0, 3)}
              />
            </motion.div>
          </div>

          {/* Second Row */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <motion.div variants={item}>
              <SalesTrendChart data={chartData} height={350} />
            </motion.div>
            <motion.div variants={item}>
              <ProfitExpenseChart data={profitData} height={350} />
            </motion.div>
          </div>

          {/* Third Row */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <motion.div variants={item} className="xl:col-span-2">
              <CustomerGrowthChart data={customerData} height={320} />
            </motion.div>
            <motion.div variants={item} className="xl:col-span-1">
              <QuickActions actions={quickActions} />
            </motion.div>
          </div>

          {/* Fourth Row */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <motion.div variants={item} className="xl:col-span-1">
              <RecentOrdersTable orders={orderData} onViewOrder={(id) => navigate(`/orders/${id}`)} />
            </motion.div>
            <motion.div variants={item} className="xl:col-span-1">
              <TopProductsList products={topProductData} />
            </motion.div>
            <motion.div variants={item} className="xl:col-span-1">
              <LowStockAlerts items={lowStockData} />
            </motion.div>
          </div>

          {/* Activity Timeline */}
          <motion.div variants={item}>
            <ActivityTimeline activities={activityData} />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
