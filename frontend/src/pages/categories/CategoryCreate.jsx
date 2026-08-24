


import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Alert from '../../components/common/Alert.jsx';
import { useAsync, useMutation } from '../../hooks/useAsync.js';
import { getCategories, createCategory } from '../../services/categoryApi.js';

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function CategoryCreate() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', slug: '', description: '', parent_id: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const { mutate: create, loading } = useMutation(createCategory);

  const { data: categories = [] } = useAsync(() => getCategories({}), []);

  const update = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'name' && !prev.slug) next.slug = slugify(value);
      return next;
    });
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Name is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setError(null);
    try {
      await create({
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim(),
        parent_id: form.parent_id ? Number(form.parent_id) : null,
      });
      navigate('/categories');
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setError(err.message || 'Could not create category.');
    }
  };

  const parentOptions = categories
    .filter((c) => c.id !== undefined)
    .map((c) => ({ value: String(c.id), label: c.name }));

  return (
    <div>
      <PageHeader
        title="Add Category"
        
        actions={<Button variant="outline" onClick={() => navigate('/categories')}>Back</Button>}
      />
      {error && (
        <Alert variant="danger" className="login-alert">
          {error}
        </Alert>
      )}
      <Card>
        <form className="business-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <Input
              label="Name"
              required
              placeholder="e.g. Beverages"
              value={form.name}
              onChange={update('name')}
              error={errors.name}
            />
            <Input
              label="Slug"
              helperText="Auto-generated from name if left blank."
              placeholder="e.g. beverages"
              value={form.slug}
              onChange={update('slug')}
              error={errors.slug}
            />
          </div>
          <div className="form-grid">
            <Select
              label="Parent Category"
              placeholder="None (top-level)"
              options={parentOptions}
              value={form.parent_id}
              onChange={update('parent_id')}
              error={errors.parent_id}
            />
            <div />
          </div>
          <Input
            label="Description"
            placeholder="Short description of this category"
            value={form.description}
            onChange={update('description')}
            error={errors.description}
          />
          <div className="form-actions">
            <Button type="submit" loading={loading}>
              Create Category
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/categories')}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
