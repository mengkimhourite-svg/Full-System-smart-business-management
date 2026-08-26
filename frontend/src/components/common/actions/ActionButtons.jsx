import React, { useState } from 'react';
import Icon from '../Icon.jsx';

const ACTION_CONFIG = {
  view: {
    icon: 'eye',
    label: 'View',
    className: 'action-btn--view',
  },
  edit: {
    icon: 'pencil',
    label: 'Edit',
    className: 'action-btn--edit',
  },
  delete: {
    icon: 'trash',
    label: 'Delete',
    className: 'action-btn--delete',
  },
};

export default function ActionButtons({
  onView,
  onEdit,
  onDelete,
  viewLabel = 'View',
  editLabel = 'Edit',
  deleteLabel = 'Delete',
  size = 'sm',
}) {
  const [hoveredBtn, setHoveredBtn] = useState(null);

  const buttons = [];

  if (onView) {
    buttons.push({
      key: 'view',
      onClick: onView,
      label: viewLabel,
      ...ACTION_CONFIG.view,
    });
  }

  if (onEdit) {
    buttons.push({
      key: 'edit',
      onClick: onEdit,
      label: editLabel,
      ...ACTION_CONFIG.edit,
    });
  }

  if (onDelete) {
    buttons.push({
      key: 'delete',
      onClick: onDelete,
      label: deleteLabel,
      ...ACTION_CONFIG.delete,
    });
  }

  if (buttons.length === 0) return null;

  return (
    <div className="action-buttons">
      {buttons.map((btn) => (
        <div key={btn.key} className="action-btn-wrapper">
          <button
            type="button"
            className={`action-btn ${btn.className} action-btn--${size}`}
            onClick={btn.onClick}
            onMouseEnter={() => setHoveredBtn(btn.key)}
            onMouseLeave={() => setHoveredBtn(null)}
            aria-label={btn.label}
          >
            <Icon name={btn.icon} size={size === 'sm' ? 14 : 16} />
          </button>
          {hoveredBtn === btn.key && (
            <div className="action-tooltip">
              {btn.label}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
