import React from 'react';

/* Global page container. Wraps every authenticated page body so all pages
   share the same max width, left/right edges, and vertical rhythm. */
export default function PageContainer({ children, className = '', as: Tag = 'div', ...rest }) {
  return (
    <Tag className={`page-container ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  );
}
