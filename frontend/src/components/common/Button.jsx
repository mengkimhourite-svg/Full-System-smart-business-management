import React from 'react';
import Loading from './Loading.jsx';

const VARIANTS = ['primary', 'secondary', 'success', 'warning', 'danger', 'ghost', 'outline'];
const SIZES = ['sm', 'md', 'lg'];

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  leftIcon,
  rightIcon,
  className = '',
  children,
  ...rest
}) {
  const isDisabled = disabled || loading;
  const classes = [
    'btn',
    `btn-${VARIANTS.includes(variant) ? variant : 'primary'}`,
    `btn-${SIZES.includes(size) ? size : 'md'}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <Loading size="sm" />}
      {!loading && leftIcon && <span className="btn-icon">{leftIcon}</span>}
      <span className="btn-label">{children}</span>
      {!loading && rightIcon && <span className="btn-icon">{rightIcon}</span>}
    </button>
  );
}
