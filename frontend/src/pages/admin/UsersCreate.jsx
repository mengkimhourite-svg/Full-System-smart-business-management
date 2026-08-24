import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useAsync, useMutation } from '../../hooks/useAsync.js';
import { createUser, USER_STATUSES } from '../../services/userApi.js';
import { getRoles } from '../../services/roleApi.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function UsersCreate() {
  const navigate = useNavigate();
  const { data: roles = [] } = useAsync(() => getRoles(), []);

  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    role_id: '',
    status: 'active',
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);

  const { mutate: create, loading } = useMutation(createUser);

  const roleOptions = roles.map((r) => ({ value: r.id, label: r.name }));

  const update = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!values.name.trim()) next.name = 'Name is required.';
    if (!values.email.trim()) next.email = 'Email is required.';
    else if (!EMAIL_RE.test(values.email)) next.email = 'Enter a valid email address.';
    if (!values.password) next.password = 'Password is required.';
    else if (values.password.length < 6) next.password = 'Password must be at least 6 characters.';
    if (!values.role_id) next.role_id = 'Select a role.';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    const role = roles.find((r) => r.id === Number(values.role_id));
    try {
      await create({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        role_id: Number(values.role_id),
        role_name: role?.name,
        role_slug: role?.slug,
        status: values.status,
      });
      navigate('/admin/users');
    } catch (err) {
      setError(err.message || 'Could not create user.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Add User"
        
        actions={
          <Button variant="outline" onClick={() => navigate('/admin/users')}>
            Back
          </Button>
        }
      />

      {error && (
        <Alert variant="danger" className="login-alert">
          {error}
        </Alert>
      )}

      <Card>
        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <Input
            label="Full Name"
            required
            value={values.name}
            onChange={update('name')}
            error={errors.name}
            placeholder="Jane Doe"
          />
          <Input
            label="Email"
            type="email"
            required
            value={values.email}
            onChange={update('email')}
            error={errors.email}
            placeholder="jane@smartbiz.test"
          />
          <Input
            label="Password"
            type="password"
            required
            value={values.password}
            onChange={update('password')}
            error={errors.password}
            placeholder="At least 6 characters"
          />
          <Select
            label="Role"
            required
            placeholder="Select a role"
            options={roleOptions}
            value={values.role_id}
            onChange={update('role_id')}
            error={errors.role_id}
          />
          <Select
            label="Status"
            options={USER_STATUSES}
            value={values.status}
            onChange={update('status')}
          />

          <div className="form-actions">
            <Button type="button" variant="outline" onClick={() => navigate('/admin/users')}>
              Cancel
            </Button>
            <Button type="submit" loading={loading} leftIcon={<Icon name="customers" size={18} />}>
              Create User
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
