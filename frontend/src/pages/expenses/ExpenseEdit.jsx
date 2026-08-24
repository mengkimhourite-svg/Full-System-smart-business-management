import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import Alert from '../../components/common/Alert.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Loading from '../../components/common/Loading.jsx';
import ExpenseForm from './ExpenseForm.jsx';
import { useAsync, useMutation } from '../../hooks/useAsync.js';
import { getExpense, updateExpense } from '../../services/expenseApi.js';

export default function ExpenseEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  const { data: expense, loading } = useAsync(() => getExpense(id), [id]);
  const { mutate: update, loading: saving } = useMutation(updateExpense);

  if (loading) return <Loading variant="page" />;

  if (!expense) {
    return (
      <EmptyState
        icon={<Icon name="reports" size={36} />}
        title="Expense not found"
        description="This expense may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/expenses')}>Back to Expenses</Button>}
      />
    );
  }

  const initialValues = {
    title: expense.title,
    category: expense.category,
    amount: expense.amount,
    date: expense.date,
    note: expense.note || '',
  };

  const handleSubmit = async (values) => {
    setError(null);
    try {
      await update(id, values);
      navigate('/expenses');
    } catch (err) {
      setError(err.message || 'Could not update expense.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Edit Expense"
        description={expense.title}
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
        <ExpenseForm
          initial={initialValues}
          submitting={saving}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/expenses')}
        />
      </Card>
    </div>
  );
}
