import React from 'react';
import Button from '../Button.jsx';

/* Page-level action button (e.g. page header primary / secondary actions).
   This is the shared, canonical button for high-level actions so every page
   uses exactly the same control instead of re-inventing button styles. */
const ActionButton = React.forwardRef(function ActionButton(props, ref) {
  return <Button ref={ref} {...props} />;
});

export default ActionButton;
