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
import { useTranslation } from 'react-i18next';
import { useAsync } from '../../hooks/useAsync.js';
import { getSuppliers, deleteSupplier } from '../../services/supplierApi.js';

const PAGE_SIZE = 10;

const statusConfig = {
  active: { variant: 'success', className: 'status-badge--active' },
  inactive: { variant: 'default', className: 'status-badge--inactive' },
};

function getStatusConfig(status) {
  const key = String(status).toLowerCase();
  return statusConfig[key] || statusConfig.active;
}

function formatSupplierId(id) {
  return `SUP${String(id).padStart(3, '0')}`;
}

export default function Suppliers() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sortKey, setSortKey] = useState('id');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: suppliers = [], loading, refetch } = useAsync(() => getSuppliers(), []);

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    let result = suppliers.filter((s) => {
      const matchesSearch =
        !search ||
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.contact_name?.toLowerCase().includes(search.toLowerCase()) ||
        s.email?.toLowerCase().includes(search.toLowerCase()) ||
        s.phone?.toLowerCase().includes(search.toLowerCase()) ||
        s.address?.toLowerCase().includes(search.toLowerCase()) ||
        formatSupplierId(s.id).toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !status || s.status === status;
      return matchesSearch && matchesStatus;
    });

    // Sort
    result.sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'id') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else {
        aVal = String(aVal || '').toLowerCase();
        bVal = String(bVal || '').toLowerCase();
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [suppliers, search, status, sortKey, sortDir]);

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
        <span className="supplier-id-badge">{formatSupplierId(v)}</span>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (v) => (
        <span className="supplier-name">{v}</span>
      ),
    },
    {
      key: 'contact_name',
      header: 'Contact Person',
      sortable: true,
      render: (v) => (
        <span className="supplier-contact">{v || '—'}</span>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      sortable: true,
      render: (v) => (
        <span className="supplier-phone">{v || '—'}</span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      sortable: true,
      render: (v) => (
        <span className="supplier-email">{v || '—'}</span>
      ),
    },
    {
      key: 'address',
      header: 'Address',
      sortable: true,
      render: (v) => (
        <span className="supplier-address">{v || '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      className: 'text-center',
      render: (_, row) => {
        const status = row.status || 'active';
        const config = getStatusConfig(status);
        return (
          <Badge variant={config.variant} className={`status-badge ${config.className}`}>
            <span className="status-dot" />
            {status.charAt(0).toUpperCase() + status.slice(1)}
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
          onView={() => navigate(`/suppliers/${row.id}`)}
          onEdit={() => navigate(`/suppliers/${row.id}/edit`)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteSupplier(deleteTarget.id);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setDeleteError(err.message || 'Delete failed.');
    }
  };

  // Stats
  const stats = useMemo(() => {
    const total = suppliers.length;
    const active = suppliers.filter((s) => s.status === 'active').length;
    const inactive = suppliers.filter((s) => s.status === 'inactive').length;
    return { total, active, inactive };
  }, [suppliers]);

  return (
    <div className="suppliers-page">
      <PageHeader
        title={t('suppliers.title')}
        subtitle={t('suppliers.subtitleManage')}
        actions={
          <Button leftIcon={<Icon name="customers" size={18} />} onClick={() => navigate('/suppliers/create')}>
            Add Supplier
          </Button>
        }
      />

      {/* Stats Cards */}
      <motion.div
        className="suppliers-stats"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="supplier-stat-card">
          <div className="supplier-stat-icon supplier-stat-icon--total">
            <Icon name="customers" size={20} />
          </div>
          <div className="supplier-stat-content">
            <span className="supplier-stat-value">{stats.total}</span>
            <span className="supplier-stat-label">{t('suppliers.totalSuppliers')}</span>
          </div>
        </div>
        <div className="supplier-stat-card">
          <div className="supplier-stat-icon supplier-stat-icon--active">
            <Icon name="check" size={20} />
          </div>
          <div className="supplier-stat-content">
            <span className="supplier-stat-value">{stats.active}</span>
            <span className="supplier-stat-label">{t('suppliers.activeSuppliers')}</span>
          </div>
        </div>
        <div className="supplier-stat-card">
          <div className="supplier-stat-icon supplier-stat-icon--inactive">
            <Icon name="close" size={20} />
          </div>
          <div className="supplier-stat-content">
            <span className="supplier-stat-value">{stats.inactive}</span>
            <span className="supplier-stat-label">{t('suppliers.inactiveSuppliers')}</span>
          </div>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        className="suppliers-filters"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <div className="suppliers-search">
          <Icon name="search" size={16} className="suppliers-search-icon" />
          <input
            type="text"
            placeholder={t('suppliers.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="suppliers-search-input"
          />
          {search && (
            <button
              className="suppliers-search-clear"
              onClick={() => setSearch('')}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="suppliers-filters-right">
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="suppliers-status-select"
          >
            <option value="">{t('suppliers.allStatus')}</option>
            <option value="active">{t('suppliers.active')}</option>
            <option value="inactive">{t('suppliers.inactive')}</option>
          </select>
          <Button variant="ghost" onClick={resetFilters} className="suppliers-reset-btn">
            <Icon name="refresh" size={14} />
            Reset
          </Button>
        </div>
      </motion.div>

      {deleteError && (
        <div className="suppliers-error">
          <Icon name="alert" size={16} />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Table */}
      <motion.div
        className="suppliers-table-wrapper"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <div className="suppliers-table">
          <div className="suppliers-table-header">
            <div className="suppliers-table-row">
              {columns.map((col) => (
                <div
                  key={col.key}
                  className={`suppliers-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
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
          <div className="suppliers-table-body">
            {loading ? (
              <div className="suppliers-table-loading">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="suppliers-table-row skeleton-row">
                    {columns.map((col) => (
                      <div key={col.key} className={`suppliers-table-cell ${col.className || ''}`}>
                        <div className="skeleton-block" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : pageRows.length === 0 ? (
              <div className="suppliers-empty">
                <Icon name="customers" size={48} className="suppliers-empty-icon" />
                <h3>{t('suppliers.noSuppliersFound')}</h3>
                <p>{t('suppliers.noSuppliersHint')}</p>
              </div>
            ) : (
              pageRows.map((row, idx) => (
                <motion.div
                  key={row.id || idx}
                  className="suppliers-table-row"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.03 }}
                >
                  {columns.map((col) => (
                    <div key={col.key} className={`suppliers-table-cell ${col.className || ''}`}>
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
      <div className="suppliers-pagination">
        <div className="suppliers-pagination-info">
          Showing {filtered.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
          {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} suppliers
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title={t('suppliers.deleteSupplierTitle')}
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.name}? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
