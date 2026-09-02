import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon.jsx';
import { useChartTheme } from '../../hooks/useChartTheme.js';

const TYPE_CONFIG = {
  sale: { icon: 'sales', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', label: 'Sale' },
  order: { icon: 'cart', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20', label: 'Order' },
  product: { icon: 'products', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20', label: 'Product' },
  customer: { icon: 'customers', color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20', label: 'Customer' },
  system: { icon: 'settings', color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/20', label: 'System' },
};

const ActivityTimeline = memo(function ActivityTimeline({ activities = [] }) {
  const { t } = useTranslation();
  const theme = useChartTheme();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl backdrop-blur-xl p-6 overflow-hidden relative shadow-card"
      style={{ background: 'var(--dash-glass-bg)', border: '1px solid var(--dash-glass-border)' }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/[0.02] to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: 'linear-gradient(to right, transparent, var(--dash-glass-highlight), transparent)', opacity: theme.isDark ? 1 : 0.5 }} />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className={`text-[15px] font-semibold mb-0.5 ${theme.textPrimary}`}>{t('dashboard.activityTimeline')}</h3>
            <p className={`text-[12px] ${theme.textSecondary}`}>{t('dashboard.recentActivity')}</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
            <Icon name="dashboard" size={16} className="text-blue-400" />
          </div>
        </div>

        {activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3" style={{ background: 'var(--dash-icon-bg)' }}>
              <Icon name="dashboard" size={24} className={theme.textMuted} />
            </div>
            <p className={`text-[13px] ${theme.textSecondary}`}>{t('dashboard.noActivity')}</p>
            <p className={`text-[11px] mt-1 ${theme.textMuted}`}>{t('dashboard.activityAppears')}</p>
          </div>
        ) : (
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-[19px] top-4 bottom-4 w-px" style={{ background: 'linear-gradient(to bottom, var(--dash-timeline-line), var(--dash-timeline-line-fade), transparent)' }} />

            <div className="space-y-1">
              {activities.map((activity, i) => {
                const config = TYPE_CONFIG[activity.type] || TYPE_CONFIG.system;
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.06 }}
                    className={`group/activity flex items-start gap-3 p-2 rounded-xl transition-all duration-200 ${theme.hoverBg}`}
                  >
                    <div className={`
                      relative z-10 w-10 h-10 rounded-xl ${config.bg} border ${config.border}
                      flex items-center justify-center flex-shrink-0
                      group-hover/activity:scale-110 transition-transform duration-200
                    `}>
                      <Icon name={config.icon} size={16} className={config.color} />
                    </div>

                    <div className="flex-1 min-w-0 pt-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${config.bg} ${config.color}`}>
                          {config.label}
                        </span>
                      </div>
                      <p className={`text-[13px] leading-snug ${theme.textPrimary}`}>{activity.message}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[11px] ${theme.textMuted}`}>{activity.time}</span>
                        <span className={`text-[10px] ${theme.textMuted}`}>·</span>
                        <span className={`text-[11px] ${theme.textMuted}`}>{activity.user}</span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* View all link */}
        {activities.length > 5 && (
          <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--dash-glass-border)' }}>
            <button className="w-full text-center text-[12px] font-medium text-blue-400 hover:text-blue-300 transition-colors">
              View all activity →
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
});

export default ActivityTimeline;
