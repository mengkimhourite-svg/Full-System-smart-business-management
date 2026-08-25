import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Alert from '../../components/common/Alert.jsx';
import Loading from '../../components/common/Loading.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { createRole, assignPermission, getPermissions } from '../../services/roleApi.js';

export default function RolesCreate() {
  const navigate = useNavigate();
  const { data: permissions = [], loading: permsLoading } = useAsync(() => getPermissions(), []);

  const [values, setValues] = useState({ name: '', slug: '', description: '' });
  const [selected, setSelected] = useState([]);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const update = (key) => (e) => {
    const val = e.target.value;
    setValues((v) => ({
      ...v,
      [key]: val,
      ...(key === 'name' && !v.slug ? { slug: val.toLowerCase().replace(/\s+/g, '_') } : {}),
    }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const togglePermission = (slug) => {
    setSelected((s) => (s.includes(slug) ? s.filter((p) => p !== slug) : [...s, slug]));
  };

  const validate = () => {
    const next = {};
    if (!values.name.trim()) next.name = 'Name is required.';
    if (!values.slug.trim()) next.slug = 'Slug is required.';
    else if (!/^[a-z0-9_]+$/.test(values.slug)) next.slug = 'Use lowercase letters, numbers, and underscores only.';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const role = await createRole({
        name: values.name.trim(),
        slug: values.slug.trim(),
        description: values.description.trim(),
      });
      for (const slug of selected) {
        await assignPermission(role.id, slug);
      }
      navigate('/admin/roles');
    } catch (err) {
      setError(err.message || 'Could not create role.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-stack">
      <PageHeader
        title="Create Role"
        actions={
          <Button variant="outline" onClick={() => navigate('/admin/roles')}>
            Back
          </Button>
        }
      />

      {error && (
        <Alert variant="danger">{error}</Alert>
      )}

      <Card>
        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <Input
            label="Name"
            required
            value={values.name}
            onChange={update('name')}
            error={errors.name}
            placeholder="e.g. Manager"
          />
          <Input
            label="Slug"
            required
            value={values.slug}
            onChange={update('slug')}
            error={errors.slug}
            placeholder="e.g. manager"
          />
          <div className="form-field-wide">
            <Input
              label="Description"
              value={values.description}
              onChange={update('description')}
              placeholder="Short summary of this role"
            />
          </div>

          <div className="form-field-wide">
            <label className="field-label">Permissions</label>
            {permsLoading ? (
              <Loading text="Loading permissions…" />
            ) : (
              <div className="permission-grid">
                {permissions.map((p) => {
                  const checked = selected.includes(p.slug);
                  return (
                    <label key={p.slug} className={`permission-item ${checked ? 'is-checked' : ''}`}>
                      <input type="checkbox" checked={checked} onChange={() => togglePermission(p.slug)} />
                      <span>{p.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="form-actions">
            <Button type="button" variant="outline" onClick={() => navigate('/admin/roles')}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create Role
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
