import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import ProductForm from '../../components/business/ProductForm.jsx';
import { useMutation } from '../../hooks/useAsync.js';
import { createProduct } from '../../services/productApi.js';

export default function ProductCreate() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const { mutate: create, loading } = useMutation(createProduct);

  const handleSubmit = async (values) => {
    setError(null);
    try {
      await create(values);
      navigate('/products');
    } catch (err) {
      setError(err.message || 'Could not create product.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Add Product"
        
        actions={<Button variant="outline" onClick={() => navigate('/products')}>Back</Button>}
      />
      {error && (
        <Alert variant="danger" className="login-alert">
          {error}
        </Alert>
      )}
      <Card>
        <ProductForm
          submitting={loading}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/products')}
        />
      </Card>
    </div>
  );
}
