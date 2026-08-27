import React, { memo, useRef, useEffect, useState, useCallback } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { useAuth } from '../../context/AuthContext.jsx';
import Icon from '../common/Icon.jsx';
import { homePathFor } from '../../utils/rbac.js';
import { useWorkspaceBase } from '../../utils/workspace.js';

const STAFF_INVENTORY_ITEM = { to: '/staff-inventory', itemKey: 'staffInventory', icon: 'eye', permission: 'view_inventory' };

const NAV_SECTIONS = [
  {
    sectionKey: 'overview',
    items: [
      { to: '/dashboard', itemKey: 'dashboard', icon: 'dashboard', end: true, permission: 'view_reports' },
      { to: '/sales', itemKey: 'sales', icon: 'sales', permission: 'manage_sales', badge: null },
      { to: '/products', itemKey: 'products', icon: 'products', permission: ['manage_products', 'view_products'] },
      { to: '/inventory', itemKey: 'inventory', icon: 'inventory', permission: ['manage_inventory'], badge: { count: 3, variant: 'warning' } },
      STAFF_INVENTORY_ITEM,
      { to: '/customers', itemKey: 'customers', icon: 'customers', permission: ['manage_customers', 'view_customers'] },
      { to: '/orders', itemKey: 'orders', icon: 'cart', permission: ['manage_orders', 'view_orders'], badge: { count: 12, variant: 'info' } },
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
      { to: '/purchases', itemKey: 'purchases', icon: 'cart', permission: 'manage_purchases' },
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
      { to: '/ai', itemKey: 'aiInsights', icon: 'ai', end: true, permission: 'view_reports', badge: { text: 'AI', variant: 'ai' } },
      { to: '/ai/sales-forecast', itemKey: 'aiSalesForecast', icon: 'sparkles', permission: 'view_reports', badge: { text: 'New', variant: 'success' } },
      { to: '/ai/sales', itemKey: 'salesForecast', icon: 'sales', permission: 'view_reports' },
      { to: '/ai/inventory-forecast', itemKey: 'aiInventoryForecast', icon: 'sparkles', permission: 'view_reports', badge: { text: 'New', variant: 'success' } },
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

const Badge = memo(function Badge({ count, text, variant = 'info' }) {
  const variants = {
    info: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    warning: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    danger: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
    success: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    ai: 'bg-gradient-to-r from-violet-500/20 to-blue-500/20 text-violet-400 border-violet-500/30',
  };

  return (
    <span className={`
      inline-flex items-center justify-center min-w-[18px] h-[18px] px-1
      rounded-full text-[9px] font-bold border
      ${variants[variant] || variants.info}
    `}>
      {text || (count > 99 ? '99+' : count)}
    </span>
  );
});

const SidebarNavLink = memo(function SidebarNavLink({ item, dashboardPath, base, collapsed, onClose, t }) {
  const location = useLocation();
  const linkRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  const resolvedTo = item.to === '/dashboard' ? dashboardPath : `${base}${item.to}`;
  const isActive = item.end
    ? location.pathname === resolvedTo
    : location.pathname.startsWith(resolvedTo) && (item.to !== '/dashboard' || location.pathname === resolvedTo);

  return (
    <NavLink
      ref={linkRef}
      to={resolvedTo}
      end={item.end}
      title={collapsed ? t(`nav.items.${item.itemKey}`) : undefined}
      className={({ isActive: active }) => `sidebar-link${active ? ' active' : ''}`}
      onClick={onClose}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Active indicator pill */}
      {isActive && (
        <motion.div
          className="sidebar-active-pill"
          layoutId="sidebar-active-pill"
          transition={{ type: 'spring', stiffness: 350, damping: 30 }}
        />
      )}

      {/* Hover glow effect */}
      <AnimatePresence>
        {isHovered && !isActive && (
          <motion.div
            className="sidebar-hover-glow"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
          />
        )}
      </AnimatePresence>

      {/* Icon */}
      <span className="sidebar-link-icon">
        <Icon name={item.icon} size={18} />
      </span>

      {/* Label */}
      {!collapsed && (
        <span className="sidebar-link-label">{t(`nav.items.${item.itemKey}`)}</span>
      )}

      {/* Badge */}
      {!collapsed && item.badge && (
        <span className="sidebar-link-badge">
          <Badge {...item.badge} />
        </span>
      )}

      {/* Tooltip for collapsed state */}
      {collapsed && isHovered && (
        <motion.div
          className="sidebar-tooltip"
          initial={{ opacity: 0, x: -4 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -4 }}
        >
          {t(`nav.items.${item.itemKey}`)}
        </motion.div>
      )}
    </NavLink>
  );
});

const Sidebar = memo(function Sidebar({ open, onClose, collapsed, onToggleCollapsed }) {
  const { t } = useTranslation();
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();
  const dashboardPath = homePathFor(user?.role?.slug);
  const base = useWorkspaceBase();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef(null);

  const handleLogout = useCallback(() => {
    logout();
    navigate('/login', { replace: true });
  }, [logout, navigate]);

  const roleLabel = user?.role?.name || user?.role?.slug || 'Member';

  const visibleItems = useCallback((items) =>
    items.filter((item) => {
      if (!item.permission) return true;
      const perms = Array.isArray(item.permission) ? item.permission : [item.permission];
      return perms.some((p) => hasPermission(p));
    }), [hasPermission]);

  // Close profile menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <aside
      className={`sidebar${open ? ' sidebar-open' : ''}${collapsed ? ' sidebar--collapsed' : ''}`}
      aria-label={t('nav.mainNavigation')}
    >
      {/* Ambient lighting effects */}
      <div className="sidebar-ambient" aria-hidden="true">
        <div className="sidebar-ambient-orb sidebar-ambient-orb-1" />
        <div className="sidebar-ambient-orb sidebar-ambient-orb-2" />
        <div className="sidebar-ambient-glow" />
      </div>

      {/* Brand header */}
      <motion.div
        className="sidebar-brand"
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="sidebar-brand-logo">
          <span className="sidebar-logo">
            <Icon name="ai" size={20} />
          </span>
          {!collapsed && (
            <motion.div
              className="sidebar-brand-text"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.2 }}
            >
              <span className="sidebar-brand-name">{t('nav.brand')}</span>
              <span className="sidebar-brand-tag">Enterprise</span>
            </motion.div>
          )}
        </div>
        <button type="button" className="sidebar-close" aria-label={t('nav.closeMenu')} onClick={onClose}>
          <Icon name="close" size={18} />
        </button>
      </motion.div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <LayoutGroup>
          {NAV_SECTIONS.map((section, sIdx) => {
            const items = visibleItems(section.items);
            if (items.length === 0) return null;
            return (
              <motion.div
                className="sidebar-section"
                key={section.sectionKey}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: sIdx * 0.05 }}
              >
                {!collapsed && (
                  <span className="sidebar-section-title">{t(`nav.sections.${section.sectionKey}`)}</span>
                )}
                <div className="sidebar-links-wrapper">
                  {items.map((navItem) => (
                    <SidebarNavLink
                      key={navItem.to}
                      item={navItem}
                      dashboardPath={dashboardPath}
                      base={base}
                      collapsed={collapsed}
                      onClose={onClose}
                      t={t}
                    />
                  ))}
                </div>
              </motion.div>
            );
          })}
        </LayoutGroup>
      </nav>

      {/* User profile section */}
      <motion.div
        className="sidebar-footer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.3 }}
      >
        {/* User card */}
        <div className="sidebar-user-card" ref={profileMenuRef}>
          <button
            type="button"
            className="sidebar-user"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
          >
            <div className="sidebar-avatar-wrapper">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user?.name || 'User'} className="sidebar-avatar" />
              ) : (
                <span className="sidebar-avatar" aria-hidden="true">
                  {(user?.name || 'U').charAt(0).toUpperCase()}
                </span>
              )}
              <span className="sidebar-avatar-status" />
            </div>
            {!collapsed && (
              <motion.div
                className="sidebar-user-meta"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
              >
                <span className="sidebar-user-name">{user?.name || 'User'}</span>
                <span className="sidebar-user-role">{roleLabel}</span>
              </motion.div>
            )}
            {!collapsed && (
              <Icon name="chevron-down" size={14} className="sidebar-user-chevron" />
            )}
          </button>

          {/* Profile dropdown */}
          <AnimatePresence>
            {showProfileMenu && !collapsed && (
              <motion.div
                className="sidebar-profile-menu"
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ duration: 0.15 }}
              >
                <div className="sidebar-profile-header">
                  {user?.avatar_url ? (
                    <img src={user.avatar_url} alt={user?.name || 'User'} className="sidebar-profile-avatar" />
                  ) : (
                    <span className="sidebar-profile-avatar">
                      {(user?.name || 'U').charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div>
                    <p className="sidebar-profile-name">{user?.name || 'User'}</p>
                    <p className="sidebar-profile-email">{user?.email || 'user@example.com'}</p>
                  </div>
                </div>
                <div className="sidebar-profile-divider" />
                <button className="sidebar-profile-item" onClick={() => { navigate('/profile'); setShowProfileMenu(false); }}>
                  <Icon name="customers" size={16} />
                  <span>Profile</span>
                </button>
                <button className="sidebar-profile-item" onClick={() => { navigate('/admin/settings'); setShowProfileMenu(false); }}>
                  <Icon name="settings" size={16} />
                  <span>Settings</span>
                </button>
                <div className="sidebar-profile-divider" />
                <button className="sidebar-profile-item sidebar-profile-item--danger" onClick={handleLogout}>
                  <Icon name="logout" size={16} />
                  <span>{t('nav.signOut')}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Action buttons */}
        <div className="sidebar-footer-actions">
          <button
            type="button"
            className="sidebar-action-btn"
            onClick={handleLogout}
            title={t('nav.signOut')}
          >
            <Icon name="logout" size={16} />
            {!collapsed && <span>{t('nav.signOut')}</span>}
          </button>
          <button
            type="button"
            className="sidebar-action-btn sidebar-action-btn--collapse"
            aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
            onClick={onToggleCollapsed}
          >
            <motion.div
              animate={{ rotate: collapsed ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <Icon name="arrow-left" size={16} />
            </motion.div>
          </button>
        </div>
      </motion.div>
    </aside>
  );
});

export default Sidebar;
