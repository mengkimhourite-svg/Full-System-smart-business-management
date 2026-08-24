import React from 'react';
import Icon from './Icon.jsx';
import { useTheme } from '../../hooks/useTheme.js';

/* Compact, accessible light/dark theme switch shown in the page header
   actions area. No labels/panel — just an icon button that flips the theme
   and persists the choice to localStorage. */
export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
    >
      <Icon name={isDark ? 'sun' : 'moon'} size={18} />
    </button>
  );
}
