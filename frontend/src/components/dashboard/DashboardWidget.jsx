import React from 'react';
import DragHandle from './DragHandle.jsx';

/* A single draggable dashboard widget. Wraps the supplied `node` (a Card or
   StatCard) and renders the hover/focus drag handle. The handle — not the card
   body — is the drag target, so buttons, links, charts and tables inside the
   card keep working normally. */
export default function DashboardWidget({
  id,
  label,
  span,
  node,
  disabled,
  onHandlePointerDown,
  onHandleKeyDown,
  registerHandle,
}) {
  return (
    <div className="dashboard-grid__item" data-id={id} style={{ '--span': span }} role="listitem">
      <div className="dashboard-widget">
        {!disabled && (
          <DragHandle
            label={label}
            onPointerDown={(e) => onHandlePointerDown(e, { id, span, label })}
            onKeyDown={(e) => onHandleKeyDown(e, id)}
            innerRef={registerHandle}
          />
        )}
        {node}
      </div>
    </div>
  );
}
