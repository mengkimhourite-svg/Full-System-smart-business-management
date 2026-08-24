import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Loading from '../../components/common/Loading.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getCategory, updateCategory, getCategories } from '../../services/categoryApi.js';

export default function CategoryEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: category, loading } = useAsync(() => getCategory(id), [id]);
  const { data: categories = [] } = useAsync(() => getCategories({}), []);

  if (loading) return <Loading variant="page" />;

  if (!category) {
    return (
      <EmptyState
        icon={<Icon name="products" size={36} />}
        title="Category not found"
        description="This category may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/categories')}>Back to Categories</Button>}
      />
    );
  }

  // Render the form as a child so hooks above always run.
  return <CategoryEditForm id={id} category={category} categories={categories} navigate={navigate} />;
}

function CategoryEditForm({ id, category, categories, navigate }) {
  const [form, setForm] = React.useState({
    name: category.name || '',
    slug: category.slug || '',
    description: category.description || '',
    parent_id: category.parent_id != null ? String(category.parent_id) : '',
  });
  const [errors, setErrors] = React.useState({});
  const [error, setError] = React.useState(null);
  const [loading, setLoading] = React.useState(false);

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
    if (form.parent_id && Number(form.parent_id) === Number(id)) {
      next.parent_id = 'A category cannot be its own parent.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setError(null);
    try {
      await updateCategory(id, {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim(),
        parent_id: form.parent_id ? Number(form.parent_id) : null,
      });
      navigate('/categories');
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setError(err.message || 'Could not update category.');
    } finally {
      setLoading(false);
    }
  };

  const parentOptions = categories
    .filter((c) => c.id !== Number(id))
    .map((c) => ({ value: String(c.id), label: c.name }));

  return (
    <div>
      <PageHeader
        title="Edit Category"
        description={category.name}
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
              Save Changes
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

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
