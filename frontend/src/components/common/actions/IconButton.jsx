import React from 'react';
import Icon from '../Icon.jsx';
import Tooltip from './Tooltip.jsx';

/* Compact, professional icon button for row / inline actions.
   - 32–36px clickable target (size variant)
   - 16–18px centered icon
   - transparent surface, subtle hover, visible focus
   - mandatory tooltip + aria-label for every icon-only action */
const VARIANT_CLASS = {
  neutral: 'icon-btn--neutral',
  primary: 'icon-btn--primary',
  success: 'icon-btn--success',
  danger: 'icon-btn--danger',
  subtle: 'icon-btn--subtle',
};

const SIZE_CLASS = {
  sm: 'icon-btn--sm',
  md: 'icon-btn--md',
};

export default function IconButton({
  icon,
  label,
  variant = 'neutral',
  size = 'md',
  onClick,
  disabled = false,
  loading = false,
  active = false,
  type = 'button',
  className = '',
  ...rest
}) {
  const classes = [
    'icon-btn',
    VARIANT_CLASS[variant] || 'icon-btn--neutral',
    SIZE_CLASS[size] || 'icon-btn--md',
    active ? 'is-active' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const isDisabled = disabled || loading;

  return (
    <Tooltip label={label}>
      <button
        type={type}
        className={classes}
        disabled={isDisabled}
        aria-label={label}
        aria-busy={loading || undefined}
        onClick={onClick}
        {...rest}
      >
        {loading ? (
          <span className="icon-btn-spinner" aria-hidden="true" />
        ) : (
          <Icon name={icon} size={size === 'sm' ? 16 : 18} />
        )}
      </button>
    </Tooltip>
  );
}
