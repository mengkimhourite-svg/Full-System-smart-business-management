import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../common/Icon.jsx';
import { useWorkspaceBase } from '../../utils/workspace.js';

const ITEMS = [
  { label: 'Dashboard', to: '/dashboard', kw: 'home overview' },
  { label: 'Products', to: '/products', kw: 'items inventory sku' },
  { label: 'Categories', to: '/categories', kw: '' },
  { label: 'Brands', to: '/brands', kw: '' },
  { label: 'Customers', to: '/customers', kw: 'client' },
  { label: 'Suppliers', to: '/suppliers', kw: 'vendor' },
  { label: 'Sales', to: '/sales', kw: 'pos invoice' },
  { label: 'Orders', to: '/orders', kw: '' },
  { label: 'Purchases', to: '/purchases', kw: 'buy receive' },
  { label: 'Inventory', to: '/inventory', kw: 'stock' },
  { label: 'Expenses', to: '/expenses', kw: 'cost spending' },
  { label: 'Reports', to: '/reports', kw: 'analytics' },
  { label: 'AI Insights', to: '/ai', kw: 'forecast prediction' },
  { label: 'Users', to: '/admin/users', kw: 'staff account' },
  { label: 'Roles & Permissions', to: '/admin/roles', kw: '' },
  { label: 'Branches', to: '/branches', kw: '' },
  { label: 'Settings', to: '/admin/settings', kw: '' },
];

export default function GlobalSearch() {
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
          placeholder="Search…"
          aria-label="Global search"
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
            <div className="search-empty">No results for “{q}”</div>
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
