import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Badge from '../../components/common/Badge.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import {
  getRole,
  updateRole,
  deleteRole,
  getPermissions,
  assignPermission,
  removePermission,
} from '../../services/roleApi.js';

export default function RolesEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: role, loading, error: loadError, refetch } = useAsync(() => getRole(id), [id]);
  const { data: permissions = [] } = useAsync(() => getPermissions(), []);

  const [values, setValues] = useState(null);
  const [permError, setPermError] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const rolePermissions = role?.permissions || [];

  useEffect(() => {
    if (role) {
      setValues({ name: role.name, slug: role.slug, description: role.description || '' });
    }
  }, [role]);

  const update = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
  };

  const togglePermission = async (slug) => {
    if (!role) return;
    setPermError(null);
    const has = rolePermissions.includes(slug);
    try {
      if (has) await removePermission(role.id, slug);
      else await assignPermission(role.id, slug);
      refetch();
    } catch (err) {
      setPermError(err.message || 'Could not update permission.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!values.name.trim()) {
      setError('Name is required.');
      return;
    }
    if (!values.slug.trim()) {
      setError('Slug is required.');
      return;
    }
    setSaving(true);
    try {
      await updateRole(role.id, {
        name: values.name.trim(),
        slug: values.slug.trim(),
        description: values.description.trim(),
      });
      navigate('/admin/roles');
    } catch (err) {
      setError(err.message || 'Could not update role.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteRole(role.id);
      navigate('/admin/roles');
    } catch (err) {
      setError(err.message || 'Could not delete role.');
    }
  };

  if (loading) return <Loading variant="page" />;

  if (!role) {
    return (
      <EmptyState
        icon={<Icon name="settings" size={36} />}
        title="Role not found"
        description="This role may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/admin/roles')}>Back to Roles</Button>}
      />
    );
  }

  if (loadError) {
    return <Alert variant="danger">{loadError.message || 'Failed to load role.'}</Alert>;
  }

  return (
    <div>
      <PageHeader
        title="Edit Role"
        description={role.name}
        actions={
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
            <Badge variant="info">{(role.permissions || []).length} permissions</Badge>
            <Button variant="outline" onClick={() => navigate('/admin/roles')}>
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
      {permError && (
        <Alert variant="danger" className="login-alert">
          {permError}
        </Alert>
      )}

      <Card>
        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <Input label="Name" required value={values?.name ?? ''} onChange={update('name')} />
          <Input label="Slug" required value={values?.slug ?? ''} onChange={update('slug')} />
          <div className="form-field-wide">
            <Input
              label="Description"
              value={values?.description ?? ''}
              onChange={update('description')}
              placeholder="Short summary of this role"
            />
          </div>

          <div className="form-field-wide">
            <label className="field-label">Permissions</label>
            <div className="permission-grid">
              {permissions.map((p) => {
                const checked = rolePermissions.includes(p.slug);
                return (
                  <label
                    key={p.slug}
                    className={`permission-item ${checked ? 'is-checked' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      togglePermission(p.slug);
                    }}
                  >
                    <input type="checkbox" checked={checked} readOnly />
                    <span>{p.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="form-actions">
            <Button type="button" variant="danger" onClick={() => setDeleteTarget(role)}>
              Delete Role
            </Button>
            <div style={{ flex: 1 }} />
            <Button type="button" variant="outline" onClick={() => navigate('/admin/roles')}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Role"
        message={
          deleteTarget
            ? `Are you sure you want to delete the "${deleteTarget.name}" role? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
