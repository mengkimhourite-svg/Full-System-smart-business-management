import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Alert from '../../components/common/Alert.jsx';
import { useMutation } from '../../hooks/useAsync.js';
import { createSupplier } from '../../services/supplierApi.js';
import { validatePhone } from '../../utils/validation.js';
import { normalizePhone, handlePhoneInput } from '../../utils/format.js';

const EMPTY = {
  name: '',
  contact_name: '',
  email: '',
  phone: '',
  address: '',
  status: 'active',
};

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export default function SupplierCreate() {
  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const { mutate: create, loading } = useMutation(createSupplier);

  const update = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!values.name.trim()) next.name = 'Name is required.';
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
      next.email = 'Enter a valid email address.';
    if (values.phone) {
      const phoneErr = validatePhone(values.phone);
      if (phoneErr) next.phone = phoneErr;
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const next = validate();
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    try {
      await create({ ...values, phone: normalizePhone(values.phone) });
      navigate('/suppliers');
    } catch (err) {
      setError(err.message || 'Could not create supplier.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Add Supplier"
        
        actions={<Button variant="outline" onClick={() => navigate('/suppliers')}>Back</Button>}
      />
      {error && (
        <Alert variant="danger" className="login-alert">
          {error}
        </Alert>
      )}
      <Card>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <Input label="Name" required value={values.name} onChange={update('name')} error={errors.name} />
            <Input label="Contact Name" value={values.contact_name} onChange={update('contact_name')} />
            <Input label="Email" type="email" value={values.email} onChange={update('email')} error={errors.email} />
            <Input label="Phone" type="tel" value={values.phone} onChange={(e) => { setValues((v) => ({ ...v, phone: handlePhoneInput(e) })); setErrors((prev) => ({ ...prev, phone: undefined })); }} error={errors.phone} placeholder="+855 12 345 678" />
            <div className="field-full">
              <Input label="Address" value={values.address} onChange={update('address')} />
            </div>
            <Select
              label="Status"
              options={STATUS_OPTIONS}
              value={values.status}
              onChange={update('status')}
            />
          </div>
          <div className="form-actions">
            <Button type="submit" loading={loading}>
              Save Supplier
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/suppliers')}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
