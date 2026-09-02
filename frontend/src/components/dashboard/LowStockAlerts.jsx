import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon.jsx';
import { useChartTheme } from '../../hooks/useChartTheme.js';

const LowStockAlerts = memo(function LowStockAlerts({ items = [] }) {
  const { t } = useTranslation();
  const theme = useChartTheme();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl backdrop-blur-xl p-6 overflow-hidden relative h-full shadow-card"
      style={{ background: 'var(--dash-glass-bg)', border: '1px solid var(--dash-glass-border)' }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-rose-500/[0.02] to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: 'linear-gradient(to right, transparent, var(--dash-glass-highlight), transparent)', opacity: theme.isDark ? 1 : 0.5 }} />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className={`text-[15px] font-semibold mb-0.5 ${theme.textPrimary}`}>{t('dashboard.lowStock.title')}</h3>
            <p className={`text-[12px] ${theme.textSecondary}`}>{t('dashboard.lowStock.description', { count: items.length })}</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center">
            <Icon name="alert" size={16} className="text-rose-400" />
          </div>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-3">
              <Icon name="check" size={24} className="text-emerald-400" />
            </div>
            <p className={`text-[13px] ${theme.textSecondary}`}>{t('dashboard.lowStock.emptyTitle')}</p>
            <p className={`text-[11px] mt-1 ${theme.textMuted}`}>{t('dashboard.lowStock.emptyDesc')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {items.slice(0, 5).map((item, i) => {
              const isCritical = item.current === 0 || item.status === 'out_of_stock';
              return (
                <motion.div
                  key={item.sku || i}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                  className={`
                    group/alert flex items-center gap-3 p-3 rounded-xl border transition-all duration-200
                    ${isCritical
                      ? 'bg-rose-500/5 border-rose-500/10 hover:bg-rose-500/8 hover:border-rose-500/20'
                      : 'bg-amber-500/5 border-amber-500/10 hover:bg-amber-500/8 hover:border-amber-500/20'
                    }
                  `}
                >
                  <div className={`
                    relative w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0
                    ${isCritical ? 'bg-rose-500/20' : 'bg-amber-500/20'}
                  `}>
                    <Icon name="inventory" size={16} className={isCritical ? 'text-rose-400' : 'text-amber-400'} />
                    {isCritical && (
                      <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`text-[13px] font-medium truncate ${theme.textPrimary}`}>{item.name}</p>
                      {isCritical && (
                        <span className="text-[9px] font-bold text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded">
                          {t('common.status.error')}
                        </span>
                      )}
                    </div>
                    <p className={`text-[11px] mt-0.5 ${theme.textMuted}`}>{item.sku}</p>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <p className={`text-[15px] font-bold ${isCritical ? 'text-rose-400' : 'text-amber-400'}`}>
                      {item.current}
                    </p>
                    <p className={`text-[10px] uppercase font-medium ${isCritical ? 'text-rose-400' : 'text-amber-400'}`}>
                      {isCritical ? t('dashboard.lowStock.outOfStock') : t('dashboard.lowStock.lowStock')}
                    </p>
                  </div>

                  {/* Action button on hover */}
                  <button
                    className="opacity-0 group-hover/alert:opacity-100 transition-all w-7 h-7 rounded-lg hover:brightness-150 flex items-center justify-center flex-shrink-0"
                    style={{ background: 'var(--dash-icon-bg)' }}
                  >
                    <Icon name="eye" size={14} className={theme.textSecondary} />
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* View all link */}
        {items.length > 5 && (
          <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--dash-glass-border)' }}>
            <button className="w-full text-center text-[12px] font-medium text-rose-400 hover:text-rose-300 transition-colors">
              View all {items.length} alerts →
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
});

export default LowStockAlerts;
