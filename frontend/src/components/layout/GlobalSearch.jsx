import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon.jsx';
import { useWorkspaceBase } from '../../utils/workspace.js';

export default function GlobalSearch() {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const base = useWorkspaceBase();
  const ref = useRef(null);

  useEffect(() => {
    const handle = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  const ITEMS = [
    { label: t('nav.items.dashboard'), to: '/dashboard', kw: 'home overview' },
    { label: t('nav.items.products'), to: '/products', kw: 'items inventory sku' },
    { label: t('nav.items.categories'), to: '/categories', kw: '' },
    { label: t('nav.items.brands'), to: '/brands', kw: '' },
    { label: t('nav.items.customers'), to: '/customers', kw: 'client' },
    { label: t('nav.items.suppliers'), to: '/suppliers', kw: 'vendor' },
    { label: t('nav.items.sales'), to: '/sales', kw: 'pos invoice' },
    { label: t('nav.items.orders'), to: '/orders', kw: '' },
    { label: t('nav.items.purchases'), to: '/purchases', kw: 'buy receive' },
    { label: t('nav.items.inventory'), to: '/inventory', kw: 'stock' },
    { label: t('nav.items.expenses'), to: '/expenses', kw: 'cost spending' },
    { label: t('nav.items.reports'), to: '/reports', kw: 'analytics' },
    { label: t('nav.items.aiInsights'), to: '/ai', kw: 'forecast prediction' },
    { label: t('nav.items.users'), to: '/admin/users', kw: 'staff account' },
    { label: t('nav.items.roles'), to: '/admin/roles', kw: '' },
    { label: t('nav.items.branches'), to: '/branches', kw: '' },
    { label: t('nav.items.settings'), to: '/admin/settings', kw: '' },
  ];

  const query = q.trim().toLowerCase();
  const results = query ? ITEMS.filter((i) => `${i.label} ${i.kw}`.toLowerCase().includes(query)) : [];

  const go = (to) => {
    setOpen(false);
    setQ('');
    navigate(`${base}${to}`);
  };

  return (
    <div className="global-search" ref={ref}>
      <div className="navbar-search">
        <Icon name="search" size={18} className="navbar-search-icon" />
        <input
          type="search"
          className="navbar-search-input"
          placeholder={t('common.searchPlaceholder')}
          aria-label={t('nav.search.label')}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results[0]) go(results[0].to);
            if (e.key === 'Escape') setOpen(false);
          }}
        />
      </div>
      {open && query && (
        <div className="search-dropdown">
          {results.length === 0 ? (
            <div className="search-empty">{t('nav.search.noResults')}</div>
          ) : (
            results.map((r) => (
              <button key={r.to} type="button" className="search-result" onClick={() => go(r.to)}>
                <Icon name="arrow-right" size={14} /> {r.label}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
