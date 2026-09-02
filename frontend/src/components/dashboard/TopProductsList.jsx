import React, { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon.jsx';
import { useChartTheme } from '../../hooks/useChartTheme.js';

const RANK_STYLES = [
  { color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20', medal: '🥇' },
  { color: 'text-slate-300', bg: 'bg-slate-300/10', border: 'border-slate-300/20', medal: '🥈' },
  { color: 'text-amber-600', bg: 'bg-amber-600/10', border: 'border-amber-600/20', medal: '🥉' },
];

const TopProductsList = memo(function TopProductsList({ products = [] }) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const maxRevenue = useMemo(() => Math.max(1, ...products.map((p) => p.revenue || 0)), [products]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl backdrop-blur-xl p-6 overflow-hidden relative h-full shadow-card"
      style={{ background: 'var(--dash-glass-bg)', border: '1px solid var(--dash-glass-border)' }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/[0.02] to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: 'linear-gradient(to right, transparent, var(--dash-glass-highlight), transparent)', opacity: theme.isDark ? 1 : 0.5 }} />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className={`text-[15px] font-semibold mb-0.5 ${theme.textPrimary}`}>{t('dashboard.topProducts.title')}</h3>
            <p className={`text-[12px] ${theme.textSecondary}`}>{t('dashboard.topProducts.description')}</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
            <Icon name="products" size={16} className="text-amber-400" />
          </div>
        </div>

        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3" style={{ background: 'var(--dash-icon-bg)' }}>
              <Icon name="products" size={24} className={theme.textMuted} />
            </div>
            <p className={`text-[13px] ${theme.textSecondary}`}>{t('dashboard.topProducts.emptyTitle')}</p>
            <p className={`text-[11px] mt-1 ${theme.textMuted}`}>{t('dashboard.topProducts.emptyDesc')}</p>
          </div>
        ) : (
          <div className="space-y-1">
            {products.slice(0, 5).map((product, i) => {
              const pct = maxRevenue > 0 ? ((product.revenue || 0) / maxRevenue) * 100 : 0;
              const rankStyle = RANK_STYLES[i] || null;
              return (
                <motion.div
                  key={product.sku || i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                  className={`group/product p-3 rounded-xl transition-all duration-200 ${theme.hoverBg}`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    {/* Rank badge */}
                    <div
                      className={`
                        w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-bold
                        ${rankStyle ? `${rankStyle.color} ${rankStyle.bg} border ${rankStyle.border}` : `${theme.textMuted}`}
                      `}
                      style={rankStyle ? {} : { background: 'var(--dash-icon-bg)', border: '1px solid var(--dash-glass-border)' }}
                    >
                      {rankStyle ? rankStyle.medal : i + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className={`text-[13px] font-medium truncate group-hover/product:text-blue-400 transition-colors ${theme.textPrimary}`}>
                        {product.name}
                      </p>
                      <p className={`text-[11px] ${theme.textMuted}`}>
                        {product.sku} · {product.sold} sold
                      </p>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <p className={`text-[13px] font-semibold ${theme.textPrimary}`}>${product.revenue?.toLocaleString()}</p>
                      {product.growth !== undefined && (
                        <p className={`text-[10px] font-medium ${product.growth >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {product.growth >= 0 ? '+' : ''}{product.growth}%
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="ml-10 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--dash-progress-bg)' }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, delay: 0.2 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                      className={`h-full rounded-full ${i === 0 ? 'bg-gradient-to-r from-amber-500 to-amber-400' : i === 1 ? 'bg-gradient-to-r from-slate-400 to-slate-300' : i === 2 ? 'bg-gradient-to-r from-amber-600 to-amber-500' : 'bg-gradient-to-r from-blue-500 to-blue-400'}`}
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* View all link */}
        {products.length > 5 && (
          <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--dash-glass-border)' }}>
            <button className="w-full text-center text-[12px] font-medium text-amber-400 hover:text-amber-300 transition-colors">
              View all {products.length} products →
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
});

export default TopProductsList;
