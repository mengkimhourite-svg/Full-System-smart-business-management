import React, { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Modal from '../../components/common/Modal.jsx';
import Icon from '../../components/common/Icon.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import { formatCurrency, formatDateTime, statusVariant } from '../../utils/format.js';
import { useAsync, useMutation } from '../../hooks/useAsync.js';
import { getSales, getSalesOverview, cancelSale } from '../../services/salesApi.js';
import { useTranslation } from 'react-i18next';

const PAGE_SIZE = 15;
const PAYMENT_METHODS = ['Cash', 'Card', 'Credit', 'Bank Transfer', 'Mobile Payment'];
const STATUS_OPTIONS = ['Completed', 'Pending', 'Processing', 'Cancelled', 'Refunded'];
const DATE_RANGES = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'thisWeek', label: 'This Week' },
  { value: 'thisMonth', label: 'This Month' },
  { value: 'lastMonth', label: 'Last Month' },
  { value: 'thisQuarter', label: 'This Quarter' },
  { value: 'thisYear', label: 'This Year' },
];

function getDateRangeParams(range) {
  if (!range) return {};
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (range) {
    case 'today':
      return { date_from: today.toISOString().split('T')[0], date_to: today.toISOString().split('T')[0] };
    case 'yesterday': {
      const d = new Date(today);
      d.setDate(d.getDate() - 1);
      return { date_from: d.toISOString().split('T')[0], date_to: d.toISOString().split('T')[0] };
    }
    case 'thisWeek': {
      const d = new Date(today);
      d.setDate(d.getDate() - d.getDay());
      return { date_from: d.toISOString().split('T')[0], date_to: today.toISOString().split('T')[0] };
    }
    case 'thisMonth':
      return { date_from: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`, date_to: today.toISOString().split('T')[0] };
    case 'lastMonth': {
      const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
      return { date_from: d.toISOString().split('T')[0], date_to: lastDay.toISOString().split('T')[0] };
    }
    case 'thisQuarter': {
      const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
      return { date_from: quarterStart.toISOString().split('T')[0], date_to: today.toISOString().split('T')[0] };
    }
    case 'thisYear':
      return { date_from: `${now.getFullYear()}-01-01`, date_to: today.toISOString().split('T')[0] };
    default:
      return {};
  }
}

export default function Sales() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [dateRange, setDateRange] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [page, setPage] = useState(1);
  const [sortField, setSortField] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');
  const [cancelModal, setCancelModal] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshTimerRef = useRef(null);

  const dateParams = useMemo(() => getDateRangeParams(dateRange), [dateRange]);

  const { data: sales = [], loading, refetch } = useAsync(
    () => getSales({
      search,
      status,
      payment_method: paymentMethod,
      customer_id: customerId,
      ...dateParams,
      sort_by: sortField,
      sort_dir: sortDir,
      per_page: PAGE_SIZE * 3,
    }),
    [search, status, paymentMethod, customerId, dateParams, sortField, sortDir, refreshKey]
  );

  const { data: overview, refetch: refetchOverview } = useAsync(
    () => getSalesOverview(),
    [refreshKey]
  );

  const { mutate: cancelSaleMutate, loading: cancelling } = useMutation(cancelSale);

  const stats = overview?.stats || {};

  const totalPages = Math.max(1, Math.ceil(sales.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return sales.slice(start, start + PAGE_SIZE);
  }, [sales, safePage]);

  const handleSort = useCallback((field) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        return field;
      }
      setSortDir('desc');
      return field;
    });
  }, []);

  const handleCancelSale = useCallback(async () => {
    if (!cancelModal) return;
    try {
      await cancelSaleMutate(cancelModal.invoice);
      setCancelModal(null);
      refetch();
      refetchOverview();
    } catch {
      // Error handled by useMutation
    }
  }, [cancelModal, cancelSaleMutate, refetch, refetchOverview]);

  const handleRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
    refetch();
    refetchOverview();
  }, [refetch, refetchOverview]);

  const handleResetFilters = useCallback(() => {
    setSearch('');
    setStatus('');
    setPaymentMethod('');
    setDateRange('');
    setCustomerId('');
    setPage(1);
    setSortField('created_at');
    setSortDir('desc');
  }, []);

  // Auto-refresh every 30 seconds for real-time updates
  useEffect(() => {
    refreshTimerRef.current = setInterval(() => {
      setRefreshKey((k) => k + 1);
    }, 30000);
    return () => clearInterval(refreshTimerRef.current);
  }, []);

  const hasActiveFilters = search || status || paymentMethod || dateRange || customerId;

  const getSortIcon = (field) => {
    if (sortField !== field) return '↕';
    return sortDir === 'asc' ? '↑' : '↓';
  };

  const columns = [
    {
      key: 'id',
      header: t('sales.columns.id'),
      headerClassName: 'col-id sortable',
      className: 'col-id',
      render: (v) => <span className="sale-id-cell">#{v}</span>,
    },
    {
      key: 'invoice',
      header: t('sales.columns.invoice'),
      headerClassName: 'col-invoice sortable',
      className: 'col-invoice',
      render: (v) => <span className="invoice-cell">{v}</span>,
    },
    {
      key: 'customer',
      header: t('sales.columns.customer'),
      headerClassName: 'col-customer',
      className: 'col-customer',
      render: (v) => (
        <div className="customer-cell">
          <span className="customer-avatar">{(v || 'W').charAt(0).toUpperCase()}</span>
          <span className="customer-name">{v || 'Walk-in'}</span>
        </div>
      ),
    },
    {
      key: 'items_count',
      header: t('sales.columns.items'),
      headerClassName: 'col-items',
      className: 'col-items',
      render: (v, row) => (
        <span className="items-count">
          {v || row.items || 0} {t('sales.itemsLabel')}
        </span>
      ),
    },
    {
      key: 'total',
      header: t('sales.columns.total'),
      headerClassName: 'col-total sortable',
      className: 'col-total',
      render: (v) => <span className="amount-cell">{formatCurrency(v)}</span>,
    },
    {
      key: 'payment_method',
      header: t('sales.columns.paymentMethod'),
      headerClassName: 'col-payment',
      className: 'col-payment',
      render: (v) => (
        <Badge variant="info">{v || 'Cash'}</Badge>
      ),
    },
    {
      key: 'status',
      header: t('sales.columns.orderStatus'),
      headerClassName: 'col-status sortable',
      className: 'col-status',
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    {
      key: 'datetime',
      header: t('sales.columns.saleDate'),
      headerClassName: 'col-date sortable',
      className: 'col-date',
      render: (v, row) => (
        <div className="date-cell">
          <span className="date-value">{formatDateTime(v || row.date)}</span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: t('sales.columns.actions'),
      headerClassName: 'col-actions',
      className: 'col-actions',
      render: (_, row) => (
        <div className="sales-actions">
          <button
            type="button"
            className="action-btn action-btn--view action-btn--sm"
            onClick={() => navigate(`/sales/${row.invoice}`)}
            title={t('sales.actions.view')}
          >
            <Icon name="eye" size={14} />
          </button>
          <button
            type="button"
            className="action-btn action-btn--print action-btn--sm"
            onClick={() => handlePrintInvoice(row)}
            title={t('sales.actions.printInvoice')}
          >
            <Icon name="reports" size={14} />
          </button>
          <button
            type="button"
            className="action-btn action-btn--download action-btn--sm"
            onClick={() => handleDownloadReceipt(row)}
            title={t('sales.actions.downloadReceipt')}
          >
            <Icon name="download" size={14} />
          </button>
          {(row.status === 'Pending' || row.status === 'Processing') && (
            <button
              type="button"
              className="action-btn action-btn--cancel action-btn--sm"
              onClick={() => setCancelModal(row)}
              title={t('sales.actions.cancelSale')}
            >
              <Icon name="trash" size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  const handlePrintInvoice = useCallback((sale) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const lineItems = sale.lineItems || [];
    const subtotal = sale.subtotal ?? lineItems.reduce((s, i) => s + (Number(i.total) || 0), 0);
    const discount = sale.discount ?? 0;
    const tax = sale.tax ?? 0;
    const total = sale.total ?? subtotal + tax - discount;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice ${sale.invoice}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1a1a2e; margin: 0; }
          .header { display: flex; justify-content: space-between; margin-bottom: 30px; border-bottom: 2px solid #6366f1; padding-bottom: 20px; }
          .company-name { font-size: 24px; font-weight: 700; color: #6366f1; }
          .invoice-title { font-size: 32px; font-weight: 700; text-align: right; color: #6366f1; }
          .meta { display: flex; justify-content: space-between; margin-bottom: 30px; }
          .meta-block h3 { font-size: 12px; text-transform: uppercase; color: #6b7280; margin: 0 0 4px 0; }
          .meta-block p { font-size: 14px; margin: 2px 0; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          th { background: #f3f4f6; padding: 10px 12px; text-align: left; font-size: 12px; text-transform: uppercase; color: #6b7280; }
          td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; }
          .summary { display: flex; justify-content: flex-end; }
          .summary-list { width: 250px; }
          .summary-row { display: flex; justify-content: space-between; padding: 6px 0; }
          .summary-row.total { font-weight: 700; font-size: 18px; border-top: 2px solid #6366f1; padding-top: 10px; margin-top: 10px; }
          .footer { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="company-name">Smart Business</div>
            <div style="color: #6b7280; font-size: 14px;">123 Business Street, Phnom Penh</div>
          </div>
          <div>
            <div class="invoice-title">INVOICE</div>
            <div style="text-align: right; color: #6b7280; font-size: 14px;">${sale.invoice}</div>
          </div>
        </div>
        <div class="meta">
          <div class="meta-block">
            <h3>Billed To</h3>
            <p><strong>${sale.customer || 'Walk-in'}</strong></p>
          </div>
          <div class="meta-block">
            <h3>Date</h3>
            <p>${sale.date}</p>
          </div>
          <div class="meta-block">
            <h3>Payment Method</h3>
            <p>${sale.payment_method || 'Cash'}</p>
          </div>
          <div class="meta-block">
            <h3>Status</h3>
            <p>${sale.status}</p>
          </div>
        </div>
        <table>
          <thead>
            <tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>
          </thead>
          <tbody>
            ${lineItems.map(i => `<tr><td>${i.name || i.product}</td><td>${i.quantity}</td><td>${formatCurrency(i.unit_price)}</td><td>${formatCurrency(i.total)}</td></tr>`).join('')}
          </tbody>
        </table>
        <div class="summary">
          <div class="summary-list">
            <div class="summary-row"><span>Subtotal</span><span>${formatCurrency(subtotal)}</span></div>
            <div class="summary-row"><span>Discount</span><span>${formatCurrency(discount)}</span></div>
            <div class="summary-row"><span>Tax</span><span>${formatCurrency(tax)}</span></div>
            <div class="summary-row total"><span>Total</span><span>${formatCurrency(total)}</span></div>
          </div>
        </div>
        <div class="footer">
          <p>Thank you for your business!</p>
          <p>Smart Business - Professional POS & ERP System</p>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  }, []);

  const handleDownloadReceipt = useCallback((sale) => {
    const lineItems = sale.lineItems || [];
    const subtotal = sale.subtotal ?? lineItems.reduce((s, i) => s + (Number(i.total) || 0), 0);
    const discount = sale.discount ?? 0;
    const tax = sale.tax ?? 0;
    const total = sale.total ?? subtotal + tax - discount;

    const receipt = `
SMART BUSINESS - RECEIPT
================================
Invoice: ${sale.invoice}
Date: ${sale.date}
Customer: ${sale.customer || 'Walk-in'}
Payment: ${sale.payment_method || 'Cash'}
Status: ${sale.status}
--------------------------------
${lineItems.map(i => `${i.name || i.product}  x${i.quantity}  ${formatCurrency(i.total)}`).join('\n')}
--------------------------------
Subtotal: ${formatCurrency(subtotal)}
Discount: ${formatCurrency(discount)}
Tax: ${formatCurrency(tax)}
TOTAL: ${formatCurrency(total)}
================================
Thank you for your business!
    `.trim();

    const blob = new Blob([receipt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sale.invoice}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  return (
    <div className="sales-page">
      <PageHeader
        title={t('sales.title')}
        subtitle={t('sales.subtitle')}
        actions={
          <div className="page-actions">
            <Button variant="outline" onClick={handleRefresh} leftIcon={<Icon name="reports" size={18} />}>
              {t('sales.refresh')}
            </Button>
          </div>
        }
      />

      {/* Dashboard Cards */}
      <div className="stat-grid">
        <StatCard
          label={t('sales.dashboard.totalSales')}
          value={formatCurrency(stats.total_sales || 0)}
          icon="reports"
          trend="+8.6%"
          trendVariant="success"
        />
        <StatCard
          label={t('sales.dashboard.todayRevenue')}
          value={formatCurrency(stats.today_revenue || 0)}
          icon="sales"
          hint={t('sales.dashboard.todayHint')}
        />
        <StatCard
          label={t('sales.dashboard.totalOrders')}
          value={stats.total_orders || 0}
          icon="products"
          hint={t('sales.dashboard.allTime')}
        />
        <StatCard
          label={t('sales.dashboard.avgOrderValue')}
          value={formatCurrency(stats.avg_order_value || 0)}
          icon="bell"
          hint={t('sales.dashboard.perOrder')}
        />
      </div>

      {/* Toolbar */}
      <div className="sales-toolbar">
        <div className="toolbar-filters">
          <div className="toolbar-field">
            <Input
              placeholder={t('sales.searchPlaceholder')}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              leftIcon={<Icon name="search" size={16} />}
            />
          </div>
          <div className="toolbar-field--sm">
            <Select
              placeholder={t('sales.filters.dateRange')}
              options={DATE_RANGES.map((r) => r.label)}
              value={dateRange}
              onChange={(e) => { setDateRange(e.target.value); setPage(1); }}
            />
          </div>
          <div className="toolbar-field--sm">
            <Select
              placeholder={t('sales.filters.customer')}
              options={[...new Set(sales.map((s) => s.customer).filter(Boolean))]}
              value={customerId}
              onChange={(e) => {
                const selected = sales.find((s) => s.customer === e.target.value);
                setCustomerId(selected?.customer_id || e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="toolbar-field--sm">
            <Select
              placeholder={t('sales.filters.paymentMethod')}
              options={PAYMENT_METHODS}
              value={paymentMethod}
              onChange={(e) => { setPaymentMethod(e.target.value); setPage(1); }}
            />
          </div>
          <div className="toolbar-field--sm">
            <Select
              placeholder={t('sales.filters.status')}
              options={STATUS_OPTIONS}
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            />
          </div>
          {hasActiveFilters && (
            <Button variant="ghost" onClick={handleResetFilters} leftIcon={<Icon name="trash" size={14} />}>
              {t('sales.clearFilters')}
            </Button>
          )}
        </div>
        <div className="toolbar-info">
          <span className="toolbar-count">
            {sales.length} {t('sales.resultsCount')}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="sales-table-wrapper">
        <Table
          columns={columns}
          data={pageRows}
          loading={loading}
          emptyState={
            <EmptyState
              icon={<Icon name="sales" size={36} />}
              title={t('sales.noSales')}
              description={t('sales.noSalesDesc')}
              action={
                <Button
                  variant="primary"
                  leftIcon={<Icon name="add" size={16} />}
                >
                  {t('sales.createSale', 'Create Sale')}
                </Button>
              }
            />
          }
        />
      </div>

      {/* Pagination */}
      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      {/* Cancel Modal */}
      <Modal
        open={!!cancelModal}
        onClose={() => setCancelModal(null)}
        title={t('sales.cancelModal.title')}
        footer={
          <div className="modal-actions">
            <Button variant="outline" onClick={() => setCancelModal(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={handleCancelSale}
              disabled={cancelling}
            >
              {cancelling ? t('sales.cancelModal.cancelling') : t('sales.cancelModal.confirm')}
            </Button>
          </div>
        }
      >
        <div className="cancel-modal-content">
          <Icon name="bell" size={48} className="cancel-modal-icon" />
          <p className="cancel-modal-text">
            {t('sales.cancelModal.description', { invoice: cancelModal?.invoice })}
          </p>
          <p className="cancel-modal-warning">
            {t('sales.cancelModal.warning')}
          </p>
        </div>
      </Modal>
    </div>
  );
}
