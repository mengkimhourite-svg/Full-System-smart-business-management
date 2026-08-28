import React from 'react';
import { useTranslation } from 'react-i18next';

/* Thin, professional placeholder shown between widgets while dragging. It
   reserves the dragged widget's span/height so the grid makes space for it. */
export default function DropIndicator({ span = 1, height }) {
  const { t } = useTranslation();
  return (
    <div
      className="dashboard-grid__item dashboard-grid__indicator"
      style={{
        '--span': span,
        height: height ? `${height}px` : undefined,
        minHeight: height ? `${height}px` : undefined,
      }}
      aria-hidden="true"
    >
      <div className="dashboard-drop-indicator">
        <span className="dashboard-drop-indicator__label">{t('components.dropIndicator')}</span>
      </div>
    </div>
  );
}
