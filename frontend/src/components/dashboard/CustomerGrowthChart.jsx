import React, { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme.js';
import Icon from '../common/Icon.jsx';

function CustomTooltip({ active, payload, label, theme }) {
  if (!active || !payload?.length) return null;

  const total = payload.find(p => p.name === 'Total Customers')?.value || 0;
  const newCustomers = payload.find(p => p.name === 'New Customers')?.value || 0;
  const growthRate = total > 0 ? ((newCustomers / total) * 100).toFixed(1) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 5, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      style={{
        background: theme.tooltipBg,
        backdropFilter: 'blur(24px)',
        border: `1px solid ${theme.tooltipBorder}`,
      }}
      className="rounded-xl px-4 py-3 shadow-2xl min-w-[200px]"
    >
      <div
        className="flex items-center justify-between mb-2 pb-2"
        style={{ borderBottom: `1px solid ${theme.tooltipDivider}` }}
      >
        <p className="text-[11px] font-medium" style={{ color: theme.tooltipMuted }}>{label}</p>
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded text-cyan-400 bg-cyan-500/10">
          +{growthRate}%
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            <span className="text-[12px]" style={{ color: theme.tooltipMuted }}>Total Customers</span>
          </div>
          <span className="text-[13px] font-semibold" style={{ color: theme.tooltipText }}>{total.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span className="text-[12px]" style={{ color: theme.tooltipMuted }}>New Customers</span>
          </div>
          <span className="text-[13px] font-semibold" style={{ color: theme.tooltipText }}>{newCustomers.toLocaleString()}</span>
        </div>
      </div>
    </motion.div>
  );
}

const CustomerGrowthChart = memo(function CustomerGrowthChart({ data = [], height = 320 }) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const stats = useMemo(() => {
    if (!data.length) return { total: 0, newTotal: 0, avgNew: 0, growth: 0 };
    const total = data[data.length - 1]?.customers || 0;
    const newTotal = data.reduce((a, b) => a + (b.newCustomers || 0), 0);
    const avgNew = newTotal / data.length;
    const first = data[0]?.customers || 1;
    const growth = ((total - first) / first) * 100;
    return { total, newTotal, avgNew, growth };
  }, [data]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border backdrop-blur-xl p-6 overflow-hidden relative shadow-card"
      style={theme.cardBgStyle}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/[0.03] to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: 'linear-gradient(to right, transparent, var(--dash-glass-highlight), transparent)', opacity: theme.isDark ? 1 : 0.5 }} />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className={`text-[15px] font-semibold mb-0.5 ${theme.textPrimary}`}>{t('ai.customerGrowth')}</h3>
            <p className={`text-[12px] ${theme.textSecondary}`}>{t('dashboard.salesTrend.description')}</p>
          </div>
          <div className="flex items-center gap-4 text-[12px]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
              <span className={theme.textSecondary}>{t('common.total')}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              <span className={theme.textSecondary}>{t('common.new')}</span>
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="p-2.5 rounded-lg border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[10px] mb-0.5 ${theme.textSecondary}`}>{t('ai.customerInsights.totalCustomers')}</p>
            <p className={`text-[14px] font-bold ${theme.textPrimary}`}>{stats.total.toLocaleString()}</p>
          </div>
          <div className="p-2.5 rounded-lg border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[10px] mb-0.5 ${theme.textSecondary}`}>{t('ai.customerInsights.newCustomers')}</p>
            <p className="text-[14px] font-bold text-cyan-400">{stats.newTotal.toLocaleString()}</p>
          </div>
          <div className="p-2.5 rounded-lg border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[10px] mb-0.5 ${theme.textSecondary}`}>Avg/Month</p>
            <p className={`text-[14px] font-bold ${theme.textPrimary}`}>{Math.round(stats.avgNew)}</p>
          </div>
          <div className="p-2.5 rounded-lg border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[10px] mb-0.5 ${theme.textSecondary}`}>{t('ai.kpiCustomerGrowth')}</p>
            <p className="text-[14px] font-bold text-emerald-400">+{stats.growth.toFixed(1)}%</p>
          </div>
        </div>

        {/* Chart */}
        <div className="relative">
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="totalGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={theme.series.customers} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={theme.series.customers} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="newGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={theme.series.newCustomers} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={theme.series.newCustomers} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} vertical={false} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: theme.tick, fontSize: 11 }} dy={8} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: theme.tick, fontSize: 11 }} dx={-8} />
              <Tooltip content={<CustomTooltip theme={theme} />} cursor={{ stroke: theme.cursor, strokeWidth: 1 }} />
              <Area type="monotone" dataKey="customers" name="Total Customers" stroke={theme.series.customers} strokeWidth={2.5} fill="url(#totalGradient)" dot={false} activeDot={{ r: 5, fill: theme.series.customers, stroke: theme.series.customersStroke, strokeWidth: 2 }} />
              <Area type="monotone" dataKey="newCustomers" name="New Customers" stroke={theme.series.newCustomers} strokeWidth={2} fill="url(#newGradient)" dot={false} activeDot={{ r: 4, fill: theme.series.newCustomers, stroke: theme.series.newCustomersStroke, strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
});

export default CustomerGrowthChart;
