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
import { getBrands, deleteBrand } from '../../services/brandApi.js';

const PAGE_SIZE = 10;

const statusConfig = {
  active: { variant: 'success', className: 'status-badge--active' },
  inactive: { variant: 'default', className: 'status-badge--inactive' },
};

function getStatusConfig(status) {
  const key = String(status).toLowerCase();
  return statusConfig[key] || statusConfig.active;
}

function formatBrandId(id) {
  return `BRD${String(id).padStart(3, '0')}`;
}

export default function Brands() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sortKey, setSortKey] = useState('id');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: brands = [], loading, refetch } = useAsync(() => getBrands(), []);

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    let result = brands.filter((b) => {
      const matchesSearch =
        !search ||
        b.name.toLowerCase().includes(search.toLowerCase()) ||
        b.description?.toLowerCase().includes(search.toLowerCase()) ||
        formatBrandId(b.id).toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !status || String(b.status || 'active').toLowerCase() === status;
      return matchesSearch && matchesStatus;
    });

    // Sort
    result.sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'id' || sortKey === 'products_count') {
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
  }, [brands, search, status, sortKey, sortDir]);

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
        <span className="brand-id-badge">{formatBrandId(v)}</span>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (v) => (
        <span className="brand-name">{v}</span>
      ),
    },
    {
      key: 'logo',
      header: 'Logo',
      className: 'text-center',
      render: (v, row) => (
        <div className="brand-logo-cell">
          {v ? (
            <img
              src={v}
              alt={`${row.name} logo`}
              className="brand-logo-img"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="brand-logo-placeholder">
              {row.name?.charAt(0)?.toUpperCase() || 'B'}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      sortable: true,
      render: (v) => (
        <span className="brand-description">
          {v || <span className="text-muted">—</span>}
        </span>
      ),
    },
    {
      key: 'products_count',
      header: 'Products Count',
      sortable: true,
      className: 'text-center',
      render: (v) => (
        <span className="brand-products-count">{v || 0}</span>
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
          onView={() => navigate(`/brands/${row.id}`)}
          onEdit={() => navigate(`/brands/${row.id}/edit`)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteBrand(deleteTarget.id);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setDeleteError(err.message || 'Delete failed.');
    }
  };

  // Stats
  const stats = useMemo(() => {
    const total = brands.length;
    const totalProducts = brands.reduce((sum, b) => sum + (b.products_count || 0), 0);
    const active = brands.filter((b) => (b.status || 'active') === 'active').length;
    return { total, totalProducts, active };
  }, [brands]);

  return (
    <div className="brands-page">
      <PageHeader
        title={t('brands.title')}
        subtitle={t('brands.subtitleManage')}
        actions={
          <Button leftIcon={<Icon name="products" size={18} />} onClick={() => navigate('/brands/create')}>
            Add Brand
          </Button>
        }
      />

      {/* Stats Cards */}
      <motion.div
        className="brands-stats"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="brand-stat-card">
          <div className="brand-stat-icon brand-stat-icon--total">
            <Icon name="products" size={20} />
          </div>
          <div className="brand-stat-content">
            <span className="brand-stat-value">{stats.total}</span>
            <span className="brand-stat-label">{t('brands.totalBrands')}</span>
          </div>
        </div>
        <div className="brand-stat-card">
          <div className="brand-stat-icon brand-stat-icon--active">
            <Icon name="check" size={20} />
          </div>
          <div className="brand-stat-content">
            <span className="brand-stat-value">{stats.active}</span>
            <span className="brand-stat-label">{t('brands.activeBrands')}</span>
          </div>
        </div>
        <div className="brand-stat-card">
          <div className="brand-stat-icon brand-stat-icon--products">
            <Icon name="reports" size={20} />
          </div>
          <div className="brand-stat-content">
            <span className="brand-stat-value">{stats.totalProducts}</span>
            <span className="brand-stat-label">{t('brands.totalProducts')}</span>
          </div>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        className="brands-filters"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <div className="brands-search">
          <Icon name="search" size={16} className="brands-search-icon" />
          <input
            type="text"
            placeholder={t('brands.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="brands-search-input"
          />
          {search && (
            <button
              className="brands-search-clear"
              onClick={() => setSearch('')}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="brands-filters-right">
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="brands-status-select"
          >
            <option value="">{t('brands.allStatus')}</option>
            <option value="active">{t('brands.active')}</option>
            <option value="inactive">{t('brands.inactive')}</option>
          </select>
          <Button variant="ghost" onClick={resetFilters} className="brands-reset-btn">
            <Icon name="refresh" size={14} />
            Reset
          </Button>
        </div>
      </motion.div>

      {deleteError && (
        <div className="brands-error">
          <Icon name="alert" size={16} />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Table */}
      <motion.div
        className="brands-table-wrapper"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <div className="brands-table">
          <div className="brands-table-header">
            <div className="brands-table-row">
              {columns.map((col) => (
                <div
                  key={col.key}
                  className={`brands-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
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
          <div className="brands-table-body">
            {loading ? (
              <div className="brands-table-loading">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="brands-table-row skeleton-row">
                    {columns.map((col) => (
                      <div key={col.key} className={`brands-table-cell ${col.className || ''}`}>
                        <div className="skeleton-block" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : pageRows.length === 0 ? (
              <div className="brands-empty">
                <Icon name="products" size={48} className="brands-empty-icon" />
                <h3>{t('brands.noBrandsFound')}</h3>
                <p>{t('brands.noBrandsHint')}</p>
              </div>
            ) : (
              pageRows.map((row, idx) => (
                <motion.div
                  key={row.id || idx}
                  className="brands-table-row"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.03 }}
                >
                  {columns.map((col) => (
                    <div key={col.key} className={`brands-table-cell ${col.className || ''}`}>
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
      <div className="brands-pagination">
        <div className="brands-pagination-info">
          Showing {filtered.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
          {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} brands
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title={t('brands.deleteBrandTitle')}
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.name}? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
