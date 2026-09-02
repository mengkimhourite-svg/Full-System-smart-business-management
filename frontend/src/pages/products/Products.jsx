import React, { useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import Alert from '../../components/common/Alert.jsx';
import ActionButtons from '../../components/common/actions/ActionButtons.jsx';
import { ProductImage } from '../../components/common/ImageUpload.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import { formatCurrency } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getProducts, deleteProduct } from '../../services/productApi.js';
import { CATEGORIES, PRODUCT_STATUSES } from '../../services/reference.js';

const PAGE_SIZE = 10;

const STATUS_CONFIG = {
  active: { label: 'Active', variant: 'success', dot: 'bg-emerald-400', text: 'text-emerald-400' },
  inactive: { label: 'Inactive', variant: 'neutral', dot: 'bg-slate-400', text: 'text-slate-400' },
  low_stock: { label: 'Low Stock', variant: 'warning', dot: 'bg-amber-400', text: 'text-amber-400' },
  out_of_stock: { label: 'Out of Stock', variant: 'danger', dot: 'bg-rose-400', text: 'text-rose-400' },
};

const SORT_OPTIONS = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Name' },
  { key: 'price', label: 'Price' },
  { key: 'stock', label: 'Stock' },
];

export default function Products() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [sortKey, setSortKey] = useState('id');
  const [sortDir, setSortDir] = useState('asc');
  const [viewMode, setViewMode] = useState(() => {
    try { return localStorage.getItem('products-view-mode') || 'table'; } catch { return 'table'; }
  });

  const { data: products = [], loading, refetch } = useAsync(() => getProducts(), []);

  const resetFilters = useCallback(() => {
    setSearch('');
    setCategory('');
    setStatus('');
    setPage(1);
    setSortKey('id');
    setSortDir('asc');
  }, []);

  const handleSort = useCallback((key) => {
    if (sortKey === key) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  }, [sortKey]);

  const handleViewMode = useCallback((mode) => {
    setViewMode(mode);
    try { localStorage.setItem('products-view-mode', mode); } catch {}
  }, []);

  const getStatus = useCallback((product) => {
    if (product.stock === 0) return 'out_of_stock';
    if (product.stock <= 10) return 'low_stock';
    return product.status || 'active';
  }, []);

  const filtered = useMemo(() => {
    let result = products.filter((p) => {
      const matchesSearch =
        !search ||
        p.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.sku?.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = !category || p.category === category;
      const matchesStatus = !status || getStatus(p) === status;
      return matchesSearch && matchesCategory && matchesStatus;
    });

    result.sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'status') {
        aVal = getStatus(a);
        bVal = getStatus(b);
      }
      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [products, search, category, status, sortKey, sortDir, getStatus]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const stats = useMemo(() => ({
    total: products.length,
    active: products.filter(p => getStatus(p) === 'active').length,
    lowStock: products.filter(p => getStatus(p) === 'low_stock').length,
    outOfStock: products.filter(p => getStatus(p) === 'out_of_stock').length,
  }), [products, getStatus]);

  const getStockColor = (stock) => {
    if (stock === 0) return 'text-rose-400';
    if (stock <= 10) return 'text-amber-400';
    if (stock <= 25) return 'text-blue-400';
    return 'text-emerald-400';
  };

  const getStatusConfig = (product) => {
    const statusKey = getStatus(product);
    return STATUS_CONFIG[statusKey] || STATUS_CONFIG.active;
  };

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteProduct(deleteTarget.sku);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setDeleteError(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="products-page">
      <PageHeader
        title={t('products.title')}
        subtitle={t('products.subtitleManage')}
        actions={
          <Button leftIcon={<Icon name="plus" size={16} />} onClick={() => navigate('/products/create')}>
            {t('products.addProduct')}
          </Button>
        }
      />

      {/* Stats */}
      <div className="products-stats">
        <div className="product-stat-card">
          <div className="product-stat-icon product-stat-icon--total">
            <Icon name="products" size={18} />
          </div>
          <div className="product-stat-content">
            <span className="product-stat-value">{stats.total}</span>
            <span className="product-stat-label">{t('products.title')}</span>
          </div>
        </div>
        <div className="product-stat-card">
          <div className="product-stat-icon product-stat-icon--active">
            <Icon name="dashboard" size={18} />
          </div>
          <div className="product-stat-content">
            <span className="product-stat-value">{stats.active}</span>
            <span className="product-stat-label">{t('products.active')}</span>
          </div>
        </div>
        <div className="product-stat-card">
          <div className="product-stat-icon product-stat-icon--warning">
            <Icon name="inventory" size={18} />
          </div>
          <div className="product-stat-content">
            <span className="product-stat-value">{stats.lowStock}</span>
            <span className="product-stat-label">{t('products.lowStock')}</span>
          </div>
        </div>
        <div className="product-stat-card">
          <div className="product-stat-icon product-stat-icon--danger">
            <Icon name="close" size={18} />
          </div>
          <div className="product-stat-content">
            <span className="product-stat-value">{stats.outOfStock}</span>
            <span className="product-stat-label">{t('products.outOfStock')}</span>
          </div>
        </div>
      </div>

      {deleteError && (
        <Alert variant="danger">{deleteError}</Alert>
      )}

      {/* Filters */}
      <div className="products-filters">
        <div className="products-search">
          <Icon name="search" size={16} className="products-search-icon" />
          <input
            type="text"
            placeholder={t('products.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="products-search-input"
          />
          {search && (
            <button className="products-search-clear" onClick={() => { setSearch(''); setPage(1); }}>
              <Icon name="close" size={14} />
            </button>
          )}
        </div>

        <div className="products-filters-group">
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className="products-select"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>{cat.label}</option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="products-select"
          >
            <option value="">All Status</option>
            {PRODUCT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>

          <button className="products-reset-btn" onClick={resetFilters}>
            <Icon name="refresh" size={14} />
            Reset
          </button>
        </div>

        <div className="products-view-toggle">
          <button
            type="button"
            className={`products-view-btn ${viewMode === 'table' ? 'products-view-btn--active' : ''}`}
            onClick={() => handleViewMode('table')}
            title="Table View"
          >
            <Icon name="list" size={16} />
          </button>
          <button
            type="button"
            className={`products-view-btn ${viewMode === 'grid' ? 'products-view-btn--active' : ''}`}
            onClick={() => handleViewMode('grid')}
            title="Grid View"
          >
            <Icon name="grid" size={16} />
          </button>
        </div>
      </div>

      {/* Table View */}
      {viewMode === 'table' && (
      <div className="products-table-wrapper">
        <table className="products-table">
          <thead>
            <tr>
              <th className="products-th-id">
                <button className="products-sort-btn" onClick={() => handleSort('id')}>
                  ID
                  {sortKey === 'id' && (
                    <Icon name={sortDir === 'asc' ? 'arrow-up' : 'arrow-down'} size={12} />
                  )}
                </button>
              </th>
              <th className="products-th-name">
                <button className="products-sort-btn" onClick={() => handleSort('name')}>
                  Product Name
                  {sortKey === 'name' && (
                    <Icon name={sortDir === 'asc' ? 'arrow-up' : 'arrow-down'} size={12} />
                  )}
                </button>
              </th>
              <th className="products-th-image">Image</th>
              <th className="products-th-category">Category</th>
              <th className="products-th-price">
                <button className="products-sort-btn" onClick={() => handleSort('price')}>
                  Price
                  {sortKey === 'price' && (
                    <Icon name={sortDir === 'asc' ? 'arrow-up' : 'arrow-down'} size={12} />
                  )}
                </button>
              </th>
              <th className="products-th-stock">
                <button className="products-sort-btn" onClick={() => handleSort('stock')}>
                  Stock
                  {sortKey === 'stock' && (
                    <Icon name={sortDir === 'asc' ? 'arrow-up' : 'arrow-down'} size={12} />
                  )}
                </button>
              </th>
              <th className="products-th-status">Status</th>
              <th className="products-th-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8}>
                  <div className="products-loading">
                    <div className="products-loading-spinner" />
                    <span>Loading products...</span>
                  </div>
                </td>
              </tr>
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <EmptyState
                    icon={<Icon name="products" size={32} />}
                    title={t('products.noProducts')}
                    description={t('products.noProductsDesc')}
                    action={
                      <Button onClick={() => navigate('/products/create')} leftIcon={<Icon name="plus" size={16} />}>
                        {t('products.addProduct')}
                      </Button>
                    }
                  />
                </td>
              </tr>
            ) : (
              pageRows.map((product, i) => {
                const statusConfig = getStatusConfig(product);
                return (
                  <motion.tr
                    key={product.id || product.sku}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15, delay: i * 0.02 }}
                    className="products-row"
                  >
                    <td>
                      <span className="product-id">{product.id}</span>
                    </td>
                    <td>
                      <div className="product-name-cell">
                        <span className="product-name">{product.name}</span>
                        <span className="product-sku">{product.sku}</span>
                      </div>
                    </td>
                    <td>
                      <ProductImage
                        src={product.image_url || product.image}
                        alt={product.name}
                        size={48}
                      />
                    </td>
                    <td>
                      <span className="product-category-badge">
                        {product.category || '—'}
                      </span>
                    </td>
                    <td>
                      <span className="product-price">{formatCurrency(product.price)}</span>
                    </td>
                    <td>
                      <div className="product-stock">
                        <span className={`product-stock-value ${getStockColor(product.stock)}`}>
                          {product.stock}
                        </span>
                        <div className="product-stock-bar">
                          <div
                            className="product-stock-fill"
                            style={{
                              width: `${Math.min((product.stock / 100) * 100, 100)}%`,
                              backgroundColor: product.stock === 0 ? 'var(--color-danger)' :
                                product.stock <= 10 ? 'var(--color-warning)' :
                                product.stock <= 25 ? 'var(--color-info)' : 'var(--color-success)'
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className={`product-status ${statusConfig.text}`}>
                        <span className={`product-status-dot ${statusConfig.dot}`} />
                        <span>{statusConfig.label}</span>
                      </div>
                    </td>
                    <td>
                      <ActionButtons
                        onView={() => navigate(`/products/${product.sku}`)}
                        onEdit={() => navigate(`/products/${product.sku}/edit`)}
                        onDelete={() => setDeleteTarget(product)}
                      />
                    </td>
                  </motion.tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      )}

      {/* Grid View */}
      {viewMode === 'grid' && (
      <div className="products-grid">
        {loading ? (
          <div className="products-grid-loading">
            <div className="products-loading-spinner" />
            <span>Loading products...</span>
          </div>
        ) : pageRows.length === 0 ? (
          <div className="products-grid-empty">
            <EmptyState
              icon={<Icon name="products" size={32} />}
              title={t('products.noProducts')}
              description={t('products.noProductsDesc')}
              action={
                <Button onClick={() => navigate('/products/create')} leftIcon={<Icon name="plus" size={16} />}>
                  {t('products.addProduct')}
                </Button>
              }
            />
          </div>
        ) : (
          pageRows.map((product, i) => {
            const statusConfig = getStatusConfig(product);
            return (
              <motion.div
                key={product.id || product.sku}
                className="product-card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: i * 0.03 }}
              >
                <div className="product-card-image">
                  <ProductImage
                    src={product.image_url || product.image}
                    alt={product.name}
                    size={120}
                  />
                  <span className={`product-card-status product-card-status--${getStatus(product)}`}>
                    {statusConfig.label}
                  </span>
                </div>
                <div className="product-card-body">
                  <div className="product-card-header">
                    <h3 className="product-card-name">{product.name}</h3>
                    <span className="product-card-sku">{product.sku}</span>
                  </div>
                  <div className="product-card-meta">
                    <span className="product-card-category">{product.category || '—'}</span>
                    <span className="product-card-price">{formatCurrency(product.price)}</span>
                  </div>
                  <div className="product-card-stock">
                    <span className={`product-card-stock-value ${getStockColor(product.stock)}`}>
                      {product.stock} in stock
                    </span>
                    <div className="product-stock-bar">
                      <div
                        className="product-stock-fill"
                        style={{
                          width: `${Math.min((product.stock / 100) * 100, 100)}%`,
                          backgroundColor: product.stock === 0 ? 'var(--color-danger)' :
                            product.stock <= 10 ? 'var(--color-warning)' :
                            product.stock <= 25 ? 'var(--color-info)' : 'var(--color-success)'
                        }}
                      />
                    </div>
                  </div>
                  <div className="product-card-actions">
                    <button
                      type="button"
                      className="product-card-btn product-card-btn--view"
                      onClick={() => navigate(`/products/${product.sku}`)}
                      title="View"
                    >
                      <Icon name="eye" size={15} />
                    </button>
                    <button
                      type="button"
                      className="product-card-btn product-card-btn--edit"
                      onClick={() => navigate(`/products/${product.sku}/edit`)}
                      title="Edit"
                    >
                      <Icon name="pencil" size={15} />
                    </button>
                    <button
                      type="button"
                      className="product-card-btn product-card-btn--delete"
                      onClick={() => setDeleteTarget(product)}
                      title="Delete"
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
      )}

      {/* Pagination */}
      <div className="products-pagination">
        <div className="products-pagination-info">
          Showing {((safePage - 1) * PAGE_SIZE) + 1} to {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} products
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title={t('products.deleteProduct')}
        message={deleteTarget ? t('products.deleteConfirm', { name: deleteTarget.name }) : ''}
        confirmLabel={t('common.delete')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
