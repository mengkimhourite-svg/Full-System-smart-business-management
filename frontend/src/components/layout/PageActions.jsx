import React from 'react';

/* Right-aligned action group for use inside PageHeader `actions`. Keeps page
   actions consistently aligned across every page. */
export default function PageActions({ children, className = '', ...rest }) {
  return (
    <div className={`page-actions ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
