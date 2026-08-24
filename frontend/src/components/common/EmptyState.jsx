import React from 'react';
import Typography from './Typography.jsx';

export default function EmptyState({ icon, title, description, action, className = '' }) {
  const classes = ['empty-state', className].filter(Boolean).join(' ');

  return (
    <div className={classes}>
      {icon && (
        <div className="empty-state-icon" aria-hidden="true">
          {icon}
        </div>
      )}
      {title && (
        <Typography variant="h4" className="empty-state-title">
          {title}
        </Typography>
      )}
      {description && (
        <Typography variant="body-sm" color="muted" className="empty-state-description">
          {description}
        </Typography>
      )}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
