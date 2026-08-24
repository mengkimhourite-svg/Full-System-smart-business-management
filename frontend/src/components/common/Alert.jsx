import React from 'react';
import { useTranslation } from 'react-i18next';

const VARIANTS = ['success', 'info', 'warning', 'danger'];

export default function Alert({ variant = 'info', title, onClose, className = '', children }) {
  const { t } = useTranslation();
  const v = VARIANTS.includes(variant) ? variant : 'info';
  const classes = ['alert', `alert-${v}`, className].filter(Boolean).join(' ');

  return (
    <div className={classes} role="alert">
      <div className="alert-content">
        {title && <div className="alert-title">{title}</div>}
        {children && <div className="alert-message">{children}</div>}
      </div>
      {onClose && (
        <button type="button" className="alert-close" aria-label={t('common.close')} onClick={onClose}>
          <span aria-hidden="true">×</span>
        </button>
      )}
    </div>
  );
}
