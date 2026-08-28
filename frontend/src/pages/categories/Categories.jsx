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
import { getCategories, deleteCategory } from '../../services/categoryApi.js';

const PAGE_SIZE = 10;

const statusConfig = {
  active: { variant: 'success', className: 'status-badge--active' },
  inactive: { variant: 'default', className: 'status-badge--inactive' },
};

function getStatusConfig(status) {
  const key = String(status).toLowerCase();
  return statusConfig[key] || statusConfig.active;
}

function formatCategoryId(id) {
  return `CAT${String(id).padStart(3, '0')}`;
}

export default function Categories() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sortKey, setSortKey] = useState('id');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: categories = [], loading, refetch } = useAsync(() => getCategories(), []);

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    let result = categories.filter((c) => {
      const matchesSearch =
        !search ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.description?.toLowerCase().includes(search.toLowerCase()) ||
        formatCategoryId(c.id).toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !status || String(c.status || 'active').toLowerCase() === status;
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
  }, [categories, search, status, sortKey, sortDir]);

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
        <span className="category-id-badge">{formatCategoryId(v)}</span>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (v, row) => (
        <div className="category-name-cell">
          <div className="category-name">{v}</div>
          {row.parent_id != null && (
            <div className="category-parent">Subcategory</div>
          )}
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      sortable: true,
      render: (v) => (
        <span className="category-description">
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
        <span className="category-products-count">{v || 0}</span>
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
          onView={() => navigate(`/categories/${row.id}`)}
          onEdit={() => navigate(`/categories/${row.id}/edit`)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteCategory(deleteTarget.id);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setDeleteError(err.message || 'Delete failed.');
    }
  };

  // Stats
  const stats = useMemo(() => {
    const total = categories.length;
    const totalProducts = categories.reduce((sum, c) => sum + (c.products_count || 0), 0);
    const active = categories.filter((c) => (c.status || 'active') === 'active').length;
    return { total, totalProducts, active };
  }, [categories]);

  return (
    <div className="categories-page">
      <PageHeader
        title={t('categories.title')}
        subtitle={t('categories.subtitleManage')}
        actions={
          <Button leftIcon={<Icon name="products" size={18} />} onClick={() => navigate('/categories/create')}>
            Add Category
          </Button>
        }
      />

      {/* Stats Cards */}
      <motion.div
        className="categories-stats"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="category-stat-card">
          <div className="category-stat-icon category-stat-icon--total">
            <Icon name="products" size={20} />
          </div>
          <div className="category-stat-content">
            <span className="category-stat-value">{stats.total}</span>
            <span className="category-stat-label">{t('categories.totalCategories')}</span>
          </div>
        </div>
        <div className="category-stat-card">
          <div className="category-stat-icon category-stat-icon--active">
            <Icon name="check" size={20} />
          </div>
          <div className="category-stat-content">
            <span className="category-stat-value">{stats.active}</span>
            <span className="category-stat-label">{t('categories.activeCategories')}</span>
          </div>
        </div>
        <div className="category-stat-card">
          <div className="category-stat-icon category-stat-icon--products">
            <Icon name="reports" size={20} />
          </div>
          <div className="category-stat-content">
            <span className="category-stat-value">{stats.totalProducts}</span>
            <span className="category-stat-label">{t('categories.totalProducts')}</span>
          </div>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        className="categories-filters"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <div className="categories-search">
          <Icon name="search" size={16} className="categories-search-icon" />
          <input
            type="text"
            placeholder={t('categories.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="categories-search-input"
          />
          {search && (
            <button
              className="categories-search-clear"
              onClick={() => setSearch('')}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="categories-filters-right">
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="categories-status-select"
          >
            <option value="">{t('categories.allStatus')}</option>
            <option value="active">{t('categories.active')}</option>
            <option value="inactive">{t('categories.inactive')}</option>
          </select>
          <Button variant="ghost" onClick={resetFilters} className="categories-reset-btn">
            <Icon name="refresh" size={14} />
            Reset
          </Button>
        </div>
      </motion.div>

      {deleteError && (
        <div className="categories-error">
          <Icon name="alert" size={16} />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Table */}
      <motion.div
        className="categories-table-wrapper"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <div className="categories-table">
          <div className="categories-table-header">
            <div className="categories-table-row">
              {columns.map((col) => (
                <div
                  key={col.key}
                  className={`categories-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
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
          <div className="categories-table-body">
            {loading ? (
              <div className="categories-table-loading">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="categories-table-row skeleton-row">
                    {columns.map((col) => (
                      <div key={col.key} className={`categories-table-cell ${col.className || ''}`}>
                        <div className="skeleton-block" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : pageRows.length === 0 ? (
              <div className="categories-empty">
                <Icon name="products" size={48} className="categories-empty-icon" />
                <h3>{t('categories.noCategoriesFound')}</h3>
                <p>{t('categories.noCategoriesHint')}</p>
              </div>
            ) : (
              pageRows.map((row, idx) => (
                <motion.div
                  key={row.id || idx}
                  className="categories-table-row"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.03 }}
                >
                  {columns.map((col) => (
                    <div key={col.key} className={`categories-table-cell ${col.className || ''}`}>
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
      <div className="categories-pagination">
        <div className="categories-pagination-info">
          Showing {filtered.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
          {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} categories
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title={t('categories.deleteCategoryTitle')}
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.name}? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
