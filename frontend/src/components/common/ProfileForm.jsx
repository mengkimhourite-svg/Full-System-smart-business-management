import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Input from './Input.jsx';
import Button from './Button.jsx';
import Icon from './Icon.jsx';
import { validateRequired, validateEmail, validatePhone } from '../../utils/validation.js';
import { normalizePhone, handlePhoneInput } from '../../utils/format.js';

export default function ProfileForm({ user, onSubmit, onCancel }) {
  const { t } = useTranslation();
  const [values, setValues] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (user) {
      setValues({
        name: user.name || '',
        username: user.username || '',
        email: user.email || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  const setField = (key, val) => {
    setValues((v) => ({ ...v, [key]: val }));
    setErrors((e) => ({ ...e, [key]: null }));
    setSuccess(false);
  };

  const validate = () => {
    const e = {};
    e.name = validateRequired(values.name, 'Full name');
    e.username = validateRequired(values.username, 'Username');
    e.email = validateRequired(values.email, 'Email') || validateEmail(values.email);
    e.phone = validatePhone(values.phone);
    return Object.fromEntries(Object.entries(e).filter(([, v]) => v));
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    setSubmitting(true);
    try {
      await onSubmit?.({ ...values, phone: normalizePhone(values.phone) });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setErrors({ submit: err.message || t('components.changePassword.profileUpdateFailed') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="profile-form" onSubmit={handleSubmit}>
      {success && (
        <div className="profile-form-success">
          <Icon name="check" size={16} />
          <span>{t('components.profileForm.profileUpdated')}</span>
        </div>
      )}

      {errors.submit && (
        <div className="profile-form-error">
          <Icon name="alert" size={16} />
          <span>{errors.submit}</span>
        </div>
      )}

      <div className="profile-form-grid">
        <Input
          label={t('components.profileForm.fullName')}
          required
          value={values.name}
          onChange={(e) => setField('name', e.target.value)}
          error={errors.name}
          placeholder={t('components.profileForm.fullNamePlaceholder')}
        />
        <Input
          label={t('components.profileForm.username')}
          required
          value={values.username}
          onChange={(e) => setField('username', e.target.value)}
          error={errors.username}
          placeholder={t('components.profileForm.usernamePlaceholder')}
        />
        <Input
          label="Email Address"
          required
          type="email"
          value={values.email}
          onChange={(e) => setField('email', e.target.value)}
          error={errors.email}
          placeholder="Enter email address"
        />
        <Input
          label="Phone Number"
          type="tel"
          value={values.phone}
          onChange={(e) => setField('phone', handlePhoneInput(e))}
          error={errors.phone}
          placeholder="+855 12 345 678"
        />
      </div>

      <div className="profile-form-actions">
        <Button type="submit" loading={submitting}>
          Save Changes
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
