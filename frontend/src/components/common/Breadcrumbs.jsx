import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import { homePathFor } from '../../utils/rbac.js';

const LABELS = {
  dashboard: 'components.breadcrumbs.dashboard',
  products: 'components.breadcrumbs.products',
  categories: 'components.breadcrumbs.categories',
  brands: 'components.breadcrumbs.brands',
  customers: 'components.breadcrumbs.customers',
  suppliers: 'components.breadcrumbs.suppliers',
  sales: 'components.breadcrumbs.sales',
  orders: 'components.breadcrumbs.orders',
  purchases: 'components.breadcrumbs.purchases',
  inventory: 'components.breadcrumbs.inventory',
  expenses: 'components.breadcrumbs.expenses',
  reports: 'components.breadcrumbs.reports',
  ai: 'components.breadcrumbs.aiInsights',
  admin: 'components.breadcrumbs.administration',
  users: 'components.breadcrumbs.users',
  roles: 'components.breadcrumbs.rolesPermissions',
  settings: 'components.breadcrumbs.settings',
  branches: 'components.breadcrumbs.branches',
  profile: 'components.breadcrumbs.profile',
  create: 'components.breadcrumbs.create',
  edit: 'components.breadcrumbs.edit',
};

function isNumericId(seg) {
  return /^\d+$/.test(seg);
}

function labelFor(seg, t) {
  if (LABELS[seg]) return t(LABELS[seg]);
  return seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, ' ');
}

export default function Breadcrumbs() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const home = homePathFor(user?.role?.slug);
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return null;

  // Only show breadcrumbs on genuinely nested (deep) pages. Top-level module
  // pages (e.g. /products, /customers) keep a clean one-line header instead.
  if (segments.length < 3) return null;

  const crumbs = [];
  let acc = '';
  segments.forEach((seg, i) => {
    acc += `/${seg}`;
    if (isNumericId(seg)) return;
    crumbs.push({ to: acc, label: labelFor(seg, t), isLast: i === segments.length - 1 });
  });

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <Link to={home} className="breadcrumb-item breadcrumb-home">
        {t('components.breadcrumbs.home')}
      </Link>
      {crumbs.map((c) => (
        <span key={c.to} className="breadcrumb-item">
          <span className="breadcrumb-sep" aria-hidden="true">→</span>
          {c.isLast ? (
            <span className="breadcrumb-current" aria-current="page">
              {c.label}
            </span>
          ) : (
            <Link to={c.to} className="breadcrumb-link">{c.label}</Link>
          )}
        </span>
      ))}
    </nav>
  );
}
