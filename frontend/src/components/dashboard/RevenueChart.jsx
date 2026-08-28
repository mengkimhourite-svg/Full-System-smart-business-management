import React, { memo, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Brush } from 'recharts';
import Icon from '../common/Icon.jsx';

const TIME_RANGES = [
  { key: '7d', label: '7D', short: '7D' },
  { key: '30d', label: '30D', short: '30D' },
  { key: '90d', label: '90D', short: '90D' },
  { key: '1y', label: '1Y', short: '1Y' },
];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const total = payload.reduce((sum, entry) => sum + (entry.value || 0), 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 5, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="rounded-xl border border-white/10 bg-[#0d1526]/95 backdrop-blur-xl px-4 py-3 shadow-2xl min-w-[180px]"
    >
      <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/10">
        <p className="text-[11px] text-slate-400 font-medium">{label}</p>
        <p className="text-[11px] text-slate-500">{payload.length} series</p>
      </div>

      {payload.map((entry, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
            <span className="text-[12px] text-slate-300">{entry.name}</span>
          </div>
          <span className="text-[13px] font-semibold text-white">${entry.value?.toLocaleString()}</span>
        </div>
      ))}

      <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/10">
        <span className="text-[11px] text-slate-400">Total</span>
        <span className="text-[13px] font-bold text-white">${total.toLocaleString()}</span>
      </div>
    </motion.div>
  );
}

const RevenueChart = memo(function RevenueChart({ data = [], height = 380 }) {
  const { t } = useTranslation();
  const [timeRange, setTimeRange] = useState('1y');
  const [showBrush, setShowBrush] = useState(false);

  const filteredData = useMemo(() => {
    if (timeRange === '7d') return data.slice(-7);
    if (timeRange === '30d') return data.slice(-30);
    if (timeRange === '90d') return data.slice(-90);
    return data;
  }, [data, timeRange]);

  const stats = useMemo(() => {
    if (!filteredData.length) return { total: 0, avg: 0, max: 0, growth: 0 };
    const revenues = filteredData.map(d => d.revenue || 0);
    const total = revenues.reduce((a, b) => a + b, 0);
    const avg = total / revenues.length;
    const max = Math.max(...revenues);
    const first = revenues[0] || 1;
    const last = revenues[revenues.length - 1];
    const growth = ((last - first) / first) * 100;
    return { total, avg, max, growth };
  }, [filteredData]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-xl p-6 overflow-hidden relative shadow-card"
    >
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/[0.03] to-transparent pointer-events-none" />

      {/* Top edge highlight */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-[15px] font-semibold text-white mb-0.5">{t('dashboard.revenueOverview')}</h3>
            <p className="text-[12px] text-slate-400">{t('dashboard.revenueDescription')}</p>
          </div>

          <div className="flex items-center gap-4">
            {/* Time range selector */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.03] border border-white/[0.06]">
              {TIME_RANGES.map((range) => (
                <button
                  key={range.key}
                  onClick={() => setTimeRange(range.key)}
                  className={`
                    px-3 py-1.5 rounded-md text-[11px] font-medium transition-all duration-200
                    ${timeRange === range.key
                      ? 'bg-blue-500/20 text-blue-400 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                    }
                  `}
                >
                  {range.short}
                </button>
              ))}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-4 text-[12px]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                <span className="text-slate-400">{t('common.revenue')}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 opacity-60" />
                <span className="text-slate-400">{t('common.forecast')}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[11px] text-slate-400 mb-1">{t('dashboard.totalRevenue')}</p>
            <p className="text-[16px] font-bold text-white">${stats.total.toLocaleString()}</p>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[11px] text-slate-400 mb-1">{t('dashboard.monthlyAverage')}</p>
            <p className="text-[16px] font-bold text-white">${Math.round(stats.avg).toLocaleString()}</p>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[11px] text-slate-400 mb-1">{t('dashboard.peakRevenue')}</p>
            <p className="text-[16px] font-bold text-white">${stats.max.toLocaleString()}</p>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <p className="text-[11px] text-slate-400 mb-1">{t('common.growth')}</p>
            <p className={`text-[16px] font-bold ${stats.growth >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {stats.growth >= 0 ? '+' : ''}{stats.growth.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Chart */}
        <div className="relative">
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={filteredData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="forecastGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 11 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 11 }}
                dx={-8}
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.06)', strokeWidth: 1 }} />
              <Area
                type="monotone"
                dataKey="forecast"
                name="Forecast"
                stroke="#06b6d4"
                strokeWidth={2}
                strokeDasharray="6 4"
                fill="url(#forecastGradient)"
                dot={false}
                activeDot={{ r: 4, fill: '#06b6d4', stroke: '#0891b2', strokeWidth: 2 }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#3b82f6"
                strokeWidth={2.5}
                fill="url(#revenueGradient)"
                dot={false}
                activeDot={{ r: 5, fill: '#3b82f6', stroke: '#1e40af', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
});

export default RevenueChart;
