import React, { useEffect, useRef, useState } from 'react';
import Icon from '../Icon.jsx';
import Tooltip from './Tooltip.jsx';

/* Professional "more actions" dropdown (kebab) for less-frequently used
   row actions. Closes on outside click and Escape, stays within the viewport
   (flips up when there isn't room below), and animates subtly. */
export default function ActionMenu({
  items = [],
  label = 'More actions',
  align = 'right',
  icon = 'more-vertical',
  size = 'md',
}) {
  const [open, setOpen] = useState(false);
  const [flipUp, setFlipUp] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScroll = () => {
      if (ref.current) {
        const rect = ref.current.getBoundingClientRect();
        const below = window.innerHeight - rect.bottom;
        setFlipUp(below < 240 && rect.top > below);
      }
    };

    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    onScroll();

    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open]);

  const menuItems = items.filter(Boolean);

  return (
    <div className="action-menu" ref={ref}>
      <Tooltip label={label}>
        <button
          type="button"
          className={`icon-btn icon-btn--neutral ${size === 'sm' ? 'icon-btn--sm' : 'icon-btn--md'}`}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={label}
          onClick={() => setOpen((v) => !v)}
        >
          <Icon name={icon} size={size === 'sm' ? 16 : 18} />
        </button>
      </Tooltip>

      {open && menuItems.length > 0 && (
        <div
          className={`action-menu-list action-menu-list--${align} ${
            flipUp ? 'action-menu-list--up' : ''
          }`}
          role="menu"
        >
          {menuItems.map((item, i) =>
            item.divider ? (
              <div className="action-menu-divider" key={`divider-${i}`} role="separator" />
            ) : (
              <button
                type="button"
                key={item.key || `item-${i}`}
                role="menuitem"
                className={`action-menu-item ${item.danger ? 'is-danger' : ''} ${
                  item.variant ? `action-menu-item--${item.variant}` : ''
                }`}
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
              >
                {item.icon && (
                  <Icon name={item.icon} size={16} className="action-menu-item-icon" />
                )}
                <span className="action-menu-item-label">{item.label}</span>
                {item.trailing && (
                  <span className="action-menu-item-trailing">{item.trailing}</span>
                )}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
