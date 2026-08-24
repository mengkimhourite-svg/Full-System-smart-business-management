import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { homePathFor } from '../../utils/rbac.js';

const LABELS = {
  dashboard: 'Dashboard',
  products: 'Products',
  categories: 'Categories',
  brands: 'Brands',
  customers: 'Customers',
  suppliers: 'Suppliers',
  sales: 'Sales',
  orders: 'Orders',
  purchases: 'Purchases',
  inventory: 'Inventory',
  expenses: 'Expenses',
  reports: 'Reports',
  ai: 'AI Insights',
  admin: 'Administration',
  users: 'Users',
  roles: 'Roles & Permissions',
  settings: 'Settings',
  branches: 'Branches',
  profile: 'Profile',
  create: 'Create',
  edit: 'Edit',
};

function labelFor(seg) {
  if (LABELS[seg]) return LABELS[seg];
  if (/^\d+$/.test(seg)) return `#${seg}`;
  return seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, ' ');
}

export default function Breadcrumbs() {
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
    crumbs.push({ to: acc, label: labelFor(seg), isLast: i === segments.length - 1 });
  });

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <Link to={home} className="breadcrumb-home" aria-label="Home">
        <Icon name="dashboard" size={16} />
      </Link>
      {crumbs.map((c) => (
        <span key={c.to} className="breadcrumb-item">
          <Icon name="arrow-right" size={12} className="breadcrumb-sep" aria-hidden="true" />
          {c.isLast ? (
            <span className="breadcrumb-current" aria-current="page">
              {c.label}
            </span>
          ) : (
            <Link to={c.to}>{c.label}</Link>
          )}
        </span>
      ))}
    </nav>
  );
}
