import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageHeader from '../../components/common/PageHeader.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import ActionButtons from '../../components/common/actions/ActionButtons.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import { useTranslation } from 'react-i18next';
import { useAsync } from '../../hooks/useAsync.js';
import { getOrders, cancelOrder } from '../../services/orderApi.js';
import { formatCurrency, formatDate } from '../../utils/format.js';

const PAGE_SIZE = 10;

const statusConfig = {
  Pending: { variant: 'warning', className: 'order-status--pending', icon: 'clock' },
  Processing: { variant: 'info', className: 'order-status--processing', icon: 'refresh' },
  Completed: { variant: 'success', className: 'order-status--completed', icon: 'check' },
  Cancelled: { variant: 'danger', className: 'order-status--cancelled', icon: 'close' },
  Refunded: { variant: 'default', className: 'order-status--refunded', icon: 'refresh' },
};

const paymentConfig = {
  Cash: { variant: 'success', icon: 'sales' },
  Card: { variant: 'info', icon: 'sales' },
  Credit: { variant: 'warning', icon: 'sales' },
  Paid: { variant: 'success', icon: 'check' },
  Pending: { variant: 'warning', icon: 'clock' },
  Refunded: { variant: 'default', icon: 'refresh' },
};

function formatOrderId(id) {
  return id || 'N/A';
}

function formatOrderNumber(orderNumber, id) {
  return orderNumber || id || 'N/A';
}

