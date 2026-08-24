import React from 'react';

/* Canonical 12-column content grid. Children align to the same global gap and
   grid lines. Give a child a span with the `span` prop (1-12) or add a
   `col-span-N` className yourself. */
export default function ContentGrid({
  cols = 12,
  gap,
  className = '',
  style,
  children,
  ...rest
}) {
  const gridStyle = {
    '--grid-cols': cols,
    ...(gap ? { '--layout-gap': gap } : {}),
    ...(style || {}),
  };
  return (
    <div className={`content-grid ${className}`.trim()} style={gridStyle} {...rest}>
      {children}
    </div>
  );
}

/* A single grid cell. `span` controls how many of the 12 columns it occupies. */
export function GridItem({ span = 12, className = '', style, children, ...rest }) {
  const safe = Math.max(1, Math.min(12, Number(span) || 12));
  return (
    <div className={`col-span-${safe} ${className}`.trim()} style={style} {...rest}>
      {children}
    </div>
  );
}
