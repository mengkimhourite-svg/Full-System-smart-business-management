import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Icon from '../../components/common/Icon.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Loading from '../../components/common/Loading.jsx';
import Alert from '../../components/common/Alert.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getSupplier, updateSupplier } from '../../services/supplierApi.js';
import { validatePhone } from '../../utils/validation.js';
import { normalizePhone, handlePhoneInput } from '../../utils/format.js';

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export default function SupplierEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: supplier, loading } = useAsync(() => getSupplier(id), [id]);

  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Loading variant="page" />;

  if (!supplier) {
    return (
      <EmptyState
        icon={<Icon name="customers" size={36} />}
        title="Supplier not found"
        description="This supplier may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/suppliers')}>Back to Suppliers</Button>}
      />
    );
  }

  const initial = {
    name: supplier.name,
    contact_name: supplier.contact_name || '',
    email: supplier.email || '',
    phone: supplier.phone || '',
    address: supplier.address || '',
    status: supplier.status || 'active',
  };

  const current = values || initial;

  const update = (field) => (e) => {
    const val = e.target.value;
    if (!values) setValues(initial);
    setValues((v) => ({ ...(v || initial), [field]: val }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = (v) => {
    const next = {};
    if (!v.name.trim()) next.name = 'Name is required.';
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))
      next.email = 'Enter a valid email address.';
    if (v.phone) {
      const phoneErr = validatePhone(v.phone);
      if (phoneErr) next.phone = phoneErr;
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = values || initial;
    const next = validate(v);
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await updateSupplier(id, { ...v, phone: normalizePhone(v.phone) });
      navigate(`/suppliers/${id}`);
    } catch (err) {
      setError(err.message || 'Could not update supplier.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Edit Supplier"
        description={supplier.name}
        actions={<Button variant="outline" onClick={() => navigate(`/suppliers/${id}`)}>Back</Button>}
      />
      {error && (
        <Alert variant="danger" className="login-alert">
          {error}
        </Alert>
      )}
      <Card>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <Input label="Name" required value={current.name} onChange={update('name')} error={errors.name} />
            <Input label="Contact Name" value={current.contact_name} onChange={update('contact_name')} />
            <Input label="Email" type="email" value={current.email} onChange={update('email')} error={errors.email} />
            <Input label="Phone" type="tel" value={current.phone} onChange={(e) => { const val = handlePhoneInput(e); if (!values) setValues(initial); setValues((v) => ({ ...(v || initial), phone: val })); setErrors((prev) => ({ ...prev, phone: undefined })); }} error={errors.phone} placeholder="+855 12 345 678" />
            <div className="field-full">
              <Input label="Address" value={current.address} onChange={update('address')} />
            </div>
            <Select
              label="Status"
              options={STATUS_OPTIONS}
              value={current.status}
              onChange={update('status')}
            />
          </div>
          <div className="form-actions">
            <Button type="submit" loading={submitting}>
              Save Changes
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate(`/suppliers/${id}`)}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
