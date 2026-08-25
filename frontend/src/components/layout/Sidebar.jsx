import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import Icon from '../common/Icon.jsx';
import { homePathFor } from '../../utils/rbac.js';
import { useWorkspaceBase } from '../../utils/workspace.js';

const NAV_SECTIONS = [
  {
    sectionKey: 'overview',
    items: [
      { to: '/dashboard', itemKey: 'dashboard', icon: 'dashboard', end: true, permission: 'view_reports' },
      { to: '/sales', itemKey: 'sales', icon: 'sales', permission: 'manage_sales' },
      { to: '/products', itemKey: 'products', icon: 'products', permission: ['manage_products', 'view_products'] },
      { to: '/inventory', itemKey: 'inventory', icon: 'inventory', permission: ['manage_inventory', 'view_inventory'] },
      { to: '/customers', itemKey: 'customers', icon: 'customers', permission: ['manage_customers', 'view_customers'] },
      { to: '/orders', itemKey: 'orders', icon: 'sales', permission: ['manage_orders', 'view_orders'] },
      { to: '/reports', itemKey: 'reports', icon: 'reports', permission: 'view_reports' },
    ],
  },
  {
    sectionKey: 'business',
    items: [
      { to: '/categories', itemKey: 'categories', icon: 'products', permission: 'manage_categories' },
      { to: '/brands', itemKey: 'brands', icon: 'reports', permission: 'manage_brands' },
      { to: '/suppliers', itemKey: 'suppliers', icon: 'customers', permission: ['manage_suppliers', 'view_suppliers'] },
    ],
  },
  {
    sectionKey: 'operations',
    items: [
      { to: '/purchases', itemKey: 'purchases', icon: 'sales', permission: 'manage_purchases' },
      { to: '/expenses', itemKey: 'expenses', icon: 'reports', permission: 'manage_expenses' },
    ],
  },
  {
    sectionKey: 'management',
    items: [
      { to: '/admin/users', itemKey: 'users', icon: 'customers', permission: 'manage_users' },
      { to: '/admin/roles', itemKey: 'roles', icon: 'settings', permission: 'manage_roles' },
      { to: '/branches', itemKey: 'branches', icon: 'inventory', permission: 'manage_branches' },
    ],
  },
  {
    sectionKey: 'analytics',
    items: [
      { to: '/ai', itemKey: 'aiInsights', icon: 'ai', end: true, permission: 'view_reports' },
      { to: '/ai/sales', itemKey: 'salesForecast', icon: 'sales', permission: 'view_reports' },
      { to: '/ai/inventory', itemKey: 'inventoryForecast', icon: 'inventory', permission: 'view_reports' },
      { to: '/ai/customers', itemKey: 'customerInsights', icon: 'customers', permission: 'view_reports' },
      { to: '/ai/recommendations', itemKey: 'recommendations', icon: 'sparkles', permission: 'view_reports' },
      { to: '/ai/chat', itemKey: 'aiChat', icon: 'chat', permission: 'view_reports' },
    ],
  },
  {
    sectionKey: 'system',
    items: [
      { to: '/admin/settings', itemKey: 'settings', icon: 'settings', permission: 'manage_settings' },
    ],
  },
];

export default function Sidebar({ open, onClose, collapsed, onToggleCollapsed }) {
  const { t } = useTranslation();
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
      aria-label={t('nav.mainNavigation')}
    >
      <div className="sidebar-brand">
        <span className="sidebar-logo">
          <Icon name="ai" size={22} />
        </span>
        <span className="sidebar-brand-name">{t('nav.brand')}</span>
        <button type="button" className="sidebar-close" aria-label={t('nav.closeMenu')} onClick={onClose}>
          <Icon name="close" size={20} />
        </button>
      </div>

      <nav className="sidebar-nav">
        {NAV_SECTIONS.map((section) => {
          const items = visibleItems(section.items);
          if (items.length === 0) return null;
          return (
            <div className="sidebar-section" key={section.sectionKey}>
              <span className="sidebar-section-title">{t(`nav.sections.${section.sectionKey}`)}</span>
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to === '/dashboard' ? dashboardPath : `${base}${item.to}`}
                  end={item.end}
                  title={collapsed ? t(`nav.items.${item.itemKey}`) : undefined}
                  className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
                  onClick={onClose}
                >
                  <Icon name={item.icon} size={20} className="sidebar-link-icon" />
                  <span className="sidebar-link-label">{t(`nav.items.${item.itemKey}`)}</span>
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
          <button type="button" className="sidebar-logout" onClick={handleLogout} title={t('nav.signOut')}>
            <Icon name="logout" size={18} />
            <span className="sidebar-link-label">{t('nav.signOut')}</span>
          </button>
          <button
            type="button"
            className="sidebar-collapse"
            aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
            onClick={onToggleCollapsed}
          >
            <Icon name={collapsed ? 'arrow-right' : 'arrow-left'} size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
