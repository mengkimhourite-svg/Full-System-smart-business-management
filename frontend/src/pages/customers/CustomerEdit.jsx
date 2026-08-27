import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Loading from '../../components/common/Loading.jsx';
import CustomerForm from '../../components/business/CustomerForm.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getCustomer, updateCustomer } from '../../services/customerApi.js';
import { useTranslation } from 'react-i18next';

export default function CustomerEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const email = decodeURIComponent(id || '');
  const { t } = useTranslation();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: customer, loading } = useAsync(() => getCustomer(email), [email]);

  if (loading) return <Loading variant="page" />;

  if (!customer) {
    return (
      <EmptyState
        icon={<Icon name="customers" size={36} />}
        title="Customer not found"
        description="This customer may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/customers')}>Back to Customers</Button>}
      />
    );
  }

  const initialValues = {
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    address: customer.address || '',
    status: customer.status,
    notes: customer.notes || '',
  };

  const handleSubmit = async (values) => {
    setError('');
    setSaving(true);
    try {
      await updateCustomer(email, values);
      navigate(`/customers/${id}`);
    } catch (err) {
      setError(err.message || 'Failed to update customer. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('customers.editCustomer')}
        description={customer.name}
        actions={<Button variant="outline" onClick={() => navigate(`/customers/${id}`)}>{t('common.back')}</Button>}
      />
      <Card>
        {error && <Alert variant="danger" className="mb-4">{error}</Alert>}
        <CustomerForm
          initialValues={initialValues}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/customers/${id}`)}
          loading={saving}
        />
      </Card>
    </div>
  );
}
