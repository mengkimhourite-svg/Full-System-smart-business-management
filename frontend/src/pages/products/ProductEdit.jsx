import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Loading from '../../components/common/Loading.jsx';
import ProductForm from '../../components/business/ProductForm.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getProduct, updateProduct } from '../../services/productApi.js';
import { useTranslation } from 'react-i18next';

export default function ProductEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: product, loading, refetch } = useAsync(() => getProduct(id), [id]);

  if (loading) return <Loading variant="page" />;

  if (!product) {
    return (
      <EmptyState
        icon={<Icon name="products" size={36} />}
        title={t('products.productNotFound')}
        description={t('products.productNotFoundDesc')}
        action={<Button onClick={() => navigate('/products')}>{t('common.back')}</Button>}
      />
    );
  }

  const initialValues = {
    name: product.name,
    sku: product.sku,
    category: product.category,
    description: product.description || '',
    price: product.price,
    cost: product.cost || '',
    stock: product.stock,
    min: product.min ?? 0,
    status: product.status,
    image_url: product.image_url,
  };

  const handleSubmit = async (values) => {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await updateProduct(id, values);
      setSuccess('Product updated successfully!');
      await refetch();
      setTimeout(() => navigate('/products'), 1000);
    } catch (err) {
      setError(err.message || 'Failed to update product. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('products.editProduct')}
        description={product.name}
        actions={<Button variant="outline" onClick={() => navigate('/products')}>{t('common.back')}</Button>}
      />
      <Card>
        {error && <Alert variant="danger" className="mb-4">{error}</Alert>}
        {success && <Alert variant="success" className="mb-4">{success}</Alert>}
        <ProductForm
          initialValues={initialValues}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/products')}
          submitting={saving}
        />
      </Card>
    </div>
  );
}
