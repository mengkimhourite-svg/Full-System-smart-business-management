import React, { memo, useMemo, useEffect, useState, useRef, useCallback } from 'react';
import { motion, useInView } from 'framer-motion';
import Icon from '../common/Icon.jsx';
import { useChartTheme } from '../../hooks/useChartTheme.js';

function parseNumericValue(value) {
  if (typeof value === 'number') return { prefix: '', num: value, suffix: '' };
  const str = String(value);
  const match = str.match(/^([^0-9]*)([0-9]+(?:\.[0-9]+)?)(.*)$/);
  if (!match) return { prefix: '', num: 0, suffix: str };
  return { prefix: match[1], num: parseFloat(match[2]), suffix: match[3] };
}

function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return Math.round(num).toLocaleString();
  if (num % 1 !== 0) return num.toFixed(1);
  return Math.round(num).toString();
}

const COLOR_MAP = {
  emerald: {
    gradient: 'from-emerald-500 to-emerald-600',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    glow: 'rgba(16,185,129,0.15)',
    sparkline: '#10b981',
    sparklineFill: 'rgba(16,185,129,0.1)',
  },
  sky: {
    gradient: 'from-sky-500 to-sky-600',
    bg: 'bg-sky-500/10',
    text: 'text-sky-400',
    glow: 'rgba(14,165,233,0.15)',
    sparkline: '#0ea5e9',
    sparklineFill: 'rgba(14,165,233,0.1)',
  },
  violet: {
    gradient: 'from-violet-500 to-violet-600',
    bg: 'bg-violet-500/10',
    text: 'text-violet-400',
    glow: 'rgba(139,92,246,0.15)',
    sparkline: '#8b5cf6',
    sparklineFill: 'rgba(139,92,246,0.1)',
  },
  blue: {
    gradient: 'from-blue-500 to-blue-600',
    bg: 'bg-blue-500/10',
    text: 'text-blue-400',
    glow: 'rgba(59,130,246,0.15)',
    sparkline: '#3b82f6',
    sparklineFill: 'rgba(59,130,246,0.1)',
  },
  amber: {
    gradient: 'from-amber-500 to-amber-600',
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    glow: 'rgba(245,158,11,0.15)',
    sparkline: '#f59e0b',
    sparklineFill: 'rgba(245,158,11,0.1)',
  },
  rose: {
    gradient: 'from-rose-500 to-rose-600',
    bg: 'bg-rose-500/10',
    text: 'text-rose-400',
    glow: 'rgba(244,63,94,0.15)',
    sparkline: '#f43f5e',
    sparklineFill: 'rgba(244,63,94,0.1)',
  },
};

