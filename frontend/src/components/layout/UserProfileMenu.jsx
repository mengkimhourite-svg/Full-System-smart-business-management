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

  useEffect(() => {
    const handle = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  const roleLabel = user?.role?.name || user?.role?.slug || 'Member';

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
          <img src={user.avatar_url} alt={user?.name || 'User'} className="profile-avatar" />
        ) : (
          <span className="profile-avatar" aria-hidden="true">
            {(user?.name || 'U').charAt(0).toUpperCase()}
          </span>
        )}
        <span className="profile-meta">
          <span className="profile-name">{user?.name || 'User'}</span>
          <span className="profile-role">{roleLabel}</span>
        </span>
        <Icon name="arrow-right" size={16} className="profile-caret" />
      </button>

      {open && (
        <div className="profile-dropdown" role="menu">
          <div className="profile-dropdown-header">
            <div className="profile-name">{user?.name}</div>
            <div className="profile-email">{user?.email}</div>
          </div>
          <Link to={`${base}/profile`} className="profile-item" role="menuitem" onClick={() => setOpen(false)}>
            <Icon name="settings" size={16} /> {t('nav.user.profile')}
          </Link>
          <button className="profile-item" role="menuitem" onClick={handleLogout}>
            <Icon name="logout" size={16} /> {t('nav.user.signOut')}
          </button>
        </div>
      )}
    </div>
  );
}
