import { useState, useEffect, useCallback } from 'react';

/**
 * Returns theme-aware color values for Recharts components.
 *
 * Reads `data-theme` from <html> and listens for attribute changes
 * so charts re-render instantly when the user toggles dark/light mode.
 *
 * Uses CSS custom properties from design-tokens.css as the single source
 * of truth for all colors. Falls back to computed values when CSS vars
 * are not available (e.g. SSR).
 */
function cssVar(name, fallback) {
  if (typeof document === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return val || fallback;
}

export function useChartTheme() {
  const readTheme = useCallback(() => {
    if (typeof document === 'undefined') return 'light';
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }, []);

  const [theme, setTheme] = useState(readTheme);
  const [, setTick] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'data-theme') {
          setTheme(readTheme());
          setTick((t) => t + 1);
        }
      }
    });
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, [readTheme]);

  const isDark = theme === 'dark';

  return {
    isDark,
    theme,

    grid: cssVar('--dash-grid-stroke', isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)'),
    tick: cssVar('--dash-axis-tick', isDark ? '#94A3B8' : '#64748b'),
    cursor: cssVar('--dash-cursor-stroke', isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'),
    cursorFill: cssVar('--dash-hover-bg', isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)'),

    tooltipBg: cssVar('--dash-tooltip-bg', isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)'),
    tooltipBorder: cssVar('--dash-tooltip-border', isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'),
    tooltipText: cssVar('--dash-text-primary', isDark ? '#F8FAFC' : '#0F172A'),
    tooltipMuted: cssVar('--dash-text-secondary', isDark ? '#94A3B8' : '#64748b'),
    tooltipDivider: cssVar('--dash-tooltip-border', isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'),

    cardBg: 'rounded-2xl border backdrop-blur-xl',
    cardBgStyle: {
      background: cssVar('--dash-glass-bg', isDark ? 'rgba(15, 23, 42, 0.6)' : 'rgba(255, 255, 255, 0.8)'),
      borderColor: cssVar('--dash-glass-border', isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'),
    },
    cardStatBg: 'rounded-lg border',
    cardStatBgStyle: {
      background: cssVar('--dash-stat-bg', isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)'),
      borderColor: cssVar('--dash-stat-border', isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)'),
    },

    textPrimary: isDark ? 'text-[var(--dash-text-primary)]' : 'text-[var(--dash-text-primary)]',
    textSecondary: isDark ? 'text-[var(--dash-text-secondary)]' : 'text-[var(--dash-text-secondary)]',
    textMuted: isDark ? 'text-[var(--dash-text-muted)]' : 'text-[var(--dash-text-muted)]',

    hoverBg: isDark ? 'hover:bg-[rgba(255,255,255,0.05)]' : 'hover:bg-[rgba(0,0,0,0.05)]',
    kbdBg: 'rounded-md border',
    kbdBgStyle: {
      background: cssVar('--dash-kbd-bg', isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)'),
      borderColor: cssVar('--dash-kbd-border', isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'),
    },

    // Chart series colors — central source for SVG gradients/strokes
    series: {
      revenue: '#3b82f6',
      revenueDark: '#60a5fa',
      forecast: '#06b6d4',
      forecastDark: '#22d3ee',
      sales: '#8b5cf6',
      salesDark: '#a78bfa',
      salesHover: '#a78bfa',
      salesHoverDark: '#c4b5fd',
      trend: '#f59e0b',
      trendDark: '#fbbf24',
      profit: '#22c55e',
      profitDark: '#4ade80',
      expenses: 'rgba(239,68,68,0.6)',
      expensesDark: 'rgba(248,113,113,0.6)',
      margin: '#f59e0b',
      marginDark: '#fbbf24',
      customers: '#6366f1',
      customersDark: '#818cf8',
      customersStroke: '#4338ca',
      customersStrokeDark: '#6366f1',
      newCustomers: '#06b6d4',
      newCustomersDark: '#22d3ee',
      newCustomersStroke: '#0891b2',
      newCustomersStrokeDark: '#06b6d4',
      bar: '#8b5cf6',
      barDark: '#a78bfa',
      barHover: '#a78bfa',
      barHoverDark: '#c4b5fd',
    },

    // Status colors for health rings, confidence bars, etc.
    status: {
      success: '#22c55e',
      successDark: '#4ade80',
      successGlow: 'rgba(34,197,94,0.3)',
      successGlowDark: 'rgba(74,222,128,0.3)',
      warning: '#f59e0b',
      warningDark: '#fbbf24',
      warningGlow: 'rgba(245,158,11,0.3)',
      warningGlowDark: 'rgba(251,191,36,0.3)',
      danger: '#ef4444',
      dangerDark: '#f87171',
      dangerGlow: 'rgba(239,68,68,0.3)',
      dangerGlowDark: 'rgba(248,113,113,0.3)',
    },
  };
}
