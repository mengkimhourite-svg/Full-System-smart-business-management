import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getCustomerOrders } from '../../services/customerApi.js';
import { formatCurrency, formatDate } from '../../utils/format.js';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Alert from '../../components/common/Alert.jsx';
import Badge from '../../components/common/Badge.jsx';
import Icon from '../../components/common/Icon.jsx';

const statusVariant = (s) => {
  switch (s) {
    case 'Completed':
      return 'success';
    case 'Cancelled':
      return 'danger';
    default:
      return 'warning';
  }
};

export default function Orders() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: orders = [], loading, error } = useAsync(
    () => getCustomerOrders(user?.email),
    [user?.email]
  );

  if (loading) return <Loading variant="page" />;

  return (
    <div className="store-page">
      <header className="store-page-head">
        <h1>My Orders</h1>
        <p>Track your purchase history.</p>
      </header>

      {error && (
        <Alert variant="danger" role="alert" className="store-alert">
          We couldn’t load your orders right now. Please try again later.
        </Alert>
      )}

      {!error && orders.length === 0 ? (
        <EmptyState
          icon={<Icon name="sales" size={36} />}
          title="No orders yet"
          description="When you place an order it will appear here."
          action={<Button variant="primary" onClick={() => navigate('/store/products')}>Start Shopping</Button>}
        />
      ) : (
        <div className="store-order-list">
          {orders.map((o) => (
            <button key={o.id} type="button" className="store-order-card" onClick={() => navigate(`/store/orders/${o.id}`)}>
              <div className="store-order-main">
                <div className="store-order-id">Order #{o.id}</div>
                <div className="store-order-date">{formatDate(o.date || o.created_at)}</div>
              </div>
              <div className="store-order-amount">{formatCurrency(o.total)}</div>
              <Badge variant={statusVariant(o.status)}>{o.status}</Badge>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
