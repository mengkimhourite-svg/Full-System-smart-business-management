import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DetailHeader from '../../components/business/DetailHeader.jsx';
import InfoRow from '../../components/business/InfoRow.jsx';
import Card from '../../components/common/Card.jsx';
import Table from '../../components/common/Table.jsx';
import Icon from '../../components/common/Icon.jsx';
import { ProductImage } from '../../components/common/ImageUpload.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getOrder } from '../../services/orderApi.js';
import ActivityTimeline from '../../components/business/ActivityTimeline.jsx';

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: order, loading } = useAsync(() => getOrder(id), [id]);

  if (loading) return <Loading variant="page" />;

  if (!order) {
    return (
      <EmptyState
        icon={<Icon name="sales" size={36} />}
        title="Order not found"
        description="This order may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/orders')}>Back to Orders</Button>}
      />
    );
  }

  const lineItems = Array.isArray(order.items) ? order.items : order.lineItems || [];
  const subtotal = order.subtotal ?? lineItems.reduce((s, it) => s + (Number(it.total) || Number(it.quantity) * Number(it.unit_price) || 0), 0);
  const discount = order.discount ?? 0;
  const tax = order.tax ?? 0;
  const grandTotal = order.total ?? subtotal + tax - discount;

  const itemColumns = [
    {
      key: 'image',
      header: '',
      render: (_, row) => (
        <ProductImage
          src={row.image_url || row.image}
          alt={row.name || ''}
          size={36}
        />
      ),
    },
    { key: 'name', header: 'Item' },
    { key: 'quantity', header: 'Quantity', render: (v) => v },
    { key: 'unit_price', header: 'Unit Price', render: (v) => formatCurrency(v) },
    {
      key: 'total',
      header: 'Total',
      render: (v) => formatCurrency(v),
    },
  ];

  const cancelled = order.status === 'Cancelled';

  const buildTimeline = () => {
    if (cancelled) {
      return [
        { label: 'Order Placed', date: formatDate(order.date), variant: 'neutral' },
        { label: 'Cancelled', date: formatDate(order.date), variant: 'danger' },
      ];
    }
    const steps = ['Pending', 'Confirmed', 'Processing', 'Completed'];
    const orderIndex = steps.indexOf(order.status);
    return steps.map((step, i) => ({
      label: step,
      date: i <= orderIndex ? formatDate(order.date) : '—',
      variant: i < orderIndex ? 'success' : i === orderIndex ? 'info' : 'neutral',
    }));
  };

  return (
    <div>
      <DetailHeader
        title={`Order ${order.id}`}
        subtitle={`Placed on ${formatDate(order.date)}`}
        status={order.status}
        backTo="/orders"
      />

      <div className="detail-grid">
        <div className="detail-main">
          <Card title="Order Items">
            <Table columns={itemColumns} data={lineItems} />
          </Card>

          <Card title="Order Status">
            <ActivityTimeline items={buildTimeline()} />
          </Card>
        </div>

        <div className="detail-side">
          <Card title="Order Information">
            <div className="info-grid">
              <InfoRow label="Order ID" value={order.id} />
              <InfoRow label="Order Status" value={order.status} />
              <InfoRow label="Payment Status" value={order.payment} />
              <InfoRow label="Customer" value={order.customer} />
              <InfoRow label="Order Date" value={formatDate(order.date)} />
            </div>
          </Card>

          <Card title="Order Summary">
            <div className="summary-list">
              <div className="summary-row">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="summary-row">
                <span>Discount</span>
                <span>{formatCurrency(discount)}</span>
              </div>
              <div className="summary-row">
                <span>Tax</span>
                <span>{formatCurrency(tax)}</span>
              </div>
              <div className="summary-row summary-row--total">
                <span>Grand Total</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
