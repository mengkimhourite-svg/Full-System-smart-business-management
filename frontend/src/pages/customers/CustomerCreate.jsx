import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import CustomerForm from '../../components/business/CustomerForm.jsx';
import { useMutation } from '../../hooks/useAsync.js';
import { createCustomer } from '../../services/customerApi.js';
import { useTranslation } from 'react-i18next';

export default function CustomerCreate() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [error, setError] = useState(null);
  const { mutate: create, loading } = useMutation(createCustomer);

  const handleSubmit = async (values) => {
    setError(null);
    try {
      await create(values);
      navigate('/customers');
    } catch (err) {
      setError(err.message || 'Could not create customer.');
    }
  };

  return (
    <div>
      <PageHeader
        title={t('customers.addCustomer')}
        
        actions={<Button variant="outline" onClick={() => navigate('/customers')}>{t('common.back')}</Button>}
      />
      {error && (
        <Alert variant="danger" className="login-alert">
          {error}
        </Alert>
      )}
      <Card>
        <CustomerForm
          submitting={loading}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/customers')}
        />
      </Card>
    </div>
  );
}
