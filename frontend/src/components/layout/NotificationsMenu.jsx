import React, { useState, useRef, useEffect } from 'react';
import Icon from '../common/Icon.jsx';
import EmptyState from '../common/EmptyState.jsx';

export default function NotificationsMenu() {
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
        aria-label="Notifications"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="bell" size={20} />
        <span className="notif-dot" aria-hidden="true" />
      </button>

      {open && (
        <div className="notif-dropdown" role="menu">
          <div className="notif-header">Notifications</div>
          <div className="notif-body">
            <EmptyState
              icon={<Icon name="bell" size={28} />}
              title="No new notifications"
              description="You're all caught up."
            />
          </div>
        </div>
      )}
    </div>
  );
}
