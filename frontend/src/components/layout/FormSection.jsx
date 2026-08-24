import React from 'react';

/* Grouped form block with consistent spacing and surface treatment. */
export default function FormSection({ title, description, children, className = '', ...rest }) {
  return (
    <section className={`form-section ${className}`.trim()} {...rest}>
      {(title || description) && (
        <header className="form-section-head">
          {title && <h3 className="form-section-title">{title}</h3>}
          {description && <p className="form-section-desc">{description}</p>}
        </header>
      )}
      {children}
    </section>
  );
}
