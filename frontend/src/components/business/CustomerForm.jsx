import React, { useState } from 'react';
import Input from '../common/Input.jsx';
import Select from '../common/Select.jsx';
import Button from '../common/Button.jsx';
import Alert from '../common/Alert.jsx';
import { validateRequired, validateEmail, validatePhone } from '../../utils/validation.js';
import { normalizePhone, handlePhoneInput } from '../../utils/format.js';
import { CUSTOMER_STATUSES } from '../../services/reference.js';
import { useTranslation } from 'react-i18next';

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  address: '',
  status: 'Active',
};

export default function CustomerForm({ initialValues, onSubmit, onCancel, submitting = false }) {
  const { t } = useTranslation();
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);

  const setField = (key, val) => {
    setValues((v) => ({ ...v, [key]: val }));
    setMessage(null);
  };

  const validate = () => {
    const e = {};
    e.name = validateRequired(values.name, t('customers.fullName'));
    e.email = validateEmail(values.email);
    e.phone = validatePhone(values.phone);
    return Object.fromEntries(Object.entries(e).filter(([, v]) => v));
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setMessage({ type: 'danger', text: t('customers.pleaseCorrect') });
      return;
    }
    setMessage({ type: 'success', text: t('customers.formValidated') });
    onSubmit?.({ ...values, phone: normalizePhone(values.phone) });
  };

  const handleReset = () => {
    setValues({ ...EMPTY, ...initialValues });
    setErrors({});
    setMessage(null);
  };

  return (
    <form className="business-form" onSubmit={handleSubmit} noValidate>
      {message && (
        <Alert variant={message.type} className="form-alert">
          {message.text}
        </Alert>
      )}

      <div className="form-grid">
        <Input
          label={t('customers.fullName')}
          required
          value={values.name}
          onChange={(e) => setField('name', e.target.value)}
          error={errors.name}
          placeholder={t('customers.namePlaceholder')}
        />
        <Input
          label={t('common.field.email')}
          type="email"
          value={values.email}
          onChange={(e) => setField('email', e.target.value)}
          error={errors.email}
          placeholder="name@example.com"
        />
        <Input
          label={t('common.field.phone')}
          type="tel"
          value={values.phone}
          onChange={(e) => setField('phone', handlePhoneInput(e))}
          error={errors.phone}
          placeholder="+855 12 345 678"
        />
        <Select
          label={t('common.field.status')}
          options={CUSTOMER_STATUSES}
          value={values.status}
          onChange={(e) => setField('status', e.target.value)}
        />
      </div>

      <div className="field field-full">
        <label className="field-label" htmlFor="customer-address">
          {t('customers.address')}
        </label>
        <textarea
          id="customer-address"
          className="form-control"
          rows={2}
          value={values.address}
          onChange={(e) => setField('address', e.target.value)}
          placeholder={t('customers.addressPlaceholder')}
        />
      </div>

      <div className="form-actions">
        <Button type="submit" loading={submitting}>
          {t('common.save')}
        </Button>
        <Button type="button" variant="ghost" onClick={handleReset}>
          {t('common.reset')}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}
