import React from 'react';
import { useTranslation } from 'react-i18next';
import ActionButtons from './ActionButtons.jsx';

/* Standard, consistent row-action control used across all management tables.
   Compact icon buttons with tooltips for View, Edit, and Delete actions. */
export default function RowActions({
  onView,
  onEdit,
  onDelete,
  viewLabel,
  editLabel,
  deleteLabel,
  size = 'sm',
}) {
  const { t } = useTranslation();

  const resolvedViewLabel = viewLabel ?? t('common.viewDetails');
  const resolvedEditLabel = editLabel ?? t('common.edit');
  const resolvedDeleteLabel = deleteLabel ?? t('common.delete');

  return (
    <div className="table-actions-cell">
      <ActionButtons
        onView={onView}
        onEdit={onEdit}
        onDelete={onDelete}
        viewLabel={resolvedViewLabel}
        editLabel={resolvedEditLabel}
        deleteLabel={resolvedDeleteLabel}
        size={size}
      />
    </div>
  );
}
