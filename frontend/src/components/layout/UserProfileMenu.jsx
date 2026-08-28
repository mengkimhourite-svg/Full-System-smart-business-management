import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import Icon from '../common/Icon.jsx';
import { useWorkspaceBase } from '../../utils/workspace.js';

export default function UserProfileMenu() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const base = useWorkspaceBase();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const displayName = (() => {
    const n = (user?.name || '').trim();
    if (!n) return user?.email?.split('@')[0] || 'User';
    if (n.includes('@')) return n.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    return n;
  })();

  useEffect(() => {
    const handle = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  const handleLogout = async () => {
    setOpen(false);
    try {
      await logout();
    } catch {
      /* cleared regardless */
    }
    navigate('/login', { replace: true });
  };

  return (
    <div className="profile-menu" ref={ref}>
      <button
        type="button"
        className="profile-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {user?.avatar_url ? (
          <img src={user.avatar_url} alt={displayName} className="profile-avatar" />
        ) : (
          <span className="profile-avatar" aria-hidden="true">
            {displayName.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="profile-meta">
          <span className="profile-name">{displayName}</span>
          <span className="profile-role">{user?.email || user?.role?.name || 'Member'}</span>
        </span>
        <Icon name="arrow-right" size={16} className="profile-caret" />
      </button>

      {open && (
        <div className="profile-dropdown" role="menu">
          <div className="profile-dropdown-header">
            <div className="profile-dropdown-avatar-wrap">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={displayName} className="profile-dropdown-avatar" />
              ) : (
                <span className="profile-dropdown-avatar" aria-hidden="true">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="profile-dropdown-status" />
            </div>
            <div className="profile-dropdown-info">
              <div className="profile-dropdown-name">{displayName}</div>
              <div className="profile-dropdown-email">{user?.email || ''}</div>
            </div>
          </div>

          <div className="profile-dropdown-divider" />

          <Link to={`${base}/profile`} className="profile-dropdown-item" role="menuitem" onClick={() => setOpen(false)}>
            <Icon name="settings" size={18} />
            <span>{t('nav.user.profile')}</span>
          </Link>

          <div className="profile-dropdown-divider" />

          <button className="profile-dropdown-item profile-dropdown-item--danger" role="menuitem" onClick={handleLogout}>
            <Icon name="logout" size={18} />
            <span>{t('nav.user.signOut')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
