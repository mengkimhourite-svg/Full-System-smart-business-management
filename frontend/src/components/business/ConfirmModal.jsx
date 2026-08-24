import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import Icon from '../common/Icon.jsx';

/* Generic confirmation dialog built on the existing Modal. UI-only — the
   caller decides what (if anything) happens on confirm. */
export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation();
  const danger = variant === 'danger';
  const resolvedTitle = title ?? t('common.modal.areYouSure');
  const resolvedMessage = message ?? t('common.modal.deleteMessage');
  const resolvedConfirm = confirmLabel ?? t('common.confirm');
  const resolvedCancel = cancelLabel ?? t('common.cancel');
  return (
    <Modal open={open} onClose={onCancel} title={resolvedTitle} footer={null} className="confirm-dialog">
      <div className="confirm-dialog-body">
        {danger && (
          <span className="confirm-dialog-icon" aria-hidden="true">
            <Icon name="trash" size={20} />
          </span>
        )}
        <p className="confirm-message">{resolvedMessage}</p>
      </div>
      <div className="confirm-actions">
        <Button variant="outline" onClick={onCancel} disabled={loading}>
          {resolvedCancel}
        </Button>
        <Button variant={variant} onClick={onConfirm} loading={loading}>
          {resolvedConfirm}
        </Button>
      </div>
    </Modal>
  );
}
