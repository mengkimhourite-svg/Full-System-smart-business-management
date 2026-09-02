import React, { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ComposedChart, Bar, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme.js';

function CustomTooltip({ active, payload, label, theme }) {
  if (!active || !payload?.length) return null;

  const profit = payload.find(p => p.name === 'Profit')?.value || 0;
  const expenses = payload.find(p => p.name === 'Expenses')?.value || 0;
  const margin = payload.find(p => p.name === 'Margin')?.value || 0;
  const net = profit - expenses;

  return (
    <motion.div
      initial={{ opacity: 0, y: 5, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      style={{
        background: theme.tooltipBg,
        backdropFilter: 'blur(24px)',
        border: `1px solid ${theme.tooltipBorder}`,
      }}
      className="rounded-xl px-4 py-3 shadow-2xl min-w-[220px]"
    >
      <div
        className="flex items-center justify-between mb-2 pb-2"
        style={{ borderBottom: `1px solid ${theme.tooltipDivider}` }}
      >
        <p className="text-[11px] font-medium" style={{ color: theme.tooltipMuted }}>{label}</p>
        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${net >= 0 ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'}`}>
          Net: {net >= 0 ? '+' : ''}${Math.abs(net).toLocaleString()}
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[12px]" style={{ color: theme.tooltipMuted }}>Profit</span>
          </div>
          <span className="text-[13px] font-semibold" style={{ color: theme.tooltipText }}>${profit.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span className="text-[12px]" style={{ color: theme.tooltipMuted }}>Expenses</span>
          </div>
          <span className="text-[13px] font-semibold" style={{ color: theme.tooltipText }}>${expenses.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="text-[12px]" style={{ color: theme.tooltipMuted }}>Margin</span>
          </div>
          <span className="text-[13px] font-semibold" style={{ color: theme.tooltipText }}>{margin}%</span>
        </div>
      </div>
    </motion.div>
  );
}

function CustomLegend({ payload, theme }) {
  return (
    <div className="flex items-center justify-center gap-5 mt-3 text-[12px]">
      {payload?.map((entry, i) => (
        <span key={i} className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: entry.color }} />
          <span className={theme.textSecondary}>{entry.value}</span>
        </span>
      ))}
    </div>
  );
}

const ProfitExpenseChart = memo(function ProfitExpenseChart({ data = [], height = 350 }) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const stats = useMemo(() => {
    if (!data.length) return { totalProfit: 0, totalExpenses: 0, avgMargin: 0, netIncome: 0 };
    const totalProfit = data.reduce((a, b) => a + (b.profit || 0), 0);
    const totalExpenses = data.reduce((a, b) => a + (b.expenses || 0), 0);
    const avgMargin = data.reduce((a, b) => a + (b.margin || 0), 0) / data.length;
    const netIncome = totalProfit - totalExpenses;
    return { totalProfit, totalExpenses, avgMargin, netIncome };
  }, [data]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border backdrop-blur-xl p-6 overflow-hidden relative shadow-card"
      style={theme.cardBgStyle}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/[0.03] to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: 'linear-gradient(to right, transparent, var(--dash-glass-highlight), transparent)', opacity: theme.isDark ? 1 : 0.5 }} />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className={`text-[15px] font-semibold mb-0.5 ${theme.textPrimary}`}>{t('dashboard.profitExpenses')}</h3>
            <p className={`text-[12px] ${theme.textSecondary}`}>{t('dashboard.profitExpensesDesc')}</p>
          </div>
          <div className="flex items-center gap-4 text-[12px]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className={theme.textSecondary}>{t('reports.profitLoss.profit')}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className={theme.textSecondary}>{t('reports.profitLoss.expenses')}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className={theme.textSecondary}>{t('reports.profitLoss.margin')}</span>
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="p-2.5 rounded-lg border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[10px] mb-0.5 ${theme.textSecondary}`}>{t('dashboard.totalProfit')}</p>
            <p className="text-[14px] font-bold text-emerald-400">${stats.totalProfit.toLocaleString()}</p>
          </div>
          <div className="p-2.5 rounded-lg border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[10px] mb-0.5 ${theme.textSecondary}`}>{t('reports.overview.totalExpenses')}</p>
            <p className="text-[14px] font-bold text-rose-400">${stats.totalExpenses.toLocaleString()}</p>
          </div>
          <div className="p-2.5 rounded-lg border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[10px] mb-0.5 ${theme.textSecondary}`}>{t('dashboard.avgMargin')}</p>
            <p className="text-[14px] font-bold text-amber-400">{stats.avgMargin.toFixed(1)}%</p>
          </div>
          <div className="p-2.5 rounded-lg border"
            style={theme.cardStatBgStyle}>
            <p className={`text-[10px] mb-0.5 ${theme.textSecondary}`}>{t('reports.overview.netProfit')}</p>
            <p className={`text-[14px] font-bold ${stats.netIncome >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              ${stats.netIncome.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Chart */}
        <div className="relative">
          <ResponsiveContainer width="100%" height={height}>
            <ComposedChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={theme.series.profit} stopOpacity={0.8} />
                  <stop offset="100%" stopColor={theme.series.profitDark} stopOpacity={0.5} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} vertical={false} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: theme.tick, fontSize: 11 }} dy={8} />
              <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: theme.tick, fontSize: 11 }} dx={-8} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: theme.tick, fontSize: 11 }} tickFormatter={(v) => `${v}%`} domain={[0, 100]} />
              <Tooltip content={<CustomTooltip theme={theme} />} cursor={{ fill: theme.cursorFill }} />
              <Legend content={<CustomLegend theme={theme} />} />
              <Bar yAxisId="left" dataKey="profit" name="Profit" fill="url(#profitGradient)" radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Bar yAxisId="left" dataKey="expenses" name="Expenses" fill={theme.series.expenses} radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Line yAxisId="right" type="monotone" dataKey="margin" name="Margin" stroke={theme.series.margin} strokeWidth={2} dot={false} activeDot={{ r: 4, fill: theme.series.margin, stroke: theme.series.marginDark, strokeWidth: 2 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
});

export default ProfitExpenseChart;
