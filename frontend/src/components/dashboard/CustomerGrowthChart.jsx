import React, { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Icon from '../common/Icon.jsx';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const total = payload.find(p => p.name === 'Total Customers')?.value || 0;
  const newCustomers = payload.find(p => p.name === 'New Customers')?.value || 0;
  const growthRate = total > 0 ? ((newCustomers / total) * 100).toFixed(1) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 5, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="rounded-xl border border-white/10 bg-[#0d1526]/95 backdrop-blur-xl px-4 py-3 shadow-2xl min-w-[200px]"
    >
      <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/10">
        <p className="text-[11px] text-slate-400 font-medium">{label}</p>
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded text-cyan-400 bg-cyan-500/10">
          +{growthRate}%
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            <span className="text-[12px] text-slate-300">Total Customers</span>
          </div>
          <span className="text-[13px] font-semibold text-white">{total.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span className="text-[12px] text-slate-300">New Customers</span>
          </div>
          <span className="text-[13px] font-semibold text-white">{newCustomers.toLocaleString()}</span>
        </div>
      </div>
    </motion.div>
  );
}

const CustomerGrowthChart = memo(function CustomerGrowthChart({ data = [], height = 320 }) {
  const { t } = useTranslation();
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
      className="rounded-2xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-xl p-6 overflow-hidden relative shadow-card"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/[0.03] to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-[15px] font-semibold text-white mb-0.5">{t('ai.customerGrowth')}</h3>
            <p className="text-[12px] text-slate-400">{t('dashboard.salesTrend.description')}</p>
          </div>
          <div className="flex items-center gap-4 text-[12px]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
              <span className="text-slate-400">{t('common.total')}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              <span className="text-slate-400">{t('common.new')}</span>
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[10px] text-slate-400 mb-0.5">{t('ai.customerInsights.totalCustomers')}</p>
            <p className="text-[14px] font-bold text-white">{stats.total.toLocaleString()}</p>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[10px] text-slate-400 mb-0.5">{t('ai.customerInsights.newCustomers')}</p>
            <p className="text-[14px] font-bold text-cyan-400">{stats.newTotal.toLocaleString()}</p>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[10px] text-slate-400 mb-0.5">Avg/Month</p>
            <p className="text-[14px] font-bold text-white">{Math.round(stats.avgNew)}</p>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[10px] text-slate-400 mb-0.5">{t('ai.kpiCustomerGrowth')}</p>
            <p className="text-[14px] font-bold text-emerald-400">+{stats.growth.toFixed(1)}%</p>
          </div>
        </div>

        {/* Chart */}
        <div className="relative">
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="totalGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="newGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dy={8} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dx={-8} />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.06)', strokeWidth: 1 }} />
              <Area type="monotone" dataKey="customers" name="Total Customers" stroke="#6366f1" strokeWidth={2.5} fill="url(#totalGradient)" dot={false} activeDot={{ r: 5, fill: '#6366f1', stroke: '#4338ca', strokeWidth: 2 }} />
              <Area type="monotone" dataKey="newCustomers" name="New Customers" stroke="#06b6d4" strokeWidth={2} fill="url(#newGradient)" dot={false} activeDot={{ r: 4, fill: '#06b6d4', stroke: '#0891b2', strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
});

export default CustomerGrowthChart;
