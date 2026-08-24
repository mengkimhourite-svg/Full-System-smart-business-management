import React from 'react';

/* Consistent vertical block separator between major page sections. */
export default function PageSection({ children, className = '', title, ...rest }) {
  return (
    <section className={`page-section ${className}`.trim()} {...rest}>
      {title && <h2 className="section-title">{title}</h2>}
      {children}
    </section>
  );
}
