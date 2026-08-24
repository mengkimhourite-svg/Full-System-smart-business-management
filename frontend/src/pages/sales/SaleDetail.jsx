import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DetailHeader from '../../components/business/DetailHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Icon from '../../components/common/Icon.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import { formatCurrency, formatDate, statusVariant } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getSale } from '../../services/salesApi.js';

export default function SaleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: sale, loading } = useAsync(() => getSale(id), [id]);

  if (loading) return <Loading variant="page" />;

  if (!sale) {
    return (
      <EmptyState
        icon={<Icon name="reports" size={36} />}
        title="Invoice not found"
        description="This invoice may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/sales')}>Back to Sales</Button>}
      />
    );
  }

  const lineItems = Array.isArray(sale.items) ? sale.items : sale.lineItems || [];
  const subtotal = sale.subtotal ?? lineItems.reduce((s, it) => s + (Number(it.total) || Number(it.quantity) * Number(it.unit_price) || 0), 0);
  const discount = sale.discount ?? 0;
  const tax = sale.tax ?? 0;
  const total = sale.total ?? subtotal + tax - discount;

  const itemColumns = [
    { key: 'name', header: 'Item' },
    { key: 'quantity', header: 'Quantity', render: (v) => v },
    { key: 'unit_price', header: 'Price', render: (v) => formatCurrency(v) },
    {
      key: 'total',
      header: 'Total',
      render: (v) => formatCurrency(v),
    },
  ];

  return (
    <div>
      <DetailHeader
        title={`Invoice ${sale.invoice}`}
        subtitle={`Issued on ${formatDate(sale.date)}`}
        backTo="/sales"
        actions={
          <Button variant="outline" leftIcon={<Icon name="reports" size={18} />}>
            Print Invoice
          </Button>
        }
      />

      <Card className="invoice-card">
        <div className="invoice-meta">
          <div>
            <div className="invoice-from">Smart Business</div>
            <div className="invoice-from-sub">123 Business Street, Phnom Penh</div>
          </div>
          <div className="invoice-to">
            <div className="invoice-label">Billed To</div>
            <div className="invoice-customer">{sale.customer}</div>
            <div className="invoice-status-row">
              <Badge variant={statusVariant(sale.payment)}>{sale.payment}</Badge>
              <Badge variant={statusVariant(sale.status)}>{sale.status}</Badge>
            </div>
          </div>
        </div>

        <Table columns={itemColumns} data={lineItems} />

        <div className="invoice-summary">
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
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
