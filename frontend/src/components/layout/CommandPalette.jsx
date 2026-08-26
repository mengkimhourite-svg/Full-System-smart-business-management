import React, { useState, useEffect, useRef, useCallback, useMemo, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from '../common/Icon.jsx';
import { useWorkspaceBase } from '../../utils/workspace.js';

const NAVIGATION_ITEMS = [
  { labelKey: 'nav.items.dashboard', to: '/dashboard', icon: 'dashboard', category: 'navigation', kw: 'home overview main' },
  { labelKey: 'nav.items.products', to: '/products', icon: 'products', category: 'navigation', kw: 'items inventory sku product' },
  { labelKey: 'nav.items.categories', to: '/categories', icon: 'products', category: 'navigation', kw: 'category group type' },
  { labelKey: 'nav.items.brands', to: '/brands', icon: 'reports', category: 'navigation', kw: 'brand make manufacturer' },
  { labelKey: 'nav.items.customers', to: '/customers', icon: 'customers', category: 'navigation', kw: 'client buyer people' },
  { labelKey: 'nav.items.suppliers', to: '/suppliers', icon: 'customers', category: 'navigation', kw: 'vendor provider' },
  { labelKey: 'nav.items.sales', to: '/sales', icon: 'sales', category: 'navigation', kw: 'pos invoice revenue sell' },
  { labelKey: 'nav.items.orders', to: '/orders', icon: 'sales', category: 'navigation', kw: 'order transaction' },
  { labelKey: 'nav.items.purchases', to: '/purchases', icon: 'sales', category: 'navigation', kw: 'buy receive procurement' },
  { labelKey: 'nav.items.inventory', to: '/inventory', icon: 'inventory', category: 'navigation', kw: 'stock warehouse quantity' },
  { labelKey: 'nav.items.expenses', to: '/expenses', icon: 'reports', category: 'navigation', kw: 'cost spending money' },
  { labelKey: 'nav.items.reports', to: '/reports', icon: 'reports', category: 'navigation', kw: 'analytics data insight' },
  { labelKey: 'nav.items.aiInsights', to: '/ai', icon: 'ai', category: 'navigation', kw: 'artificial intelligence smart prediction' },
  { labelKey: 'nav.items.salesForecast', to: '/ai/sales', icon: 'ai', category: 'navigation', kw: 'sales forecast prediction trend' },
  { labelKey: 'nav.items.inventoryForecast', to: '/ai/inventory', icon: 'ai', category: 'navigation', kw: 'inventory forecast prediction stock' },
  { labelKey: 'nav.items.customerInsights', to: '/ai/customers', icon: 'ai', category: 'navigation', kw: 'customer insight analysis behavior' },
  { labelKey: 'nav.items.users', to: '/admin/users', icon: 'customers', category: 'management', kw: 'staff account member people' },
  { labelKey: 'nav.items.roles', to: '/admin/roles', icon: 'settings', category: 'management', kw: 'role permission access' },
  { labelKey: 'nav.items.branches', to: '/branches', icon: 'inventory', category: 'management', kw: 'branch location store office' },
  { labelKey: 'nav.items.settings', to: '/admin/settings', icon: 'settings', category: 'management', kw: 'setting configuration preference' },
];

const CATEGORY_LABELS = {
  navigation: 'nav.sections.overview',
  management: 'nav.sections.management',
  recent: 'cmdPalette.recent',
};

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const modalVariants = {
  hidden: { opacity: 0, scale: 0.95, y: -20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring', damping: 25, stiffness: 350 },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: -10,
    transition: { duration: 0.15, ease: 'easeIn' },
  },
};

const RESULT_LIMIT = 12;
const RECENT_KEY = 'cmdPalette_recent';

function getRecent() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecent(path) {
  try {
    const recent = getRecent().filter((r) => r.to !== path);
    const item = NAVIGATION_ITEMS.find((i) => i.to === path);
    if (item) {
      recent.unshift({ to: item.to, labelKey: item.labelKey, icon: item.icon });
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, 5)));
    }
  } catch {
    /* ignore storage failures */
  }
}

