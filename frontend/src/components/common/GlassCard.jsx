import React, { memo, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';

const VARIANTS = {
  default: {
    bg: 'bg-white/[0.03]',
    border: 'border-white/[0.06]',
    glow: 'rgba(255,255,255,0.03)',
  },
  primary: {
    bg: 'bg-blue-500/[0.03]',
    border: 'border-blue-500/[0.08]',
    glow: 'rgba(59,130,246,0.08)',
  },
  success: {
    bg: 'bg-emerald-500/[0.03]',
    border: 'border-emerald-500/[0.08]',
    glow: 'rgba(16,185,129,0.08)',
  },
  warning: {
    bg: 'bg-amber-500/[0.03]',
    border: 'border-amber-500/[0.08]',
    glow: 'rgba(245,158,11,0.08)',
  },
  danger: {
    bg: 'bg-rose-500/[0.03]',
    border: 'border-rose-500/[0.08]',
    glow: 'rgba(244,63,94,0.08)',
  },
  info: {
    bg: 'bg-cyan-500/[0.03]',
    border: 'border-cyan-500/[0.08]',
    glow: 'rgba(6,182,212,0.08)',
  },
  violet: {
    bg: 'bg-violet-500/[0.03]',
    border: 'border-violet-500/[0.08]',
    glow: 'rgba(139,92,246,0.08)',
  },
};

const SIZES = {
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
  xl: 'p-8',
};

const GlassCard = memo(function GlassCard({
  children,
  variant = 'default',
  size = 'md',
  hover = true,
  glow = true,
  className = '',
  header,
  footer,
  noPadding = false,
  ...props
}) {
  const cardRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(null);

  const v = VARIANTS[variant] || VARIANTS.default;
  const s = SIZES[size] || SIZES.md;

  const handleMouseMove = useCallback((e) => {
    if (!cardRef.current || !glow) return;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    rafRef.current = requestAnimationFrame(() => {
      const rect = cardRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      mouseRef.current = { x, y };

      cardRef.current.style.setProperty('--mouse-x', `${x}px`);
      cardRef.current.style.setProperty('--mouse-y', `${y}px`);
    });
  }, [glow]);

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      whileHover={hover ? { y: -2, transition: { duration: 0.2 } } : undefined}
      onMouseMove={handleMouseMove}
      className={`
        group relative overflow-hidden rounded-2xl
        border ${v.border} ${v.bg}
        backdrop-blur-xl
        shadow-card
        ${hover ? 'hover:shadow-card-hover hover:border-white/[0.1] transition-all duration-300' : ''}
        ${noPadding ? '' : s}
        ${className}
      `}
      {...props}
    >
      {/* Multi-layer glass effect */}
      <div className="absolute inset-0 rounded-2xl pointer-events-none">
        {/* Top edge highlight */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

        {/* Inner glow */}
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{
            background: `radial-gradient(600px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), ${v.glow}, transparent 40%)`,
          }}
        />

        {/* Subtle gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] via-transparent to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-10">
        {header && (
          <div className="mb-4 pb-3 border-b border-white/[0.06]">
            {header}
          </div>
        )}
        {children}
        {footer && (
          <div className="mt-4 pt-3 border-t border-white/[0.06]">
            {footer}
          </div>
        )}
      </div>
    </motion.div>
  );
});

export default GlassCard;

// Named exports for specific use cases
export const MetricCard = memo(function MetricCard({
  label,
  value,
  change,
  changeType = 'neutral',
  icon,
  iconColor = 'blue',
  sparkline,
  className = '',
}) {
  const iconColors = {
    blue: 'from-blue-500 to-blue-600',
    emerald: 'from-emerald-500 to-emerald-600',
    violet: 'from-violet-500 to-violet-600',
    amber: 'from-amber-500 to-amber-600',
    rose: 'from-rose-500 to-rose-600',
    cyan: 'from-cyan-500 to-cyan-600',
  };

  const changeColors = {
    positive: 'text-emerald-400 bg-emerald-500/10',
    negative: 'text-rose-400 bg-rose-500/10',
    neutral: 'text-slate-400 bg-slate-500/10',
  };

  return (
    <GlassCard variant="default" size="md" className={className}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-medium text-slate-400 truncate mb-1">{label}</p>
          <p className="text-[26px] font-bold text-white tracking-tight leading-none">{value}</p>
        </div>
        {icon && (
          <div className={`flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br ${iconColors[iconColor] || iconColors.blue} flex items-center justify-center shadow-lg`}>
            {icon}
          </div>
        )}
      </div>

      {(change !== undefined || sparkline) && (
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.06]">
          {change !== undefined && (
            <span className={`inline-flex items-center gap-1 text-[12px] font-semibold px-2 py-0.5 rounded-full ${changeColors[changeType] || changeColors.neutral}`}>
              {changeType === 'positive' && <span className="text-[10px]">↑</span>}
              {changeType === 'negative' && <span className="text-[10px]">↓</span>}
              {change}
            </span>
          )}
          {sparkline && (
            <div className="flex-1 flex justify-end">
              {sparkline}
            </div>
          )}
        </div>
      )}
    </GlassCard>
  );
});

export const GlassPanel = memo(function GlassPanel({
  children,
  className = '',
  ...props
}) {
  return (
    <div
      className={`
        rounded-2xl border border-white/[0.06] bg-white/[0.03]
        backdrop-blur-xl overflow-hidden relative
        ${className}
      `}
      {...props}
    >
      {/* Top edge highlight */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent pointer-events-none" />

      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
});
