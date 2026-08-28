import React from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon.jsx';

/* The only element that initiates a widget drag. It is hidden until the
   widget is hovered or focused, uses the existing icon set (never emoji), and
   is fully keyboard accessible. */
export default function DragHandle({ label, onPointerDown, onKeyDown, innerRef }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      ref={innerRef}
      className="dashboard-widget__handle"
      aria-label={`Drag ${label} widget`}
      title={t('components.dragHandle')}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      <Icon name="drag" size={16} />
    </button>
  );
}
