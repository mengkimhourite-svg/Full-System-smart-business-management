import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Badge from '../../components/common/Badge.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useMutation } from '../../hooks/useAsync.js';
import { getUser, updateUser, setUserStatus, deleteUser, USER_STATUSES } from '../../services/userApi.js';
import { getRoles } from '../../services/roleApi.js';
import { statusVariant } from '../../utils/format.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function UsersEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: user, loading, error: loadError } = useAsync(() => getUser(id), [id]);
  const { data: roles = [] } = useAsync(() => getRoles(), []);

  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusError, setStatusError] = useState(null);

  const { mutate: update, loading: saving } = useMutation(updateUser);
  const { mutate: changeStatus, loading: statusLoading } = useMutation(setUserStatus);
  const { mutate: remove, loading: deleting } = useMutation(deleteUser);

  const roleOptions = roles.map((r) => ({ value: r.id, label: r.name }));

  useEffect(() => {
    if (user) {
      setValues({
        name: user.name,
        email: user.email,
        password: '',
        role_id: user.role?.id != null ? String(user.role.id) : '',
        status: user.status,
      });
    }
  }, [user]);

  const updateField = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!values.name.trim()) next.name = 'Name is required.';
    if (!values.email.trim()) next.email = 'Email is required.';
    else if (!EMAIL_RE.test(values.email)) next.email = 'Enter a valid email address.';
    if (values.password && values.password.length < 6)
      next.password = 'Password must be at least 6 characters.';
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
      const payload = {
        name: values.name.trim(),
        email: values.email.trim(),
        role_id: Number(values.role_id),
        role_name: role?.name,
        role_slug: role?.slug,
        status: values.status,
      };
      if (values.password) payload.password = values.password;
      await update(id, payload);
      navigate('/admin/users');
    } catch (err) {
      setError(err.message || 'Could not update user.');
    }
  };

  const handleStatusToggle = async () => {
    setStatusError(null);
    try {
      const next = statusTarget === 'inactive' ? 'inactive' : 'active';
      await changeStatus(id, next);
      setStatusTarget(null);
      navigate('/admin/users');
    } catch (err) {
      setStatusError(err.message || 'Could not update status.');
    }
  };

  const handleDelete = async () => {
    try {
      await remove(id);
      navigate('/admin/users');
    } catch (err) {
      setError(err.message || 'Could not delete user.');
    }
  };

  if (loading) return <Loading variant="page" />;

  if (!user) {
    return (
      <EmptyState
        icon={<Icon name="customers" size={36} />}
        title="User not found"
        description="This account may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/admin/users')}>Back to Users</Button>}
      />
    );
  }

  if (loadError) {
    return <Alert variant="danger">{loadError.message || 'Failed to load user.'}</Alert>;
  }

  return (
    <div>
      <PageHeader
        title="Edit User"
        description={user.name}
        actions={
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
            <Badge variant={statusVariant(user.status)}>{user.status}</Badge>
            <Button
              variant="outline"
              onClick={() => (user.status === 'active' ? setStatusTarget('inactive') : setStatusTarget('active'))}
            >
              {user.status === 'active' ? 'Deactivate' : 'Activate'}
            </Button>
            <Button variant="outline" onClick={() => navigate('/admin/users')}>
              Back
            </Button>
          </div>
        }
      />

      {error && (
        <Alert variant="danger" className="login-alert">
          {error}
        </Alert>
      )}
      {statusError && (
        <Alert variant="danger" className="login-alert">
          {statusError}
        </Alert>
      )}

      <Card>
        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <Input
            label="Full Name"
            required
            value={values?.name ?? ''}
            onChange={updateField('name')}
            error={errors.name}
          />
          <Input
            label="Email"
            type="email"
            required
            value={values?.email ?? ''}
            onChange={updateField('email')}
            error={errors.email}
          />
          <Input
            label="New Password"
            type="password"
            value={values?.password ?? ''}
            onChange={updateField('password')}
            error={errors.password}
            helperText="Leave blank to keep the current password."
          />
          <Select
            label="Role"
            required
            placeholder="Select a role"
            options={roleOptions}
            value={values?.role_id ?? ''}
            onChange={updateField('role_id')}
            error={errors.role_id}
          />
          <Select
            label="Status"
            options={USER_STATUSES}
            value={values?.status ?? user.status}
            onChange={updateField('status')}
          />

          <div className="form-actions">
            <Button type="button" variant="danger" onClick={() => setStatusTarget('delete')}>
              Delete User
            </Button>
            <div style={{ flex: 1 }} />
            <Button type="button" variant="outline" onClick={() => navigate('/admin/users')}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>

      <ConfirmModal
        open={!!statusTarget}
        title={statusTarget === 'delete' ? 'Delete User' : 'Change Status'}
        message={
          statusTarget === 'delete'
            ? `Are you sure you want to delete "${user.name}"? This action cannot be undone.`
            : statusTarget === 'inactive'
            ? `Deactivate "${user.name}"? They will no longer be able to sign in.`
            : `Activate "${user.name}"? They will be able to sign in again.`
        }
        confirmLabel={statusTarget === 'delete' ? 'Delete' : 'Confirm'}
        variant={statusTarget === 'delete' ? 'danger' : 'primary'}
        loading={statusTarget === 'delete' ? deleting : statusLoading}
        onCancel={() => setStatusTarget(null)}
        onConfirm={statusTarget === 'delete' ? handleDelete : handleStatusToggle}
      />
    </div>
  );
}
