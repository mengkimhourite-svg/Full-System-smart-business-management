import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import Loading from '../../components/common/Loading.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getPurchase, receivePurchase, cancelPurchase, deletePurchase } from '../../services/purchaseApi.js';

const statusConfig = {
  ordered: { variant: 'info', label: 'Ordered', color: 'var(--color-info)' },
  pending: { variant: 'warning', label: 'Pending', color: 'var(--color-warning)' },
  received: { variant: 'success', label: 'Received', color: 'var(--color-success)' },
  cancelled: { variant: 'danger', label: 'Cancelled', color: 'var(--color-danger)' },
};

export default function PurchaseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: purchase, loading, refetch } = useAsync(() => getPurchase(id), [id]);
  const [action, setAction] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading variant="block" />;

  if (!purchase) {
    return (
      <div className="purchases-empty-state">
        <Icon name="sales" size={48} />
        <h3>Purchase not found</h3>
        <p>This purchase order may have been removed or the link is invalid.</p>
        <Button onClick={() => navigate('/purchases')}>Back to Purchases</Button>
      </div>
    );
  }

  const items = Array.isArray(purchase.items) ? purchase.items : [];
  const isActive = ['ordered', 'pending'].includes(purchase.status);
  const isReceived = purchase.status === 'received';

  const handleConfirm = async () => {
    setActionError(null);
    setBusy(true);
    try {
      if (action === 'receive') await receivePurchase(id);
      else if (action === 'cancel') await cancelPurchase(id);
      else if (action === 'delete') await deletePurchase(id);
      setAction(null);
      if (action === 'delete') {
        navigate('/purchases');
        return;
      }
      refetch();
    } catch (err) {
      setActionError(err.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html><head><title>Purchase Order - ${purchase.purchase_number}</title>
      <style>
        body{font-family:system-ui;padding:40px;max-width:800px;margin:0 auto;color:#1a1a1a;}
        .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #333;padding-bottom:20px;margin-bottom:24px;}
        .title{font-size:28px;font-weight:700;letter-spacing:-0.5px;}
        .po-number{font-size:14px;color:#666;margin-top:4px;font-family:monospace;}
        .status-badge{display:inline-block;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600;text-transform:uppercase;${isReceived ? 'background:#dcfce7;color:#166534;' : 'background:#fef3c7;color:#92400e;'}margin-top:8px;}
        .info{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:28px;padding:16px;background:#f9fafb;border-radius:8px;}
        .info-group h4{margin:0 0 6px;font-size:11px;text-transform:uppercase;color:#6b7280;letter-spacing:0.5px;}
        .info-group p{margin:0;font-size:14px;font-weight:500;}
        table{width:100%;border-collapse:collapse;margin:24px 0;}
        th,td{padding:12px 14px;border:1px solid #e5e7eb;text-align:left;font-size:13px;}
        th{background:#f9fafb;font-weight:600;color:#374151;text-transform:uppercase;font-size:11px;letter-spacing:0.5px;}
        tr:nth-child(even){background:#fafafa;}
        .summary{max-width:320px;margin-left:auto;padding:16px;background:#f9fafb;border-radius:8px;}
        .summary-row{display:flex;justify-content:space-between;padding:8px 0;font-size:14px;}
        .summary-row.total{border-top:2px solid #333;font-weight:700;font-size:18px;padding-top:12px;margin-top:4px;}
        .notes{margin-top:24px;padding:16px;background:#f9fafb;border-radius:8px;font-size:13px;color:#6b7280;border-left:4px solid #6366f1;}
        .notes strong{color:#374151;}
        .footer{margin-top:48px;padding-top:16px;border-top:1px solid #e5e7eb;font-size:11px;color:#9ca3af;text-align:center;}
      </style></head><body>
      <div class="header">
        <div>
          <div class="title">PURCHASE ORDER</div>
          <div class="po-number">${purchase.purchase_number}</div>
          <div class="status-badge">${purchase.status?.toUpperCase()}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:16px;font-weight:600;">${purchase.supplier?.name || ''}</div>
          <div style="font-size:13px;color:#666;margin-top:4px;">${purchase.supplier?.email || ''}</div>
          <div style="font-size:13px;color:#666;">${purchase.supplier?.phone || ''}</div>
          ${purchase.supplier?.address ? `<div style="font-size:13px;color:#666;">${purchase.supplier.address}</div>` : ''}
        </div>
      </div>
      <div class="info">
        <div class="info-group"><h4>Order Date</h4><p>${formatDate(purchase.created_at)}</p></div>
        <div class="info-group"><h4>Received Date</h4><p>${purchase.received_at ? formatDate(purchase.received_at) : 'Not yet received'}</p></div>
        <div class="info-group"><h4>Prepared By</h4><p>${purchase.user?.name || 'N/A'}</p></div>
        <div class="info-group"><h4>Total Items</h4><p>${items.length} product${items.length !== 1 ? 's' : ''}</p></div>
      </div>
      <table>
        <tr><th>#</th><th>Product</th><th>SKU</th><th style="text-align:right">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Total</th></tr>
        ${items.map((it, i) => `<tr><td>${i + 1}</td><td>${it.product?.name || 'N/A'}</td><td style="font-family:monospace">${it.product?.sku || 'N/A'}</td><td style="text-align:right">${it.quantity}</td><td style="text-align:right">${formatCurrency(it.unit_price)}</td><td style="text-align:right;font-weight:600">${formatCurrency(it.total)}</td></tr>`).join('')}
      </table>
      <div class="summary">
        <div class="summary-row"><span>Subtotal</span><span>${formatCurrency(purchase.subtotal)}</span></div>
        <div class="summary-row"><span>Tax</span><span>${formatCurrency(purchase.tax)}</span></div>
        ${purchase.discount > 0 ? `<div class="summary-row"><span>Discount</span><span>-${formatCurrency(purchase.discount)}</span></div>` : ''}
        <div class="summary-row total"><span>Total</span><span>${formatCurrency(purchase.total)}</span></div>
      </div>
      ${purchase.notes ? `<div class="notes"><strong>Notes:</strong> ${purchase.notes}</div>` : ''}
      <div class="footer">Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()} | Smart Business System</div>
      </body></html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="purchase-detail-page">
      <PageHeader
        title={`Purchase Order`}
        subtitle={purchase.purchase_number}
        actions={
          <div className="purchase-detail-header-actions">
            {isActive && (
              <Button variant="success" leftIcon={<Icon name="download" size={18} />} onClick={() => setAction('receive')}>
                Receive Stock
              </Button>
            )}
            {isActive && (
              <Button variant="outline" leftIcon={<Icon name="edit" size={18} />} onClick={() => navigate(`/purchases/${id}/edit`)}>
                Edit
              </Button>
            )}
            <Button variant="ghost" leftIcon={<Icon name="reports" size={18} />} onClick={handlePrint}>
              Print PO
            </Button>
            {isActive && (
              <Button variant="ghost" leftIcon={<Icon name="close" size={18} />} onClick={() => setAction('cancel')}>
                Cancel
              </Button>
            )}
            <Button variant="outline" leftIcon={<Icon name="arrow-right" size={18} />} onClick={() => navigate('/purchases')}>
              Back
            </Button>
          </div>
        }
      />

      {actionError && (
        <div className="purchases-error">
          <Icon name="close" size={16} />
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)}><Icon name="close" size={14} /></button>
        </div>
      )}

      {/* Status Banner */}
      <motion.div
        className={`purchase-detail-status-banner purchase-detail-status-banner--${purchase.status}`}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="purchase-detail-status-left">
          <Badge variant={statusConfig[purchase.status]?.variant || 'default'} className="purchase-detail-status-badge">
            {statusConfig[purchase.status]?.label || purchase.status}
          </Badge>
          <span className="purchase-detail-status-text">
            {purchase.status === 'received' && 'Stock has been added to inventory'}
            {purchase.status === 'ordered' && 'Order placed, awaiting delivery'}
            {purchase.status === 'pending' && 'Pending confirmation'}
            {purchase.status === 'cancelled' && 'This order has been cancelled'}
          </span>
        </div>
        {purchase.received_at && (
          <span className="purchase-detail-received-date">
            <Icon name="check" size={16} /> Received {formatDate(purchase.received_at)}
          </span>
        )}
      </motion.div>

      <div className="purchase-detail-grid">
        {/* Main Content - Items */}
        <motion.div className="purchase-detail-main" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card
            title="Purchase Items"
            description={`${items.length} product${items.length !== 1 ? 's' : ''} in this order`}
          >
            <div className="purchase-detail-items-table">
              <div className="purchase-detail-items-header">
                <div className="purchase-detail-items-row">
                  <div className="purchase-detail-items-header-cell">#</div>
                  <div className="purchase-detail-items-header-cell">Product</div>
                  <div className="purchase-detail-items-header-cell text-right">Qty</div>
                  <div className="purchase-detail-items-header-cell text-right">Unit Price</div>
                  <div className="purchase-detail-items-header-cell text-right">Total</div>
                </div>
              </div>
              <div className="purchase-detail-items-body">
                {items.map((item, idx) => (
                  <div key={item.id || idx} className="purchase-detail-items-row">
                    <div className="purchase-detail-items-cell">{idx + 1}</div>
                    <div className="purchase-detail-items-cell">
                      <div className="purchase-detail-product-info">
                        <span className="purchase-detail-product-name">{item.product?.name || 'Unknown Product'}</span>
                        <span className="purchase-detail-product-sku">{item.product?.sku || 'N/A'}</span>
                      </div>
                    </div>
                    <div className="purchase-detail-items-cell text-right">{item.quantity}</div>
                    <div className="purchase-detail-items-cell text-right">{formatCurrency(item.unit_price)}</div>
                    <div className="purchase-detail-items-cell text-right purchase-detail-cell-total">{formatCurrency(item.total)}</div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Sidebar */}
        <div className="purchase-detail-sidebar">
          {/* Purchase Info */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card title="Purchase Information">
              <div className="purchase-detail-info-list">
                <div className="purchase-detail-info-row">
                  <span className="purchase-detail-info-label">Purchase Number</span>
                  <span className="purchase-detail-info-value purchase-detail-pn">{purchase.purchase_number}</span>
                </div>
                <div className="purchase-detail-info-row">
                  <span className="purchase-detail-info-label">Supplier</span>
                  <span className="purchase-detail-info-value">{purchase.supplier?.name || '---'}</span>
                </div>
                {purchase.supplier?.phone && (
                  <div className="purchase-detail-info-row">
                    <span className="purchase-detail-info-label">Phone</span>
                    <span className="purchase-detail-info-value">{purchase.supplier.phone}</span>
                  </div>
                )}
                {purchase.supplier?.email && (
                  <div className="purchase-detail-info-row">
                    <span className="purchase-detail-info-label">Email</span>
                    <span className="purchase-detail-info-value">{purchase.supplier.email}</span>
                  </div>
                )}
                <div className="purchase-detail-info-row">
                  <span className="purchase-detail-info-label">Order Date</span>
                  <span className="purchase-detail-info-value">{formatDate(purchase.created_at)}</span>
                </div>
                <div className="purchase-detail-info-row">
                  <span className="purchase-detail-info-label">Prepared By</span>
                  <span className="purchase-detail-info-value">{purchase.user?.name || 'N/A'}</span>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Financial Summary */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card title="Financial Summary">
              <div className="purchase-detail-totals">
                <div className="purchase-detail-total-row">
                  <span>Subtotal</span>
                  <span>{formatCurrency(purchase.subtotal)}</span>
                </div>
                <div className="purchase-detail-total-row">
                  <span>Tax</span>
                  <span>{formatCurrency(purchase.tax)}</span>
                </div>
                {purchase.discount > 0 && (
                  <div className="purchase-detail-total-row purchase-detail-total-row--discount">
                    <span>Discount</span>
                    <span>-{formatCurrency(purchase.discount)}</span>
                  </div>
                )}
                <div className="purchase-detail-total-row purchase-detail-total-row--grand">
                  <span>Total</span>
                  <span>{formatCurrency(purchase.total)}</span>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Notes */}
          {purchase.notes && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
              <Card title="Notes">
                <p className="purchase-detail-notes">{purchase.notes}</p>
              </Card>
            </motion.div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={!!action}
        title={
          action === 'receive' ? 'Receive Stock' :
          action === 'cancel' ? 'Cancel Purchase' :
          'Delete Purchase'
        }
        message={
          action === 'receive'
            ? `Mark "${purchase.purchase_number}" as received? This will increase inventory stock levels for all ${items.length} items.`
            : action === 'cancel'
            ? `Cancel "${purchase.purchase_number}"? ${isReceived ? 'Stock will be reversed from inventory.' : 'This action cannot be undone.'}`
            : `Permanently delete "${purchase.purchase_number}"? This action cannot be undone.`
        }
        confirmLabel={
          action === 'receive' ? 'Receive Stock' :
          action === 'cancel' ? 'Cancel Purchase' :
          'Delete'
        }
        variant={action === 'receive' ? 'primary' : 'danger'}
        loading={busy}
        onCancel={() => setAction(null)}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
