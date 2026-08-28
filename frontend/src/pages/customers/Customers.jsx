import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageHeader from '../../components/common/PageHeader.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import RowActions from '../../components/common/actions/RowActions.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { useTranslation } from 'react-i18next';
import { useAsync } from '../../hooks/useAsync.js';
import { getCustomers, deleteCustomer } from '../../services/customerApi.js';

const PAGE_SIZE = 10;

const statusConfig = {
  Active: { variant: 'success', className: 'status-badge--active' },
  New: { variant: 'info', className: 'status-badge--new' },
  Inactive: { variant: 'default', className: 'status-badge--inactive' },
};

function getStatusConfig(status) {
  return statusConfig[status] || statusConfig.Active;
}

function formatCustomerId(id) {
  return `C${String(id).padStart(3, '0')}`;
}

export default function Customers() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sortKey, setSortKey] = useState('id');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: customers = [], loading, refetch } = useAsync(() => getCustomers(), []);

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    let result = customers.filter((c) => {
      const matchesSearch =
        !search ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.email.toLowerCase().includes(search.toLowerCase()) ||
        c.phone?.toLowerCase().includes(search.toLowerCase()) ||
        formatCustomerId(c.id).toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !status || c.status === status;
      return matchesSearch && matchesStatus;
    });

    // Sort
    result.sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'id') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else if (sortKey === 'spent') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else if (sortKey === 'orders') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else if (sortKey === 'name') {
        aVal = String(aVal).toLowerCase();
        bVal = String(bVal).toLowerCase();
      } else {
        aVal = String(aVal || '').toLowerCase();
        bVal = String(bVal || '').toLowerCase();
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [customers, search, status, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const getSortIndicator = (key) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? ' ↑' : ' ↓';
  };

  const columns = [
    {
      key: 'id',
      header: 'ID',
      sortable: true,
      render: (v) => (
        <span className="customer-id-badge">{formatCustomerId(v)}</span>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (v, row) => (
        <div className="customer-name-cell">
          <div className="customer-name">{v}</div>
          <div className="customer-email">{row.email}</div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      sortable: true,
      render: (v) => v || '—',
    },
    {
      key: 'orders',
      header: 'Total Orders',
      sortable: true,
      className: 'text-center',
      render: (v) => (
        <span className="customer-orders-count">{v || 0}</span>
      ),
    },
    {
      key: 'spent',
      header: 'Total Spent',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="customer-spent">{formatCurrency(v || 0)}</span>
      ),
    },
    {
      key: 'last',
      header: 'Last Purchase',
      sortable: true,
      render: (v) => (
        <span className="customer-last-purchase">
          {v && v !== '—' ? formatDate(v) : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      className: 'text-center',
      render: (v) => {
        const config = getStatusConfig(v);
        return (
          <Badge variant={config.variant} className={`status-badge ${config.className}`}>
            <span className="status-dot" />
            {v}
          </Badge>
        );
      },
    },
    {
      key: 'action',
      header: 'Actions',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onView={() => navigate(`/customers/${encodeURIComponent(row.email)}`)}
          onEdit={() => navigate(`/customers/${encodeURIComponent(row.email)}/edit`)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteCustomer(deleteTarget.email);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setDeleteError(err.message || 'Delete failed.');
    }
  };

  // Stats
  const stats = useMemo(() => {
    const total = customers.length;
    const active = customers.filter((c) => c.status === 'Active').length;
    const totalSpent = customers.reduce((sum, c) => sum + (c.spent || 0), 0);
    return { total, active, totalSpent };
  }, [customers]);

  return (
    <div className="customers-page">
      <PageHeader
        title={t('customers.title')}
        subtitle={t('customers.subtitleManage')}
        actions={
          <Button leftIcon={<Icon name="customers" size={18} />} onClick={() => navigate('/customers/create')}>
            Add Customer
          </Button>
        }
      />

      {/* Stats Cards */}
      <motion.div
        className="customers-stats"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="customer-stat-card">
          <div className="customer-stat-icon customer-stat-icon--total">
            <Icon name="customers" size={20} />
          </div>
          <div className="customer-stat-content">
            <span className="customer-stat-value">{stats.total}</span>
            <span className="customer-stat-label">{t('customers.totalCustomers')}</span>
          </div>
        </div>
        <div className="customer-stat-card">
          <div className="customer-stat-icon customer-stat-icon--active">
            <Icon name="check" size={20} />
          </div>
          <div className="customer-stat-content">
            <span className="customer-stat-value">{stats.active}</span>
            <span className="customer-stat-label">{t('customers.activeCustomers')}</span>
          </div>
        </div>
        <div className="customer-stat-card">
          <div className="customer-stat-icon customer-stat-icon--revenue">
            <Icon name="reports" size={20} />
          </div>
          <div className="customer-stat-content">
            <span className="customer-stat-value">{formatCurrency(stats.totalSpent)}</span>
            <span className="customer-stat-label">{t('customers.totalRevenue')}</span>
          </div>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        className="customers-filters"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <div className="customers-search">
          <Icon name="search" size={16} className="customers-search-icon" />
          <input
            type="text"
            placeholder={t('customers.searchPlaceholder2')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="customers-search-input"
          />
          {search && (
            <button
              className="customers-search-clear"
              onClick={() => setSearch('')}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="customers-filters-right">
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="customers-status-select"
          >
            <option value="">{t('customers.allStatus')}</option>
            <option value="Active">{t('customers.active')}</option>
            <option value="New">{t('customers.new')}</option>
            <option value="Inactive">{t('customers.inactive')}</option>
          </select>
          <Button variant="ghost" onClick={resetFilters} className="customers-reset-btn">
            <Icon name="refresh" size={14} />
            Reset
          </Button>
        </div>
      </motion.div>

      {deleteError && (
        <div className="customers-error">
          <Icon name="alert" size={16} />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Table */}
      <motion.div
        className="customers-table-wrapper"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <div className="customers-table">
          <div className="customers-table-header">
            <div className="customers-table-row">
              {columns.map((col) => (
                <div
                  key={col.key}
                  className={`customers-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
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
          <div className="customers-table-body">
            {loading ? (
              <div className="customers-table-loading">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="customers-table-row skeleton-row">
                    {columns.map((col) => (
                      <div key={col.key} className={`customers-table-cell ${col.className || ''}`}>
                        <div className="skeleton-block" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : pageRows.length === 0 ? (
              <div className="customers-empty">
                <Icon name="customers" size={48} className="customers-empty-icon" />
                <h3>{t('customers.noCustomersFound')}</h3>
                <p>{t('customers.noCustomersHintSearch')}</p>
              </div>
            ) : (
              pageRows.map((row, idx) => (
                <motion.div
                  key={row.email || idx}
                  className="customers-table-row"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.03 }}
                >
                  {columns.map((col) => (
                    <div key={col.key} className={`customers-table-cell ${col.className || ''}`}>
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
      <div className="customers-pagination">
        <div className="customers-pagination-info">
          Showing {filtered.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
          {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} customers
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title={t('customers.deleteCustomerTitle')}
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.name}? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
