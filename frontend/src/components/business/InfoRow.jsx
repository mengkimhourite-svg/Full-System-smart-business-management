import React from 'react';

/* Label/value row used inside detail info panels. */
export default function InfoRow({ label, value, children }) {
  return (
    <div className="info-row">
      <span className="info-row-label">{label}</span>
      <span className="info-row-value">{children ?? value}</span>
    </div>
  );
}
