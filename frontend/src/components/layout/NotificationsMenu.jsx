import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon.jsx';
import EmptyState from '../common/EmptyState.jsx';

export default function NotificationsMenu() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handle = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  return (
    <div className="notif-menu" ref={ref}>
      <button
        type="button"
        className="navbar-icon-btn"
        aria-label={t('common.notifications')}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="bell" size={20} />
        <span className="notif-dot" aria-hidden="true" />
      </button>

      {open && (
        <div className="notif-dropdown" role="menu">
          <div className="notif-header">{t('nav.notifications.title')}</div>
          <div className="notif-body">
            <EmptyState
              icon={<Icon name="bell" size={28} />}
              title={t('nav.notifications.empty')}
              description={t('nav.notifications.empty')}
            />
          </div>
        </div>
      )}
    </div>
  );
}
