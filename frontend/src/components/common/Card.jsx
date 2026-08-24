import React from 'react';
import Typography from './Typography.jsx';

export default function Card({
  title,
  description,
  header,
  action,
  footer,
  className = '',
  style,
  children,
}) {
  const classes = ['card', className].filter(Boolean).join(' ');
  const hasHeader = header || title || description || action;

  return (
    <div className={classes} style={style}>
      {hasHeader && (
        <div className="card-header">
          <div className="card-heading">
            {header || (
              <>
                {title && (
                  <Typography variant="h3" className="card-title">
                    {title}
                  </Typography>
                )}
                {description && (
                  <Typography variant="body-sm" color="muted" className="card-description">
                    {description}
                  </Typography>
                )}
              </>
            )}
          </div>
          {action && <div className="card-action">{action}</div>}
        </div>
      )}
      <div className="card-body">{children}</div>
      {footer && <div className="card-footer">{footer}</div>}
    </div>
  );
}