const CommandPalette = memo(function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const navigate = useNavigate();
  const base = useWorkspaceBase();
  const { t } = useTranslation();

  const recentItems = useMemo(() => {
    return getRecent().map((r) => ({
      ...r,
      category: 'recent',
      label: t(r.labelKey),
    }));
  }, [open]);

  const allItems = useMemo(() => {
    return NAVIGATION_ITEMS.map((item) => ({
      ...item,
      label: t(item.labelKey),
    }));
  }, [t]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recentItems.slice(0, RESULT_LIMIT);

    const matched = allItems
      .filter((item) => {
        const haystack = `${item.label} ${item.kw}`.toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, RESULT_LIMIT);

    return matched;
  }, [query, allItems, recentItems]);

  const groupedResults = useMemo(() => {
    const groups = {};
    filteredResults.forEach((item) => {
      const cat = item.category || 'navigation';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(item);
    });
    return groups;
  }, [filteredResults]);

  const flatResults = useMemo(() => {
    const order = ['recent', 'navigation', 'management'];
    const flat = [];
    order.forEach((cat) => {
      if (groupedResults[cat]) flat.push(...groupedResults[cat]);
    });
    return flat;
  }, [groupedResults]);

  const maxIndex = flatResults.length - 1;

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setActiveIndex(0);
  }, []);

  const go = useCallback(
    (item) => {
      saveRecent(item.to);
      close();
      navigate(`${base}${item.to}`);
    },
    [close, navigate, base],
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => Math.min(prev + 1, maxIndex));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (flatResults[activeIndex]) {
          go(flatResults[activeIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    },
    [flatResults, activeIndex, go, close, maxIndex],
  );

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (listRef.current && flatResults.length > 0) {
      const activeEl = listRef.current.querySelector('[data-active="true"]');
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [activeIndex, flatResults.length]);

  const highlightMatch = (text) => {
    const q = query.trim().toLowerCase();
    if (!q) return text;
    const idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="cp-highlight">{text.slice(idx, idx + q.length)}</mark>
        {text.slice(idx + q.length)}
      </>
    );
  };

  let flatIndex = -1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="cp-overlay"
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          transition={{ duration: 0.15 }}
          onClick={close}
          role="dialog"
          aria-modal="true"
          aria-label={t('cmdPalette.label', 'Command palette')}
        >
          <motion.div
            className="cp-modal"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cp-search-row">
              <Icon name="search" size={18} className="cp-search-icon" />
              <input
                ref={inputRef}
                type="text"
                className="cp-search-input"
                placeholder={t('cmdPalette.placeholder', 'Search pages, actions...')}
                aria-label={t('cmdPalette.placeholder', 'Search pages, actions...')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                autoComplete="off"
                spellCheck={false}
              />
              <kbd className="cp-kbd">ESC</kbd>
            </div>

            <div className="cp-divider" />

            <div className="cp-results" ref={listRef} role="listbox">
              {flatResults.length === 0 && (
                <div className="cp-empty">
                  <Icon name="search" size={20} className="cp-empty-icon" />
                  <span>{t('cmdPalette.noResults', 'No results found')}</span>
                </div>
              )}

              {Object.entries(groupedResults).map(([category, items]) => (
                <div key={category} className="cp-group">
                  <div className="cp-group-label">{t(CATEGORY_LABELS[category] || category)}</div>
                  {items.map((item) => {
                    flatIndex++;
                    const idx = flatIndex;
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={item.to}
                        type="button"
                        className={`cp-result${isActive ? ' cp-result--active' : ''}`}
                        role="option"
                        aria-selected={isActive}
                        data-active={isActive}
                        onClick={() => go(item)}
                        onMouseEnter={() => setActiveIndex(idx)}
                      >
                        <span className="cp-result-icon">
                          <Icon name={item.icon} size={18} />
                        </span>
                        <span className="cp-result-label">{highlightMatch(item.label)}</span>
                        <span className="cp-result-arrow">
                          <Icon name="arrow-right" size={14} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="cp-footer">
              <span className="cp-footer-hint">
                <kbd className="cp-kbd-sm">↑</kbd>
                <kbd className="cp-kbd-sm">↓</kbd>
                {t('cmdPalette.navigate', 'Navigate')}
              </span>
              <span className="cp-footer-hint">
                <kbd className="cp-kbd-sm">↵</kbd>
                {t('cmdPalette.select', 'Select')}
              </span>
              <span className="cp-footer-hint">
                <kbd className="cp-kbd-sm">esc</kbd>
                {t('cmdPalette.close', 'Close')}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

export default CommandPalette;
