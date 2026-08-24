import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DetailHeader from '../../components/business/DetailHeader.jsx';
import InfoRow from '../../components/business/InfoRow.jsx';
import Card from '../../components/common/Card.jsx';
import Table from '../../components/common/Table.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Loading from '../../components/common/Loading.jsx';
import Alert from '../../components/common/Alert.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getPurchase, receivePurchase, cancelPurchase } from '../../services/purchaseApi.js';

export default function PurchaseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: purchase, loading, refetch } = useAsync(() => getPurchase(id), [id]);
  const [action, setAction] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading variant="page" />;

  if (!purchase) {
    return (
      <EmptyState
        icon={<Icon name="sales" size={36} />}
        title="Purchase not found"
        description="This purchase order may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/purchases')}>Back to Purchases</Button>}
      />
    );
  }

  const items = Array.isArray(purchase.items) ? purchase.items : [];
  const total = items.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unit_cost) || 0), 0);

  const itemColumns = [
    { key: 'product_name', header: 'Product', render: (v, row) => (
      <div>
        <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>
        {row.sku && (
          <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>{row.sku}</div>
        )}
      </div>
    ) },
    { key: 'quantity', header: 'Quantity' },
    { key: 'unit_cost', header: 'Unit Cost', render: (v) => formatCurrency(v) },
    { key: 'line_total', header: 'Line Total', render: (_, row) => formatCurrency((Number(row.quantity) || 0) * (Number(row.unit_cost) || 0)) },
  ];

  const handleConfirm = async () => {
    setActionError(null);
    setBusy(true);
    try {
      if (action === 'receive') await receivePurchase(id);
      else if (action === 'cancel') await cancelPurchase(id);
      setAction(null);
      refetch();
    } catch (err) {
      setActionError(err.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const isPending = purchase.status === 'pending';

  return (
    <div>
      <DetailHeader
        title={`Purchase ${purchase.reference}`}
        subtitle={`Placed on ${formatDate(purchase.date)}`}
        status={purchase.status}
        backTo="/purchases"
        actions={
          isPending && (
            <>
              <Button variant="success" loading={busy} onClick={() => setAction('receive')}>
                Receive
              </Button>
              <Button variant="outline" onClick={() => setAction('cancel')}>
                Cancel
              </Button>
            </>
          )
        }
      />

      {actionError && (
        <Alert variant="danger" className="login-alert">
          {actionError}
        </Alert>
      )}

      <div className="detail-grid">
        <div className="detail-main">
          <Card title="Purchase Items">
            <Table columns={itemColumns} data={items} />
          </Card>
        </div>

        <div className="detail-side">
          <Card title="Purchase Information">
            <div className="info-grid">
              <InfoRow label="Reference" value={purchase.reference} />
              <InfoRow label="Status" value={purchase.status} />
              <InfoRow label="Supplier" value={purchase.supplier?.name || '—'} />
              <InfoRow label="Date" value={formatDate(purchase.date)} />
            </div>
          </Card>

          <Card title="Summary">
            <div className="summary-list">
              <div className="summary-row summary-row--total">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmModal
        open={!!action}
        title={action === 'receive' ? 'Receive Purchase' : 'Cancel Purchase'}
        message={
          action === 'receive'
            ? `Mark purchase "${purchase.reference}" as received? Stock will be updated.`
            : `Are you sure you want to cancel purchase "${purchase.reference}"? This action cannot be undone.`
        }
        confirmLabel={action === 'receive' ? 'Receive' : 'Cancel Purchase'}
        variant={action === 'cancel' ? 'danger' : 'primary'}
        onCancel={() => setAction(null)}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
