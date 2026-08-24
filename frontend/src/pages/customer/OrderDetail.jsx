import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync.js';
import { getOrder } from '../../services/orderApi.js';
import { formatCurrency, formatDate } from '../../utils/format.js';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Alert from '../../components/common/Alert.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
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

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: order, loading, error } = useAsync(() => getOrder(id), [id]);

  if (loading) return <Loading variant="page" />;

  if (error || !order) {
    return (
      <EmptyState
        icon={<Icon name="sales" size={36} />}
        title="Order not found"
        description="This order may be unavailable or the link is invalid."
        action={<Button onClick={() => navigate('/store/orders')}>Back to Orders</Button>}
      />
    );
  }

  const items = order.items || [];

  return (
    <div className="store-page">
      <button type="button" className="store-back" onClick={() => navigate('/store/orders')}>
        <Icon name="arrow-left" size={18} /> Back to Orders
      </button>

      <header className="store-detail-head">
        <div>
          <h1>Order #{order.id}</h1>
          <p>{formatDate(order.date || order.created_at)}</p>
        </div>
        <Badge variant={statusVariant(order.status)}>{order.status}</Badge>
      </header>

      <div className="store-order-detail">
        <div className="store-order-items">
          <h2>Items</h2>
          {items.length === 0 ? (
            <Alert variant="neutral">No item details available.</Alert>
          ) : (
            <ul className="store-order-item-list">
              {items.map((it, i) => (
                <li key={i}>
                  <span>
                    {it.product || it.name} × {it.qty}
                  </span>
                  <span>{formatCurrency((it.qty || 0) * (it.unitPrice || 0))}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="store-order-totals">
          <div className="store-order-total-row">
            <span>Total</span>
            <span>{formatCurrency(order.total)}</span>
          </div>
          {order.payment && (
            <div className="store-order-total-row">
              <span>Payment</span>
              <span>{order.payment}</span>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
