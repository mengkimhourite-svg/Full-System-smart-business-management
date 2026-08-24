import React from 'react';
import { useTranslation } from 'react-i18next';

const SIZES = ['sm', 'md', 'lg'];

export default function Loading({ size = 'md', text, variant, className = '' }) {
  const { t } = useTranslation();
  const s = SIZES.includes(size) ? size : 'md';
  const variantClass = variant === 'page' ? 'loading-page' : variant === 'block' ? 'loading-block' : '';
  const classes = ['loading', `loading-${s}`, variantClass, className].filter(Boolean).join(' ');

  return (
    <span className={classes} role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      {text && <span className="loading-text">{text}</span>}
      <span className="sr-only">{text || t('common.loading')}</span>
    </span>
  );
}