function formatTime(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export default function Orders() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [dateRange, setDateRange] = useState('');
  const [customer, setCustomer] = useState('');
  const [sortKey, setSortKey] = useState('order_date');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelError, setCancelError] = useState(null);

  const { data: orders = [], loading, refetch } = useAsync(() => getOrders(), []);

  const uniqueCustomers = useMemo(() => {
    return [...new Set(orders.map((o) => o.customer))].filter(Boolean);
  }, [orders]);

  const filtered = useMemo(() => {
    let result = orders.filter((o) => {
      const matchesSearch =
        !search ||
        o.order_number?.toLowerCase().includes(search.toLowerCase()) ||
        o.customer?.toLowerCase().includes(search.toLowerCase()) ||
        o.id?.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !status || o.status === status;
      const matchesCustomer = !customer || o.customer === customer;
      return matchesSearch && matchesStatus && matchesCustomer;
    });

    result.sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'total_amount' || sortKey === 'total_items') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else if (sortKey === 'order_date') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      } else {
        aVal = String(aVal || '').toLowerCase();
        bVal = String(bVal || '').toLowerCase();
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [orders, search, status, customer, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
  const completedOrders = orders.filter((o) => o.status === 'Completed').length;
  const totalRevenue = orders.reduce((sum, o) => sum + (o.total_amount || o.total || 0), 0);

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

  const handleCancel = async () => {
    setCancelError(null);
    try {
      await cancelOrder(cancelTarget.id);
      setCancelTarget(null);
      refetch();
    } catch (err) {
      setCancelError(err.message || 'Cancel failed.');
    }
  };

  const columns = [
    {
      key: 'id',
      header: 'ID',
      sortable: true,
      render: (v) => (
        <span className="order-id-badge">{formatOrderId(v)}</span>
      ),
    },
    {
      key: 'order_number',
      header: 'Order Number',
      sortable: true,
      render: (v, row) => (
        <span className="order-number">{formatOrderNumber(v, row.id)}</span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      sortable: true,
      render: (v) => (
        <div className="order-customer">
          <span className="order-customer-avatar">
            <Icon name="customers" size={14} />
          </span>
          <span className="order-customer-name">{v}</span>
        </div>
      ),
    },
    {
      key: 'total_items',
      header: 'Items',
      sortable: true,
      className: 'text-center',
      render: (v) => (
        <span className="order-items-count">{v || 0}</span>
      ),
    },
    {
      key: 'total_amount',
      header: 'Total Amount',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="order-amount">{formatCurrency(v || 0)}</span>
      ),
    },
    {
      key: 'payment_method',
      header: 'Payment',
      sortable: true,
      className: 'text-center',
      render: (v) => {
        const config = paymentConfig[v] || paymentConfig.Cash;
        return (
          <Badge variant={config.variant} className="order-payment-badge">
            <Icon name={config.icon} size={12} />
            {v}
          </Badge>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      className: 'text-center',
      render: (v) => {
        const config = statusConfig[v] || statusConfig.Pending;
        return (
          <Badge variant={config.variant} className={`order-status-badge ${config.className}`}>
            <span className="order-status-dot" />
            {v}
          </Badge>
        );
      },
    },
    {
      key: 'order_date',
      header: 'Order Date',
      sortable: true,
      render: (v) => (
        <div className="order-date-cell">
          <span className="order-date">{formatDate(v)}</span>
          <span className="order-time">{formatTime(v)}</span>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Actions',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <ActionButtons
          onView={() => navigate(`/orders/${row.id}`)}
          onPrint={() => console.log('Print', row)}
          onEdit={row.status === 'Pending' ? () => navigate(`/orders/${row.id}/edit`) : undefined}
          onDelete={row.status === 'Pending' ? () => setCancelTarget(row) : undefined}
        />
      ),
    },
  ];

  return (
    <div className="orders-page">
      <PageHeader
        title={t('orders.title')}
        subtitle={t('orders.subtitleManage')}
        actions={
          <div className="orders-header-actions">
            <Button variant="ghost" leftIcon={<Icon name="download" size={16} />}>{t('orders.exportBtn')}</Button>
            <Button leftIcon={<Icon name="plus" size={18} />} onClick={() => navigate('/orders/create')}>{t('orders.createOrder')}</Button>
          </div>
        }
      />

      {/* Stats Cards */}
      <motion.div
        className="orders-stats"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="orders-stat-card">
          <div className="orders-stat-icon orders-stat-icon--total">
            <Icon name="sales" size={20} />
          </div>
          <div className="orders-stat-content">
            <span className="orders-stat-value">{totalOrders}</span>
            <span className="orders-stat-label">{t('orders.totalOrders')}</span>
          </div>
        </div>
        <div className="orders-stat-card">
          <div className="orders-stat-icon orders-stat-icon--pending">
            <Icon name="clock" size={20} />
          </div>
          <div className="orders-stat-content">
            <span className="orders-stat-value">{pendingOrders}</span>
            <span className="orders-stat-label">{t('orders.pending')}</span>
          </div>
        </div>
        <div className="orders-stat-card">
          <div className="orders-stat-icon orders-stat-icon--completed">
            <Icon name="check" size={20} />
          </div>
          <div className="orders-stat-content">
            <span className="orders-stat-value">{completedOrders}</span>
            <span className="orders-stat-label">{t('orders.completed')}</span>
          </div>
        </div>
        <div className="orders-stat-card">
          <div className="orders-stat-icon orders-stat-icon--revenue">
            <Icon name="reports" size={20} />
          </div>
          <div className="orders-stat-content">
            <span className="orders-stat-value">{formatCurrency(totalRevenue)}</span>
            <span className="orders-stat-label">{t('orders.totalRevenue')}</span>
          </div>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        className="orders-filters"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="orders-search">
          <Icon name="search" size={16} className="orders-search-icon" />
          <input
            type="text"
            placeholder={t('orders.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="orders-search-input"
          />
          {search && (
            <button className="orders-search-clear" onClick={() => setSearch('')}>
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="orders-filters-right">
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="orders-select"
          >
            <option value="">{t('orders.allStatus')}</option>
            <option value="Pending">{t('orders.pending')}</option>
            <option value="Processing">{t('orders.processing')}</option>
            <option value="Completed">{t('orders.completed')}</option>
            <option value="Cancelled">{t('orders.cancelled')}</option>
            <option value="Refunded">{t('orders.refunded')}</option>
          </select>
          <select
            value={dateRange}
            onChange={(e) => { setDateRange(e.target.value); setPage(1); }}
            className="orders-select"
          >
            <option value="">{t('orders.allDates')}</option>
            <option value="today">{t('orders.today')}</option>
            <option value="yesterday">{t('orders.yesterday')}</option>
            <option value="thisWeek">{t('orders.thisWeek')}</option>
            <option value="thisMonth">{t('orders.thisMonth')}</option>
            <option value="lastMonth">{t('orders.lastMonth')}</option>
          </select>
          <select
            value={customer}
            onChange={(e) => { setCustomer(e.target.value); setPage(1); }}
            className="orders-select"
          >
            <option value="">{t('orders.allCustomers')}</option>
            {uniqueCustomers.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <Button variant="ghost" onClick={() => { setSearch(''); setStatus(''); setDateRange(''); setCustomer(''); setPage(1); }} className="orders-reset-btn">
            <Icon name="refresh" size={14} /> Reset
          </Button>
        </div>
      </motion.div>

      {/* Table */}
      <motion.div
        className="orders-table-wrapper"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <div className="orders-table">
          <div className="orders-table-header">
            <div className="orders-table-row">
              {columns.map((col) => (
                <div
                  key={col.key}
                  className={`orders-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  {col.header}
                  {col.sortable && (
                    <span className="sort-indicator">
                      {getSortIndicator(col.key) || ' ↕'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="orders-table-body">
            {loading ? (
              <div className="orders-table-loading">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="orders-table-row skeleton-row">
                    {columns.map((col) => (
                      <div key={col.key} className={`orders-table-cell ${col.className || ''}`}>
                        <div className="skeleton-block" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : pageRows.length === 0 ? (
              <div className="orders-empty">
                <Icon name="sales" size={48} className="orders-empty-icon" />
                <h3>{t('orders.noOrdersFound')}</h3>
                <p>{t('orders.noOrdersHint')}</p>
                <Button leftIcon={<Icon name="plus" size={16} />} onClick={() => navigate('/orders/create')}>
                  {t('orders.createOrder')}
                </Button>
              </div>
            ) : (
              pageRows.map((row, idx) => (
                <motion.div
                  key={row.id || idx}
                  className="orders-table-row"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.03 }}
                >
                  {columns.map((col) => (
                    <div key={col.key} className={`orders-table-cell ${col.className || ''}`}>
                      {col.render ? col.render(row[col.key], row) : row[col.key]}
                    </div>
                  ))}
                </motion.div>
              ))
            )}
          </div>
        </div>
      </motion.div>

      {/* Pagination */}
      <div className="orders-pagination">
        <div className="orders-pagination-info">
          Showing {filtered.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
          {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} orders
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>

      {/* Cancel Modal */}
      <ConfirmModal
        open={!!cancelTarget}
        title={t('orders.cancelOrderTitle')}
        message={cancelTarget ? `Are you sure you want to cancel order ${cancelTarget.order_number || cancelTarget.id}? This action cannot be undone.` : ''}
        confirmLabel={t('orders.cancelLabel')}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleCancel}
      />
    </div>
  );
}
