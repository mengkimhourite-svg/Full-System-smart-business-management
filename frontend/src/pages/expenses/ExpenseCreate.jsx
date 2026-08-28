import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import ExpenseForm from './ExpenseForm.jsx';
import { useMutation } from '../../hooks/useAsync.js';
import { createExpense } from '../../services/expenseApi.js';
import { useTranslation } from 'react-i18next';

export default function ExpenseCreate() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [error, setError] = useState(null);
  const { mutate: create, loading } = useMutation(createExpense);

  const handleSubmit = async (values) => {
    setError(null);
    try {
      await create(values);
      navigate('/expenses');
    } catch (err) {
      setError(err.message || 'Could not create expense.');
    }
  };

  return (
    <div>
      <PageHeader
        title={t('expenses.addTitle')}
        
        actions={
          <Button variant="outline" onClick={() => navigate('/expenses')}>
            <Icon name="arrow-left" size={16} />
            Back
          </Button>
        }
      />
      {error && (
        <Alert variant="danger" className="login-alert">
          {error}
        </Alert>
      )}
      <Card>
        <ExpenseForm submitting={loading} onSubmit={handleSubmit} onCancel={() => navigate('/expenses')} />
      </Card>
    </div>
  );
}
