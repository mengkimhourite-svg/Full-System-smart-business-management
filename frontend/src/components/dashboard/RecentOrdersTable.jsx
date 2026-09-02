import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon.jsx';
import { useChartTheme } from '../../hooks/useChartTheme.js';

const STATUS_STYLES = {
  completed: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400', border: 'border-emerald-500/20' },
  pending: { bg: 'bg-amber-500/10', text: 'text-amber-400', dot: 'bg-amber-400', border: 'border-amber-500/20' },
  cancelled: { bg: 'bg-rose-500/10', text: 'text-rose-400', dot: 'bg-rose-400', border: 'border-rose-500/20' },
  processing: { bg: 'bg-blue-500/10', text: 'text-blue-400', dot: 'bg-blue-400', border: 'border-blue-500/20' },
};

function StatusBadge({ status }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${s.bg} ${s.text} border ${s.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {status?.charAt(0)?.toUpperCase() + status?.slice(1)}
    </span>
  );
}

const RecentOrdersTable = memo(function RecentOrdersTable({ orders = [], onViewOrder }) {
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
      <div className="absolute inset-0 bg-gradient-to-br from-sky-500/[0.02] to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: 'linear-gradient(to right, transparent, var(--dash-glass-highlight), transparent)', opacity: theme.isDark ? 1 : 0.5 }} />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className={`text-[15px] font-semibold mb-0.5 ${theme.textPrimary}`}>{t('dashboard.recentOrders.title')}</h3>
            <p className={`text-[12px] ${theme.textSecondary}`}>{orders.length} orders this period</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-sky-500/10 flex items-center justify-center">
            <Icon name="cart" size={16} className="text-sky-400" />
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3" style={{ background: 'var(--dash-icon-bg)' }}>
              <Icon name="cart" size={24} className={theme.textMuted} />
            </div>
            <p className={`text-[13px] ${theme.textSecondary}`}>{t('dashboard.recentOrders.emptyTitle')}</p>
            <p className={`text-[11px] mt-1 ${theme.textMuted}`}>{t('dashboard.recentOrders.emptyDesc')}</p>
          </div>
        ) : (
          <div className="space-y-1">
            {orders.slice(0, 5).map((order, i) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className={`group/order flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${theme.hoverBg}`}
              >
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors" style={{ background: 'var(--dash-icon-bg)' }}>
                  <Icon name="cart" size={16} className={theme.textSecondary} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className={`text-[13px] font-medium truncate ${theme.textPrimary}`}>{order.id}</p>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className={`text-[11px] truncate mt-0.5 ${theme.textMuted}`}>{order.customer}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={`text-[13px] font-semibold ${theme.textPrimary}`}>${order.total?.toLocaleString()}</p>
                  {order.date && (
                    <p className={`text-[10px] mt-0.5 ${theme.textMuted}`}>{order.date}</p>
                  )}
                </div>
                {onViewOrder && (
                  <button
                    onClick={() => onViewOrder(order.id)}
                    className="opacity-0 group-hover/order:opacity-100 transition-all w-7 h-7 rounded-lg hover:bg-blue-500/20 flex items-center justify-center flex-shrink-0"
                    style={{ background: 'var(--dash-icon-bg)' }}
                  >
                    <Icon name="eye" size={14} className={`group-hover/order:text-blue-400 ${theme.textSecondary}`} />
                  </button>
                )}
              </motion.div>
            ))}
          </div>
        )}

        {/* View all link */}
        {orders.length > 5 && (
          <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--dash-glass-border)' }}>
            <button className="w-full text-center text-[12px] font-medium text-blue-400 hover:text-blue-300 transition-colors">
              View all {orders.length} orders →
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
});

export default RecentOrdersTable;
