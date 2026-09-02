import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import Loading from '../../components/common/Loading.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getPurchases, receivePurchase, cancelPurchase, deletePurchase } from '../../services/purchaseApi.js';
import { getSuppliers } from '../../services/supplierApi.js';
import { useTranslation } from 'react-i18next';

const PAGE_SIZE = 10;

const statusConfig = {
  ordered: { variant: 'info', label: 'Ordered', color: 'var(--color-info)' },
  pending: { variant: 'warning', label: 'Pending', color: 'var(--color-warning)' },
  received: { variant: 'success', label: 'Received', color: 'var(--color-success)' },
  cancelled: { variant: 'danger', label: 'Cancelled', color: 'var(--color-danger)' },
};

export default function Purchases() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');
  const [actionTarget, setActionTarget] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data: suppliersData } = useAsync(() => getSuppliers(), []);
  const suppliers = suppliersData?.data || suppliersData || [];

  const { data: purchasesData, loading, refetch } = useAsync(
    () => getPurchases({ search, status, supplier_id: supplierFilter, per_page: 50 }),
    [search, status, supplierFilter]
  );

  const purchases = purchasesData?.data || [];
  const totalPages = Math.max(1, Math.ceil(purchases.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    return [...purchases].sort((a, b) => {
      let aVal, bVal;
      if (sortKey === 'purchase_number') {
        aVal = a.purchase_number || '';
        bVal = b.purchase_number || '';
      } else if (sortKey === 'total') {
        aVal = Number(a.total) || 0;
        bVal = Number(b.total) || 0;
      } else if (sortKey === 'supplier') {
        aVal = (a.supplier?.name || '').toLowerCase();
        bVal = (b.supplier?.name || '').toLowerCase();
      } else if (sortKey === 'status') {
        aVal = a.status || '';
        bVal = b.status || '';
      } else {
        aVal = new Date(a.created_at || 0).getTime();
        bVal = new Date(b.created_at || 0).getTime();
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    }).slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  }, [purchases, sortKey, sortDir, safePage]);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const getSortIndicator = (key) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? ' ↑' : ' ↓';
  };

  // KPI calculations
  const totalPurchases = purchases.length;
  const orderedCount = purchases.filter((p) => p.status === 'ordered').length;
  const pendingCount = purchases.filter((p) => p.status === 'pending').length;
  const receivedCount = purchases.filter((p) => p.status === 'received').length;
  const cancelledCount = purchases.filter((p) => p.status === 'cancelled').length;
  const totalSpend = purchases
    .filter((p) => p.status !== 'cancelled')
    .reduce((sum, p) => sum + (Number(p.total) || 0), 0);
  const pendingValue = purchases
    .filter((p) => ['ordered', 'pending'].includes(p.status))
    .reduce((sum, p) => sum + (Number(p.total) || 0), 0);

  const handleConfirmAction = async () => {
    setActionError(null);
    setBusy(true);
    try {
      if (actionType === 'receive') await receivePurchase(actionTarget.id);
      else if (actionType === 'cancel') await cancelPurchase(actionTarget.id);
      else if (actionType === 'delete') await deletePurchase(actionTarget.id);
      setActionTarget(null);
      setActionType(null);
      refetch();
    } catch (err) {
      setActionError(err.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const actionConfig = {
    receive: {
      title: 'Receive Purchase Order',
      message: (t) => `Mark "${t.purchase_number}" as received? This will increase inventory stock levels for all items.`,
      label: 'Receive Stock',
      variant: 'primary',
    },
    cancel: {
      title: 'Cancel Purchase Order',
      message: (t) => `Are you sure you want to cancel "${t.purchase_number}"? ${t.status === 'received' ? 'Stock will be reversed from inventory.' : 'This action cannot be undone.'}`,
      label: 'Cancel Purchase',
      variant: 'danger',
    },
    delete: {
      title: 'Delete Purchase Order',
      message: (t) => `Permanently delete "${t.purchase_number}"? This action cannot be undone.`,
      label: 'Delete',
      variant: 'danger',
    },
  };

  const cfg = actionType ? actionConfig[actionType] : null;

  const handlePrintPO = (purchase) => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html><head><title>Purchase Order - ${purchase.purchase_number}</title>
      <style>
        body{font-family:system-ui;padding:40px;max-width:800px;margin:0 auto;}
        .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #333;padding-bottom:20px;margin-bottom:20px;}
        .title{font-size:24px;font-weight:700;}
        .po-number{font-size:14px;color:#666;margin-top:4px;}
        .info{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:24px;}
        .info-group h4{margin:0 0 8px;font-size:12px;text-transform:uppercase;color:#666;}
        .info-group p{margin:0;font-size:14px;}
        table{width:100%;border-collapse:collapse;margin:20px 0;}
        th,td{padding:10px 12px;border:1px solid #ddd;text-align:left;font-size:13px;}
        th{background:#f5f5f5;font-weight:600;}
        .total-row{font-weight:700;background:#f9f9f9;}
        .summary{max-width:300px;margin-left:auto;}
        .summary-row{display:flex;justify-content:space-between;padding:6px 0;font-size:14px;}
        .summary-row.total{border-top:2px solid #333;font-weight:700;font-size:16px;}
        .notes{margin-top:24px;padding:12px;background:#f9f9f9;border-radius:6px;font-size:13px;color:#666;}
        .footer{margin-top:40px;padding-top:20px;border-top:1px solid #ddd;font-size:12px;color:#999;text-align:center;}
      </style></head><body>
      <div class="header">
        <div>
          <div class="title">PURCHASE ORDER</div>
          <div class="po-number">${purchase.purchase_number}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:14px;font-weight:600;">${purchase.supplier?.name || ''}</div>
          <div style="font-size:13px;color:#666;">${purchase.supplier?.email || ''}</div>
          <div style="font-size:13px;color:#666;">${purchase.supplier?.phone || ''}</div>
        </div>
      </div>
      <div class="info">
        <div class="info-group"><h4>Order Date</h4><p>${formatDate(purchase.created_at)}</p></div>
        <div class="info-group"><h4>Status</h4><p>${purchase.status?.toUpperCase()}</p></div>
        <div class="info-group"><h4>Prepared By</h4><p>${purchase.user?.name || 'N/A'}</p></div>
        <div class="info-group"><h4>Received Date</h4><p>${purchase.received_at ? formatDate(purchase.received_at) : '---'}</p></div>
      </div>
      <table>
        <tr><th>#</th><th>Product</th><th>SKU</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>
        ${purchase.items?.map((it, i) => `<tr><td>${i + 1}</td><td>${it.product?.name || 'N/A'}</td><td>${it.product?.sku || it.sku || 'N/A'}</td><td>${it.quantity}</td><td>${formatCurrency(it.unit_price)}</td><td>${formatCurrency(it.total)}</td></tr>`).join('') || ''}
      </table>
      <div class="summary">
        <div class="summary-row"><span>Subtotal</span><span>${formatCurrency(purchase.subtotal)}</span></div>
        <div class="summary-row"><span>Tax</span><span>${formatCurrency(purchase.tax)}</span></div>
        ${purchase.discount > 0 ? `<div class="summary-row"><span>Discount</span><span>-${formatCurrency(purchase.discount)}</span></div>` : ''}
        <div class="summary-row total"><span>Total</span><span>${formatCurrency(purchase.total)}</span></div>
      </div>
      ${purchase.notes ? `<div class="notes"><strong>Notes:</strong> ${purchase.notes}</div>` : ''}
      <div class="footer">Generated on ${new Date().toLocaleDateString()} | Smart Business System</div>
      </body></html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="purchases-page">
      <PageHeader
        title={t('purchases.title')}
        subtitle={t('purchases.subtitleManage')}
        actions={
          <Button leftIcon={<Icon name="sales" size={18} />} onClick={() => navigate('/purchases/create')}>
            {t('purchases.createPurchase')}
          </Button>
        }
      />

      {actionError && (
        <div className="purchases-error">
          <Icon name="close" size={16} />
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)}><Icon name="close" size={14} /></button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="purchases-kpis">
        <motion.div className="purchases-kpi-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="purchases-kpi-icon" style={{ backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
            <Icon name="sales" size={20} />
          </div>
          <div className="purchases-kpi-content">
            <span className="purchases-kpi-value">{totalPurchases}</span>
            <span className="purchases-kpi-label">{t('purchases.totalOrders')}</span>
          </div>
        </motion.div>
        <motion.div className="purchases-kpi-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <div className="purchases-kpi-icon" style={{ backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
            <Icon name="arrow-right" size={20} />
          </div>
          <div className="purchases-kpi-content">
            <span className="purchases-kpi-value">{orderedCount + pendingCount}</span>
            <span className="purchases-kpi-label">{t('purchases.pending')}</span>
          </div>
        </motion.div>
        <motion.div className="purchases-kpi-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="purchases-kpi-icon" style={{ backgroundColor: 'var(--color-success-soft)', color: 'var(--color-success)' }}>
            <Icon name="check" size={20} />
          </div>
          <div className="purchases-kpi-content">
            <span className="purchases-kpi-value">{receivedCount}</span>
            <span className="purchases-kpi-label">{t('purchases.received')}</span>
          </div>
        </motion.div>
        <motion.div className="purchases-kpi-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <div className="purchases-kpi-icon" style={{ backgroundColor: 'var(--color-danger-soft)', color: 'var(--color-danger)' }}>
            <Icon name="close" size={20} />
          </div>
          <div className="purchases-kpi-content">
            <span className="purchases-kpi-value">{cancelledCount}</span>
            <span className="purchases-kpi-label">{t('purchases.cancelled')}</span>
          </div>
        </motion.div>
        <motion.div className="purchases-kpi-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="purchases-kpi-icon" style={{ backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
            <Icon name="reports" size={20} />
          </div>
          <div className="purchases-kpi-content">
            <span className="purchases-kpi-value">{formatCurrency(totalSpend)}</span>
            <span className="purchases-kpi-label">{t('purchases.totalSpend')}</span>
          </div>
        </motion.div>
        <motion.div className="purchases-kpi-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <div className="purchases-kpi-icon" style={{ backgroundColor: 'var(--color-warning-soft)', color: 'var(--color-warning)' }}>
            <Icon name="bell" size={20} />
          </div>
          <div className="purchases-kpi-content">
            <span className="purchases-kpi-value">{formatCurrency(pendingValue)}</span>
            <span className="purchases-kpi-label">{t('purchases.pendingValue')}</span>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <motion.div className="purchases-filters" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <div className="purchases-search">
          <Icon name="search" size={16} className="purchases-search-icon" />
          <input
            type="text"
            placeholder={t('purchases.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="purchases-search-input"
          />
          {search && (
            <button className="purchases-search-clear" onClick={() => { setSearch(''); setPage(1); }}>
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="purchases-filters-right">
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="purchases-select">
            <option value="">{t('purchases.status')}</option>
            <option value="ordered">Ordered</option>
            <option value="pending">Pending</option>
            <option value="received">Received</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select value={supplierFilter} onChange={(e) => { setSupplierFilter(e.target.value); setPage(1); }} className="purchases-select">
            <option value="">All Suppliers</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <Button variant="ghost" onClick={() => { setSearch(''); setStatus(''); setSupplierFilter(''); setPage(1); }}>
            <Icon name="refresh" size={14} /> Reset
          </Button>
        </div>
      </motion.div>

      {/* Table */}
      {loading ? (
        <Loading variant="block" />
      ) : (
        <motion.div className="purchases-table-wrapper" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <div className="purchases-table">
            <div className="purchases-table-header">
              <div className="purchases-table-row">
                <div className="purchases-table-header-cell sortable" onClick={() => handleSort('id')}>ID {getSortIndicator('id')}</div>
                <div className="purchases-table-header-cell sortable" onClick={() => handleSort('purchase_number')}>Purchase No {getSortIndicator('purchase_number')}</div>
                <div className="purchases-table-header-cell sortable" onClick={() => handleSort('supplier')}>Supplier {getSortIndicator('supplier')}</div>
                <div className="purchases-table-header-cell">Items</div>
                <div className="purchases-table-header-cell text-right sortable" onClick={() => handleSort('total')}>Total Amount {getSortIndicator('total')}</div>
                <div className="purchases-table-header-cell text-center sortable" onClick={() => handleSort('status')}>Status {getSortIndicator('status')}</div>
                <div className="purchases-table-header-cell sortable" onClick={() => handleSort('created_at')}>Purchase Date {getSortIndicator('created_at')}</div>
                <div className="purchases-table-header-cell">Received Date</div>
                <div className="purchases-table-header-cell text-center">Actions</div>
              </div>
            </div>
            <div className="purchases-table-body">
              {pageRows.length === 0 ? (
                <div className="purchases-empty">
                  <Icon name="sales" size={48} className="purchases-empty-icon" />
                  <h3>{t('purchases.noPurchases')}</h3>
                  <p>{t('purchases.noPurchasesDesc')}</p>
                </div>
              ) : (
                pageRows.map((purchase, idx) => (
                  <motion.div
                    key={purchase.id}
                    className="purchases-table-row"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.03 }}
                  >
                    <div className="purchases-table-cell purchases-cell-id">{purchase.id}</div>
                    <div className="purchases-table-cell purchases-cell-number">
                      <span className="purchases-pn">{purchase.purchase_number}</span>
                    </div>
                    <div className="purchases-table-cell">
                      <span className="purchases-supplier-name">{purchase.supplier?.name || '---'}</span>
                    </div>
                    <div className="purchases-table-cell purchases-cell-items">
                      {purchase.items?.length || 0} product{(purchase.items?.length || 0) !== 1 ? 's' : ''}
                    </div>
                    <div className="purchases-table-cell text-right purchases-cell-total">
                      {formatCurrency(purchase.total)}
                    </div>
                    <div className="purchases-table-cell text-center">
                      <Badge variant={statusConfig[purchase.status]?.variant || 'default'}>
                        {statusConfig[purchase.status]?.label || purchase.status}
                      </Badge>
                    </div>
                    <div className="purchases-table-cell purchases-cell-date">
                      {formatDate(purchase.created_at)}
                    </div>
                    <div className="purchases-table-cell purchases-cell-date">
                      {purchase.received_at ? formatDate(purchase.received_at) : '---'}
                    </div>
                    <div className="purchases-table-cell text-center purchases-cell-actions">
                      <div className="purchases-actions">
                        <button className="purchases-action-btn" title="View" onClick={() => navigate(`/purchases/${purchase.id}`)}>
                          <Icon name="eye" size={16} />
                        </button>
                        {!['received', 'cancelled'].includes(purchase.status) && (
                          <button className="purchases-action-btn" title="Edit" onClick={() => navigate(`/purchases/${purchase.id}/edit`)}>
                            <Icon name="edit" size={16} />
                          </button>
                        )}
                        {!['received', 'cancelled'].includes(purchase.status) && (
                          <button className="purchases-action-btn purchases-action-btn--success" title="Receive Stock" onClick={() => { setActionTarget(purchase); setActionType('receive'); }}>
                            <Icon name="download" size={16} />
                          </button>
                        )}
                        <button className="purchases-action-btn" title="Print PO" onClick={() => handlePrintPO(purchase)}>
                          <Icon name="reports" size={16} />
                        </button>
                        {purchase.status !== 'cancelled' && (
                          <button className="purchases-action-btn purchases-action-btn--danger" title="Cancel" onClick={() => { setActionTarget(purchase); setActionType('cancel'); }}>
                            <Icon name="close" size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </motion.div>
      )}

      <div className="purchases-pagination">
        <div className="purchases-pagination-info">
          Showing {purchases.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
          {Math.min(safePage * PAGE_SIZE, purchases.length)} of {purchases.length} purchases
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <ConfirmModal
        open={!!actionTarget}
        title={cfg?.title || 'Confirm'}
        message={actionTarget && cfg ? cfg.message(actionTarget) : ''}
        confirmLabel={cfg?.label || 'Confirm'}
        variant={cfg?.variant || 'primary'}
        loading={busy}
        onCancel={() => { setActionTarget(null); setActionType(null); }}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
