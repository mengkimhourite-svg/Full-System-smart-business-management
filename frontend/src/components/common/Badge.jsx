import React from 'react';

const VARIANTS = ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral'];

export default function Badge({ variant = 'neutral', className = '', children }) {
  const v = VARIANTS.includes(variant) ? variant : 'neutral';
  const classes = ['badge', `badge-${v}`, className].filter(Boolean).join(' ');
  return <span className={classes}>{children}</span>;
}
