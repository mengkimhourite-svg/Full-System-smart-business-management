import React from 'react';

/* Accessible, token-driven tooltip wrapper.
   Renders a small label on hover AND keyboard focus (focus-within) so that
   icon-only actions are discoverable without a pointer. The visible child
   keeps its own semantics (e.g. a real <button> with aria-label). */
export default function Tooltip({ label, position = 'top', children, className = '' }) {
  if (!label) return children;
  return (
    <span
      className={`tooltip ${className}`.trim()}
      data-tooltip={label}
      data-tooltip-pos={position}
    >
      {children}
    </span>
  );
}