const MiniSparkline = memo(function MiniSparkline({ data = [], color = '#3b82f6', width = 60, height = 24 }) {
  if (!data.length) return null;

  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const step = width / (data.length - 1);

  const points = data.map((val, i) => {
    const x = i * step;
    const y = height - ((val - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  const fillPoints = `0,${height} ${points} ${width},${height}`;

  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <linearGradient id={`sparkline-fill-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.2} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon
        points={fillPoints}
        fill={`url(#sparkline-fill-${color.replace('#', '')})`}
      />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
});

const AnimatedCounter = memo(function AnimatedCounter({ target, duration = 1500, prefix = '', suffix = '' }) {
  const [display, setDisplay] = useState('0');
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView || target === 0) {
      if (target === 0) setDisplay('0');
      return;
    }
    const start = performance.now();
    let raf;
    const step = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = eased * target;
      setDisplay(formatNumber(current));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, inView]);

  return <span ref={ref}>{prefix}{display}{suffix}</span>;
});

const AnimatedKpiCard = memo(function AnimatedKpiCard({
  label,
  value,
  icon,
  trend,
  trendVariant = 'neutral',
  hint,
  color = 'blue',
  delay = 0,
  sparklineData,
  comparison,
  previousValue,
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const c = COLOR_MAP[color] || COLOR_MAP.blue;
  const theme = useChartTheme();

  const { prefix, num, suffix } = useMemo(() => parseNumericValue(value), [value]);

  const trendColors = {
    success: 'text-emerald-400',
    danger: 'text-rose-400',
    warning: 'text-amber-400',
    info: 'text-sky-400',
    neutral: 'text-slate-400',
  };

  const trendBg = {
    success: 'bg-emerald-500/10',
    danger: 'bg-rose-500/10',
    warning: 'bg-amber-500/10',
    info: 'bg-sky-500/10',
    neutral: 'bg-slate-500/10',
  };

  const defaultSparkline = useMemo(() => {
    if (sparklineData) return sparklineData;
    const base = num || 100;
    return Array.from({ length: 12 }, (_, i) => {
      const trend = 1 + (i * 0.05);
      const noise = 1 + (Math.sin(i * 0.8) * 0.1);
      return Math.round(base * trend * noise);
    });
  }, [num, sparklineData]);

  const comparisonPercent = useMemo(() => {
    if (comparison !== undefined) return comparison;
    if (previousValue && num) {
      return Math.round(((num - previousValue) / previousValue) * 100);
    }
    return null;
  }, [comparison, previousValue, num]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className="group relative overflow-hidden rounded-2xl backdrop-blur-xl p-5 cursor-default shadow-card hover:shadow-card-hover transition-all duration-300"
      style={{ background: 'var(--dash-glass-bg)', border: '1px solid var(--dash-glass-border)', willChange: 'transform' }}
    >
      {/* Mouse-following glow */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ background: `radial-gradient(400px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), ${c.glow}, transparent 60%)` }}
      />

      {/* Top edge highlight */}
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: 'linear-gradient(to right, transparent, var(--dash-glass-highlight), transparent)', opacity: theme.isDark ? 1 : 0.5 }} />

      <div className="relative flex items-start justify-between gap-3 mb-4">
        <div className="flex-1 min-w-0">
          <p className={`text-[13px] font-medium truncate mb-1 ${theme.textSecondary}`}>{label}</p>
          <div className={`text-[26px] font-bold tracking-tight leading-none ${theme.textPrimary}`}>
            <AnimatedCounter target={num} prefix={prefix} suffix={suffix} />
          </div>
        </div>
        <div className={`flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br ${c.gradient} flex items-center justify-center shadow-lg`}>
          <Icon name={icon} size={20} style={{ color: 'var(--color-text-inverse)' }} />
        </div>
      </div>

      {/* Sparkline and trend section */}
      <div className="relative flex items-center justify-between gap-2 pt-3" style={{ borderTop: '1px solid var(--dash-glass-border)' }}>
        <div className="flex items-center gap-2">
          {trend && (
            <span className={`inline-flex items-center gap-1 text-[12px] font-semibold px-2 py-0.5 rounded-full ${trendColors[trendVariant] || trendColors.neutral} ${trendBg[trendVariant] || trendBg.neutral}`}>
              {trendVariant === 'success' && <span className="text-[10px]">↑</span>}
              {trendVariant === 'danger' && <span className="text-[10px]">↓</span>}
              {trend}
            </span>
          )}
          {hint && <span className={`text-[12px] ${theme.textMuted}`}>{hint}</span>}
        </div>

        {/* Mini sparkline */}
        <div className="flex-shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
          <MiniSparkline
            data={defaultSparkline}
            color={c.sparkline}
            width={60}
            height={24}
          />
        </div>
      </div>

      {/* Comparison indicator */}
      {comparisonPercent !== null && (
        <div className="absolute top-4 right-14 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${comparisonPercent >= 0 ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'}`}>
            {comparisonPercent >= 0 ? '+' : ''}{comparisonPercent}% vs prev
          </div>
        </div>
      )}
    </motion.div>
  );
});

export default AnimatedKpiCard;
export { MiniSparkline };
