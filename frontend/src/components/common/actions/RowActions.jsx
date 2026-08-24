import React from 'react';
import { useTranslation } from 'react-i18next';
import IconButton from './IconButton.jsx';
import ActionMenu from './ActionMenu.jsx';
import ActionGroup from './ActionGroup.jsx';

/* Standard, consistent row-action control used across all management tables.
   Visible icon buttons: View (eye) and Edit (pencil).
   Everything else — including the destructive Delete — lives inside the
   "more" (kebab) menu, with destructive items separated at the bottom. */
export default function RowActions({
  onView,
  onEdit,
  onDelete,
  moreItems = [],
  menuLabel = 'More actions',
  viewLabel,
  editLabel,
  size = 'md',
}) {
  const { t } = useTranslation();
  const resolvedViewLabel = viewLabel ?? t('common.viewDetails');
  const resolvedEditLabel = editLabel ?? t('common.edit');
  const menuItems = [
    ...moreItems,
    ...(onDelete
      ? [{ divider: true }, { label: t('common.delete'), icon: 'trash', danger: true, onClick: onDelete }]
      : []),
  ];

  const hasVisible = onView || onEdit;
  const hasMenu = menuItems.length > 0;

  if (!hasVisible && !hasMenu) return null;

  return (
    <ActionGroup className="row-actions">
      {onView && (
        <IconButton icon="eye" label={resolvedViewLabel} variant="neutral" size={size} onClick={onView} />
      )}
      {onEdit && (
        <IconButton icon="pencil" label={resolvedEditLabel} variant="neutral" size={size} onClick={onEdit} />
      )}
      {hasMenu && <ActionMenu items={menuItems} label={menuLabel} size={size} />}
    </ActionGroup>
  );
}
