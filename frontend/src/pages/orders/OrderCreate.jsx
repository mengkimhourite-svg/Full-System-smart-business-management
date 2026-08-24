import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import OrderForm from '../../components/business/OrderForm.jsx';
import { useMutation } from '../../hooks/useAsync.js';
import { createOrder } from '../../services/orderApi.js';

export default function OrderCreate() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const { mutate: create, loading } = useMutation(createOrder);

  const handleSubmit = async (values) => {
    setError(null);
    try {
      await create(values);
      navigate('/orders');
    } catch (err) {
      setError(err.message || 'Could not create order.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Create Order"
        
        actions={<Button variant="outline" onClick={() => navigate('/orders')}>Back</Button>}
      />
      {error && (
        <Alert variant="danger" className="login-alert">
          {error}
        </Alert>
      )}
      <Card>
        <OrderForm submitting={loading} onSubmit={handleSubmit} onCancel={() => navigate('/orders')} />
      </Card>
    </div>
  );
}
