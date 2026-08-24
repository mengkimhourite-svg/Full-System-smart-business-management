import React from 'react';
import Icon from '../common/Icon.jsx';

/* The only element that initiates a widget drag. It is hidden until the
   widget is hovered or focused, uses the existing icon set (never emoji), and
   is fully keyboard accessible. */
export default function DragHandle({ label, onPointerDown, onKeyDown, innerRef }) {
  return (
    <button
      type="button"
      ref={innerRef}
      className="dashboard-widget__handle"
      aria-label={`Drag ${label} widget`}
      title="Drag to move"
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      <Icon name="drag" size={16} />
    </button>
  );
}
