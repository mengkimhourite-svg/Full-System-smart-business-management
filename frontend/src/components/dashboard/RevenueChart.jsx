import React, { memo, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Brush } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme.js';
import Icon from '../common/Icon.jsx';

const TIME_RANGES = [
  { key: '7d', label: '7D', short: '7D' },
  { key: '30d', label: '30D', short: '30D' },
  { key: '90d', label: '90D', short: '90D' },
  { key: '1y', label: '1Y', short: '1Y' },
];

function CustomTooltip({ active, payload, label, theme }) {
  if (!active || !payload?.length) return null;

  const total = payload.reduce((sum, entry) => sum + (entry.value || 0), 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 5, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      style={{
        background: theme.tooltipBg,
        backdropFilter: 'blur(24px)',
        border: `1px solid ${theme.tooltipBorder}`,
      }}
      className="rounded-xl px-4 py-3 shadow-2xl min-w-[180px]"
    >
      <div
        className="flex items-center justify-between mb-2 pb-2"
        style={{ borderBottom: `1px solid ${theme.tooltipDivider}` }}
      >
        <p className="text-[11px] font-medium" style={{ color: theme.tooltipMuted }}>{label}</p>
        <p className="text-[11px]" style={{ color: theme.tooltipMuted }}>{payload.length} series</p>
      </div>

      {payload.map((entry, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
            <span className="text-[12px]" style={{ color: theme.tooltipMuted }}>{entry.name}</span>
          </div>
          <span className="text-[13px] font-semibold" style={{ color: theme.tooltipText }}>${entry.value?.toLocaleString()}</span>
        </div>
      ))}

      <div
        className="flex items-center justify-between mt-2 pt-2"
        style={{ borderTop: `1px solid ${theme.tooltipDivider}` }}
      >
        <span className="text-[11px]" style={{ color: theme.tooltipMuted }}>Total</span>
        <span className="text-[13px] font-bold" style={{ color: theme.tooltipText }}>${total.toLocaleString()}</span>
      </div>
    </motion.div>
  );
}

const RevenueChart = memo(function RevenueChart({ data = [], height = 380 }) {
  const { t } = useTranslation();
  const theme = useChartTheme();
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
      className="rounded-2xl border backdrop-blur-xl p-6 overflow-hidden relative shadow-card"
      style={theme.cardBgStyle}
    >
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/[0.03] to-transparent pointer-events-none" />

      {/* Top edge highlight */}
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: 'linear-gradient(to right, transparent, var(--dash-glass-highlight), transparent)', opacity: theme.isDark ? 1 : 0.5 }} />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className={`text-[15px] font-semibold mb-0.5 ${theme.textPrimary}`}>{t('dashboard.revenueOverview')}</h3>
            <p className={`text-[12px] ${theme.textSecondary}`}>{t('dashboard.revenueDescription')}</p>
          </div>

          <div className="flex items-center gap-4">
            {/* Time range selector */}
            <div className="flex items-center gap-1 p-1 rounded-md border"
              style={theme.kbdBgStyle}>
              {TIME_RANGES.map((range) => (
                <button
                  key={range.key}
                  onClick={() => setTimeRange(range.key)}
                  className={`
                    px-3 py-1.5 rounded-md text-[11px] font-medium transition-all duration-200
                    ${timeRange === range.key
                      ? 'bg-blue-500/20 text-blue-400 shadow-sm'
                      : `${theme.textSecondary} ${theme.hoverBg}`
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
                <span className={theme.textSecondary}>{t('common.revenue')}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 opacity-60" />
                <span className={theme.textSecondary}>{t('common.forecast')}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="p-3 rounded-xl border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[11px] mb-1 ${theme.textSecondary}`}>{t('dashboard.totalRevenue')}</p>
            <p className={`text-[16px] font-bold ${theme.textPrimary}`}>${stats.total.toLocaleString()}</p>
          </div>
          <div className="p-3 rounded-xl border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[11px] mb-1 ${theme.textSecondary}`}>{t('dashboard.monthlyAverage')}</p>
            <p className={`text-[16px] font-bold ${theme.textPrimary}`}>${Math.round(stats.avg).toLocaleString()}</p>
          </div>
          <div className="p-3 rounded-xl border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[11px] mb-1 ${theme.textSecondary}`}>{t('dashboard.peakRevenue')}</p>
            <p className={`text-[16px] font-bold ${theme.textPrimary}`}>${stats.max.toLocaleString()}</p>
          </div>
          <div className="p-3 rounded-xl border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[11px] mb-1 ${theme.textSecondary}`}>{t('common.growth')}</p>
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
                  <stop offset="0%" stopColor={theme.series.revenue} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={theme.series.revenue} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="forecastGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={theme.series.forecast} stopOpacity={0.15} />
                  <stop offset="100%" stopColor={theme.series.forecast} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} vertical={false} />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: theme.tick, fontSize: 11 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: theme.tick, fontSize: 11 }}
                dx={-8}
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip content={<CustomTooltip theme={theme} />} cursor={{ stroke: theme.cursor, strokeWidth: 1 }} />
              <Area
                type="monotone"
                dataKey="forecast"
                name="Forecast"
                stroke={theme.series.forecast}
                strokeWidth={2}
                strokeDasharray="6 4"
                fill="url(#forecastGradient)"
                dot={false}
                activeDot={{ r: 4, fill: theme.series.forecast, stroke: theme.series.forecastDark, strokeWidth: 2 }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke={theme.series.revenue}
                strokeWidth={2.5}
                fill="url(#revenueGradient)"
                dot={false}
                activeDot={{ r: 5, fill: theme.series.revenue, stroke: theme.series.revenueDark, strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
});

export default RevenueChart;
