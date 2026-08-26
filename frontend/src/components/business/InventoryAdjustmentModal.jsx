import React, { useState } from 'react';
import Modal from '../common/Modal.jsx';
import Input from '../common/Input.jsx';
import Select from '../common/Select.jsx';
import Button from '../common/Button.jsx';
import Alert from '../common/Alert.jsx';
import { validateRequired, validateNumber } from '../../utils/validation.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getProducts } from '../../services/productApi.js';
import { ADJUSTMENT_TYPES } from '../../services/reference.js';

export default function InventoryAdjustmentModal({ open, product, defaultType, onClose, onConfirm }) {
  const { data: productList = [] } = useAsync(() => getProducts(), []);
  const PRODUCT_NAMES = productList.map((p) => p.name);
  const [step, setStep] = useState('form');
  const [values, setValues] = useState({
    product: product || '',
    type: defaultType || '',
    quantity: '',
    reason: '',
    reference: '',
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);

  const reset = () => {
    setStep('form');
    setValues({ product: product || '', type: defaultType || '', quantity: '', reason: '', reference: '' });
    setErrors({});
    setMessage(null);
  };

  const setField = (key, val) => {
    setValues((v) => ({ ...v, [key]: val }));
    setMessage(null);
  };

  const validate = () => {
    const e = {};
    e.product = validateRequired(values.product, 'Product');
    e.type = validateRequired(values.type, 'Adjustment type');
    e.quantity = validateNumber(values.quantity, { min: 1, label: 'Quantity' });
    e.reason = validateRequired(values.reason, 'Reason');
    return Object.fromEntries(Object.entries(e).filter(([, v]) => v));
  };

  const handleContinue = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setMessage({ type: 'danger', text: 'Please correct the highlighted fields.' });
      return;
    }
    setMessage(null);
    setStep('confirm');
  };

  const handleConfirm = () => {
    onConfirm?.(values);
    reset();
    onClose();
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={step === 'confirm' ? 'Confirm Adjustment' : 'Inventory Adjustment'}
      footer={null}
    >
      {step === 'form' ? (
        <form className="business-form" onSubmit={handleContinue} noValidate>
          {message && (
            <Alert variant={message.type} className="form-alert">
              {message.text}
            </Alert>
          )}
          <div className="form-grid">
            <Select
              label="Product"
              required
              options={PRODUCT_NAMES}
              value={values.product}
              onChange={(e) => setField('product', e.target.value)}
              error={errors.product}
              disabled={!!product}
            />
            <Select
              label="Adjustment Type"
              required
              options={ADJUSTMENT_TYPES}
              value={values.type}
              onChange={(e) => setField('type', e.target.value)}
              error={errors.type}
            />
            <Input
              label="Quantity"
              required
              type="number"
              value={values.quantity}
              onChange={(e) => setField('quantity', e.target.value)}
              error={errors.quantity}
              placeholder="0"
            />
            <Input
              label="Reference"
              value={values.reference}
              onChange={(e) => setField('reference', e.target.value)}
              placeholder="e.g. PO-1042"
            />
          </div>
          <div className="field field-full">
            <label className="field-label" htmlFor="adjust-reason">
              Reason
            </label>
            <input
              id="adjust-reason"
              className="form-control"
              value={values.reason}
              onChange={(e) => setField('reason', e.target.value)}
              placeholder="Reason for adjustment"
            />
            {errors.reason && <p className="field-error-text">{errors.reason}</p>}
          </div>

          <div className="form-actions">
            <Button type="submit">Continue</Button>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div>
          <p className="confirm-message">
            Please review the adjustment below. This action cannot be undone.
          </p>
          <div className="info-grid">
            <div className="info-row">
              <span className="info-row-label">Product</span>
              <span className="info-row-value">{values.product}</span>
            </div>
            <div className="info-row">
              <span className="info-row-label">Type</span>
              <span className="info-row-value">{values.type}</span>
            </div>
            <div className="info-row">
              <span className="info-row-label">Quantity</span>
              <span className="info-row-value">{values.quantity}</span>
            </div>
            <div className="info-row">
              <span className="info-row-label">Reason</span>
              <span className="info-row-value">{values.reason}</span>
            </div>
            {values.reference && (
              <div className="info-row">
                <span className="info-row-label">Reference</span>
                <span className="info-row-value">{values.reference}</span>
              </div>
            )}
          </div>
          <div className="confirm-actions">
            <Button variant="outline" onClick={() => setStep('form')}>
              Back
            </Button>
            <Button variant="primary" onClick={handleConfirm}>
              Confirm Adjustment
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
