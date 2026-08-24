import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Loading from '../../components/common/Loading.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getBrand, updateBrand } from '../../services/brandApi.js';

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function BrandEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: brand, loading } = useAsync(() => getBrand(id), [id]);

  if (loading) return <Loading variant="page" />;

  if (!brand) {
    return (
      <EmptyState
        icon={<Icon name="products" size={36} />}
        title="Brand not found"
        description="This brand may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/brands')}>Back to Brands</Button>}
      />
    );
  }

  return <BrandEditForm id={id} brand={brand} navigate={navigate} />;
}

function BrandEditForm({ id, brand, navigate }) {
  const [form, setForm] = React.useState({
    name: brand.name || '',
    slug: brand.slug || '',
    description: brand.description || '',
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
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setError(null);
    try {
      await updateBrand(id, {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim(),
      });
      navigate('/brands');
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setError(err.message || 'Could not update brand.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Edit Brand"
        description={brand.name}
        actions={<Button variant="outline" onClick={() => navigate('/brands')}>Back</Button>}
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
              placeholder="e.g. Nestlé"
              value={form.name}
              onChange={update('name')}
              error={errors.name}
            />
            <Input
              label="Slug"
              helperText="Auto-generated from name if left blank."
              placeholder="e.g. nestle"
              value={form.slug}
              onChange={update('slug')}
              error={errors.slug}
            />
          </div>
          <Input
            label="Description"
            placeholder="Short description of this brand"
            value={form.description}
            onChange={update('description')}
            error={errors.description}
          />
          <div className="form-actions">
            <Button type="submit" loading={loading}>
              Save Changes
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/brands')}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
