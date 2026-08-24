import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../Modal.jsx';
import Button from '../Button.jsx';
import Icon from '../Icon.jsx';

/* Canonical confirmation dialog for destructive (and other) actions.
   Used everywhere a destructive action needs a second confirmation.
   The confirm button clearly communicates danger and supports a loading
   state to prevent duplicate submissions. */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  danger = true,
  icon,
  loading = false,
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation();
  const resolvedTitle = title ?? t('common.modal.areYouSure');
  const resolvedMessage = message ?? t('common.modal.deleteMessage');
  const resolvedConfirm = confirmLabel ?? t('common.delete');
  const resolvedCancel = cancelLabel ?? t('common.cancel');
  return (
    <Modal open={open} onClose={onCancel} title={resolvedTitle} footer={null} className="confirm-dialog">
      <div className="confirm-dialog-body">
        {danger && (
          <span className="confirm-dialog-icon" aria-hidden="true">
            <Icon name={icon || 'trash'} size={20} />
          </span>
        )}
        <p className="confirm-message">{resolvedMessage}</p>
      </div>
      <div className="confirm-actions">
        <Button variant="outline" onClick={onCancel} disabled={loading}>
          {resolvedCancel}
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
          {resolvedConfirm}
        </Button>
      </div>
    </Modal>
  );
}
