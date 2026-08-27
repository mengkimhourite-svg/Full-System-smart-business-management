import React, { useState } from 'react';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import { BRANCH_STATUSES } from '../../services/branchApi.js';
import { validatePhone } from '../../utils/validation.js';
import { normalizePhone, handlePhoneInput } from '../../utils/format.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY = {
  name: '',
  location: '',
  phone: '',
  contact_name: '',
  email: '',
  status: 'active',
  business: '',
};

export default function BranchForm({ initialValues, onSubmit, submitting = false, submitLabel = 'Save', error }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [errors, setErrors] = useState({});

  const updateField = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!values.name.trim()) next.name = 'Name is required.';
    if (!values.email.trim()) next.email = 'Email is required.';
    else if (!EMAIL_RE.test(values.email)) next.email = 'Enter a valid email address.';
    if (!values.status) next.status = 'Select a status.';
    if (values.phone) {
      const phoneErr = validatePhone(values.phone);
      if (phoneErr) next.phone = phoneErr;
    }
    return next;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      name: values.name.trim(),
      location: values.location.trim(),
      phone: normalizePhone(values.phone),
      contact_name: values.contact_name.trim(),
      email: values.email.trim(),
      status: values.status,
      business: values.business.trim(),
    };
    onSubmit(payload);
  };

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      {error && (
        <Alert variant="danger" className="login-alert form-field-wide">
          {error}
        </Alert>
      )}

      <Input
        label="Branch Name"
        required
        value={values.name}
        onChange={updateField('name')}
        error={errors.name}
      />
      <Input
        label="Business"
        placeholder="Business name (free text)"
        value={values.business}
        onChange={updateField('business')}
        helperText="Business this branch belongs to."
      />
      <Input
        label="Location"
        value={values.location}
        onChange={updateField('location')}
      />
      <Input
        label="Contact Name"
        value={values.contact_name}
        onChange={updateField('contact_name')}
      />
      <Input
        label="Phone"
        type="tel"
        value={values.phone}
        onChange={(e) => { setValues((v) => ({ ...v, phone: handlePhoneInput(e) })); setErrors((er) => ({ ...er, phone: undefined })); }}
        error={errors.phone}
        placeholder="+855 12 345 678"
      />
      <Input
        label="Email"
        type="email"
        required
        value={values.email}
        onChange={updateField('email')}
        error={errors.email}
      />
      <Select
        label="Status"
        required
        options={BRANCH_STATUSES}
        value={values.status}
        onChange={updateField('status')}
        error={errors.status}
      />

      <div className="form-actions form-field-wide">
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
