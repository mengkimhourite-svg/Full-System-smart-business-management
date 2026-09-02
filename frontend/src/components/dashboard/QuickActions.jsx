import React, { memo, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon.jsx';
import { useChartTheme } from '../../hooks/useChartTheme.js';

const VARIANT_STYLES = {
  primary: {
    gradient: 'from-blue-500/20 to-blue-600/20',
    border: 'border-blue-500/20 hover:border-blue-500/40',
    icon: 'text-blue-400',
    glow: 'hover:shadow-[0_0_20px_rgba(59,130,246,0.15)]',
  },
  success: {
    gradient: 'from-emerald-500/20 to-emerald-600/20',
    border: 'border-emerald-500/20 hover:border-emerald-500/40',
    icon: 'text-emerald-400',
    glow: 'hover:shadow-[0_0_20px_rgba(16,185,129,0.15)]',
  },
  danger: {
    gradient: 'from-rose-500/20 to-rose-600/20',
    border: 'border-rose-500/20 hover:border-rose-500/40',
    icon: 'text-rose-400',
    glow: 'hover:shadow-[0_0_20px_rgba(244,63,94,0.15)]',
  },
  warning: {
    gradient: 'from-amber-500/20 to-amber-600/20',
    border: 'border-amber-500/20 hover:border-amber-500/40',
    icon: 'text-amber-400',
    glow: 'hover:shadow-[0_0_20px_rgba(245,158,11,0.15)]',
  },
  info: {
    gradient: 'from-sky-500/20 to-sky-600/20',
    border: 'border-sky-500/20 hover:border-sky-500/40',
    icon: 'text-sky-400',
    glow: 'hover:shadow-[0_0_20px_rgba(14,165,233,0.15)]',
  },
  neutral: {
    gradient: 'from-slate-500/20 to-slate-600/20',
    border: 'border-slate-500/20 hover:border-slate-500/40',
    icon: 'text-slate-400',
    glow: 'hover:shadow-[0_0_20px_rgba(100,116,139,0.15)]',
  },
};

const QuickActions = memo(function QuickActions({ actions = [] }) {
  const { t } = useTranslation();
  const theme = useChartTheme();

  const handleKeyDown = useCallback((e) => {
    if (e.metaKey || e.ctrlKey) {
      const key = parseInt(e.key);
      if (key >= 1 && key <= actions.length) {
        e.preventDefault();
        actions[key - 1]?.onClick?.();
      }
    }
  }, [actions]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl backdrop-blur-xl p-6 overflow-hidden relative h-full shadow-card"
      style={{ background: 'var(--dash-glass-bg)', border: '1px solid var(--dash-glass-border)' }}
    >
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: 'linear-gradient(to right, transparent, var(--dash-glass-highlight), transparent)', opacity: theme.isDark ? 1 : 0.5 }} />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className={`text-[15px] font-semibold mb-0.5 ${theme.textPrimary}`}>{t('dashboard.quickActions')}</h3>
            <p className={`text-[12px] ${theme.textSecondary}`}>{t('dashboard.frequentlyUsed')}</p>
          </div>
          <div className="flex items-center gap-1 px-2 py-1 rounded-md" style={{ background: 'var(--dash-kbd-bg)', border: '1px solid var(--dash-kbd-border)' }}>
            <span className={`text-[10px] ${theme.textMuted}`}>⌘ +</span>
            <span className={`text-[10px] ${theme.textSecondary}`}>1-{actions.length}</span>
          </div>
        </div>

        {/* Actions grid */}
        <div className="grid grid-cols-2 gap-3">
          {actions.map((action, i) => {
            const style = VARIANT_STYLES[action.variant] || VARIANT_STYLES.primary;
            return (
              <motion.button
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={action.onClick}
                className={`
                  group relative flex flex-col items-center gap-2.5 p-4 rounded-xl
                  bg-gradient-to-br ${style.gradient} border ${style.border}
                  backdrop-blur-sm transition-all duration-300
                  ${style.glow} cursor-pointer
                `}
              >
                {/* Keyboard shortcut badge */}
                <span className={`absolute top-2 right-2 text-[9px] font-medium opacity-0 group-hover:opacity-100 transition-opacity ${theme.textMuted}`}>
                  ⌘{i + 1}
                </span>

                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--dash-icon-bg)' }}>
                  <Icon name={action.icon} size={22} className={style.icon} />
                </div>
                <span className={`text-[12px] font-medium ${theme.textPrimary} opacity-80`}>{action.label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Recent actions hint */}
        <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--dash-glass-border)' }}>
          <p className={`text-[11px] text-center ${theme.textMuted}`}>
            {t('dashboard.pressForCommand', { key: 'Ctrl+K' })}
          </p>
        </div>
      </div>
    </motion.div>
  );
});

export default QuickActions;
