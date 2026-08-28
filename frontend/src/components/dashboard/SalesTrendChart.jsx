import React, { memo, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { BarChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Icon from '../common/Icon.jsx';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const sales = payload.find(p => p.name === 'Sales')?.value || 0;
  const trend = payload.find(p => p.name === 'Trend')?.value || 0;
  const difference = sales - trend;
  const percentChange = trend ? ((difference / trend) * 100).toFixed(1) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 5, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="rounded-xl border border-white/10 bg-[#0d1526]/95 backdrop-blur-xl px-4 py-3 shadow-2xl min-w-[200px]"
    >
      <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/10">
        <p className="text-[11px] text-slate-400 font-medium">{label}</p>
        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${difference >= 0 ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'}`}>
          {difference >= 0 ? '+' : ''}{percentChange}%
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-violet-500" />
            <span className="text-[12px] text-slate-300">Sales</span>
          </div>
          <span className="text-[13px] font-semibold text-white">${sales.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="text-[12px] text-slate-300">Trend</span>
          </div>
          <span className="text-[13px] font-semibold text-white">${trend.toLocaleString()}</span>
        </div>
      </div>

      <div className="mt-2 pt-2 border-t border-white/10">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-slate-400">Difference</span>
          <span className={`text-[12px] font-bold ${difference >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {difference >= 0 ? '+' : ''}${Math.abs(difference).toLocaleString()}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

const SalesTrendChart = memo(function SalesTrendChart({ data = [], height = 350 }) {
  const { t } = useTranslation();
  const [hoveredBar, setHoveredBar] = useState(null);

  const stats = useMemo(() => {
    if (!data.length) return { total: 0, avg: 0, max: 0, growth: 0 };
    const sales = data.map(d => d.sales || 0);
    const total = sales.reduce((a, b) => a + b, 0);
    const avg = total / sales.length;
    const max = Math.max(...sales);
    const first = sales[0] || 1;
    const last = sales[sales.length - 1];
    const growth = ((last - first) / first) * 100;
    return { total, avg, max, growth };
  }, [data]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-xl p-6 overflow-hidden relative shadow-card"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-violet-500/[0.03] to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-[15px] font-semibold text-white mb-0.5">{t('dashboard.salesTrend.title')}</h3>
            <p className="text-[12px] text-slate-400">{t('dashboard.salesTrend.description')}</p>
          </div>
          <div className="flex items-center gap-4 text-[12px]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
              <span className="text-slate-400">{t('common.sales')}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="text-slate-400">{t('common.trend')}</span>
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[10px] text-slate-400 mb-0.5">{t('dashboard.totalSales')}</p>
            <p className="text-[14px] font-bold text-white">${stats.total.toLocaleString()}</p>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[10px] text-slate-400 mb-0.5">{t('common.average')}</p>
            <p className="text-[14px] font-bold text-white">${Math.round(stats.avg).toLocaleString()}</p>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[10px] text-slate-400 mb-0.5">{t('common.peak')}</p>
            <p className="text-[14px] font-bold text-white">${stats.max.toLocaleString()}</p>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[10px] text-slate-400 mb-0.5">{t('common.growth')}</p>
            <p className={`text-[14px] font-bold ${stats.growth >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {stats.growth >= 0 ? '+' : ''}{stats.growth.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Chart */}
        <div className="relative">
          <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#6d28d9" stopOpacity={0.7} />
                </linearGradient>
                <linearGradient id="barGradientHover" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a78bfa" stopOpacity={1} />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.9} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dy={8} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dx={-8} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Bar
                dataKey="sales"
                name="Sales"
                fill="url(#barGradient)"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
                onMouseEnter={(data) => setHoveredBar(data.index)}
                onMouseLeave={() => setHoveredBar(null)}
              />
              <Line
                type="monotone"
                dataKey="trend"
                name="Trend"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: '#f59e0b', stroke: '#d97706', strokeWidth: 2 }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
});

export default SalesTrendChart;
