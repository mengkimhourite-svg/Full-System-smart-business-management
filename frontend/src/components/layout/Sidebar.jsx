import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Icon from '../common/Icon.jsx';
import { homePathFor } from '../../utils/rbac.js';
import { useWorkspaceBase } from '../../utils/workspace.js';

// Navigation grouped by area. Each item declares the permission(s) required to
// view it (ANY of the listed permissions grants access). Items the user lacks
// are hidden. This is UX only — the backend enforces the real authorization.
const NAV_SECTIONS = [
  {
    title: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: 'dashboard', end: true, permission: 'view_reports' },
      { to: '/sales', label: 'Sales', icon: 'sales', permission: 'manage_sales' },
      { to: '/products', label: 'Products', icon: 'products', permission: ['manage_products', 'view_products'] },
      { to: '/inventory', label: 'Inventory', icon: 'inventory', permission: ['manage_inventory', 'view_inventory'] },
      { to: '/customers', label: 'Customers', icon: 'customers', permission: ['manage_customers', 'view_customers'] },
      { to: '/orders', label: 'Orders', icon: 'sales', permission: ['manage_orders', 'view_orders'] },
      { to: '/reports', label: 'Reports', icon: 'reports', permission: 'view_reports' },
    ],
  },
  {
    title: 'Business',
    items: [
      { to: '/categories', label: 'Categories', icon: 'products', permission: 'manage_categories' },
      { to: '/brands', label: 'Brands', icon: 'reports', permission: 'manage_brands' },
      { to: '/suppliers', label: 'Suppliers', icon: 'customers', permission: ['manage_suppliers', 'view_suppliers'] },
    ],
  },
  {
    title: 'Operations',
    items: [
      { to: '/purchases', label: 'Purchases', icon: 'sales', permission: 'manage_purchases' },
      { to: '/expenses', label: 'Expenses', icon: 'reports', permission: 'manage_expenses' },
    ],
  },
  {
    title: 'Management',
    items: [
      { to: '/admin/users', label: 'Users', icon: 'customers', permission: 'manage_users' },
      { to: '/admin/roles', label: 'Roles & Permissions', icon: 'settings', permission: 'manage_roles' },
      { to: '/branches', label: 'Branches', icon: 'inventory', permission: 'manage_branches' },
    ],
  },
  {
    title: 'Analytics',
    items: [
      { to: '/ai', label: 'AI Insights', icon: 'ai', end: true, permission: 'view_reports' },
      { to: '/ai/sales', label: 'Sales Forecast', icon: 'sales', permission: 'view_reports' },
      { to: '/ai/inventory', label: 'Inventory Forecast', icon: 'inventory', permission: 'view_reports' },
      { to: '/ai/customers', label: 'Customer Insights', icon: 'customers', permission: 'view_reports' },
      { to: '/ai/recommendations', label: 'Recommendations', icon: 'sparkles', permission: 'view_reports' },
      { to: '/ai/chat', label: 'AI Chat', icon: 'chat', permission: 'view_reports' },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/admin/settings', label: 'Settings', icon: 'settings', permission: 'manage_settings' },
    ],
  },
];

export default function Sidebar({ open, onClose, collapsed, onToggleCollapsed }) {
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();
  const dashboardPath = homePathFor(user?.role?.slug);
  const base = useWorkspaceBase();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const roleLabel = user?.role?.name || user?.role?.slug || 'Member';

  const visibleItems = (items) =>
    items.filter((item) => {
      if (!item.permission) return true;
      const perms = Array.isArray(item.permission) ? item.permission : [item.permission];
      return perms.some((p) => hasPermission(p));
    });

  return (
    <aside
      className={`sidebar${open ? ' sidebar-open' : ''}${collapsed ? ' sidebar--collapsed' : ''}`}
      aria-label="Main navigation"
    >
      <div className="sidebar-brand">
        <span className="sidebar-logo">
          <Icon name="ai" size={22} />
        </span>
        <span className="sidebar-brand-name">Smart Business</span>
        <button type="button" className="sidebar-close" aria-label="Close menu" onClick={onClose}>
          <Icon name="close" size={20} />
        </button>
      </div>

      <nav className="sidebar-nav">
        {NAV_SECTIONS.map((section) => {
          const items = visibleItems(section.items);
          if (items.length === 0) return null;
          return (
            <div className="sidebar-section" key={section.title}>
              <span className="sidebar-section-title">{section.title}</span>
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to === '/dashboard' ? dashboardPath : `${base}${item.to}`}
                  end={item.end}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
                  onClick={onClose}
                >
                  <Icon name={item.icon} size={20} className="sidebar-link-icon" />
                  <span className="sidebar-link-label">{item.label}</span>
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <span className="sidebar-avatar" aria-hidden="true">
            {(user?.name || 'U').charAt(0).toUpperCase()}
          </span>
          <span className="sidebar-user-meta">
            <span className="sidebar-user-name">{user?.name || 'User'}</span>
            <span className="sidebar-user-role">{roleLabel}</span>
          </span>
        </div>
        <div className="sidebar-footer-actions">
          <button type="button" className="sidebar-logout" onClick={handleLogout} title="Sign out">
            <Icon name="logout" size={18} />
            <span className="sidebar-link-label">Sign out</span>
          </button>
          <button
            type="button"
            className="sidebar-collapse"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={onToggleCollapsed}
          >
            <Icon name={collapsed ? 'arrow-right' : 'arrow-left'} size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
