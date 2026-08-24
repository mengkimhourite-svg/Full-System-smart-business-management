import React from 'react';

/* Visually groups a set of actions (typically IconButtons) so they read as
   one compact control area. Small, consistent gap — never large spaces. */
export default function ActionGroup({ children, className = '' }) {
  return <div className={`action-group ${className}`.trim()}>{children}</div>;
}
