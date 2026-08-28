import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import { ProductImage } from '../../components/common/ImageUpload.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import InventoryAdjustmentModal from '../../components/business/InventoryAdjustmentModal.jsx';
import { formatNumber, formatDate } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getInventory, adjustStock } from '../../services/inventoryApi.js';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';

const SPARKLINE_DATA = {
  'inv-total': [12, 14, 13, 15, 14, 16, 15, 17, 16, 18],
  'inv-units': [800, 820, 790, 850, 870, 860, 900, 880, 920, 950],
  'inv-low': [5, 4, 6, 3, 5, 4, 3, 4, 5, 4],
  'inv-out': [2, 1, 2, 1, 1, 2, 1, 1, 2, 1],
};

const PAGE_SIZE = 8;
const CATEGORIES = ['Food', 'Beverage', 'Household', 'Electronics'];
const STOCK_STATUSES = ['In Stock', 'Low Stock', 'Out of Stock'];

function getStockBarColor(current, min) {
  if (current === 0) return 'var(--color-danger)';
  if (current <= min) return 'var(--color-warning)';
  return 'var(--color-success)';
}

function getStockBarWidth(current, min) {
  if (min <= 0) return 100;
  return Math.min(100, Math.round((current / (min * 2)) * 100));
}

function getStatusDotColor(status) {
  if (status === 'In Stock') return 'var(--color-success)';
  if (status === 'Low Stock') return 'var(--color-warning)';
  return 'var(--color-danger)';
}

function isValidRow(item) {
  return item != null && typeof item === 'object' && item.sku;
}

export default function Inventory() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [sortKey, setSortKey] = useState('id');
  const [sortDir, setSortDir] = useState('asc');
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustType, setAdjustType] = useState('');
  const [adjustError, setAdjustError] = useState(null);

  const { data: rawInventory, loading, refetch } = useAsync(() => getInventory(), []);

  const { user } = useAuth();
  const userRole = user?.role?.toLowerCase() || '';

  const canView = true;
  const canEdit = ['admin', 'super-admin', 'manager'].includes(userRole);
  const canStockIn = ['admin', 'super-admin', 'manager'].includes(userRole);
  const canStockOut = ['admin', 'super-admin', 'manager'].includes(userRole);
  const canDelete = ['admin', 'super-admin'].includes(userRole);
  const hasAnyAction = canView && (canEdit || canStockIn || canStockOut || canDelete);

  useEffect(() => {
    if (rawInventory) {
      console.log('[Inventory] API response:', rawInventory);
      console.log('[Inventory] Row count:', Array.isArray(rawInventory) ? rawInventory.length : 'not an array');
    }
  }, [rawInventory]);

  const inventory = useMemo(() => {
    const items = Array.isArray(rawInventory) ? rawInventory : [];
    return items.filter((item) => item != null && typeof item === 'object');
  }, [rawInventory]);

  const resetFilters = useCallback(() => {
    setSearch('');
    setCategory('');
    setStockStatus('');
    setPage(1);
  }, []);

  const handleSort = useCallback((key) => {
    setSortKey((prev) => {
      if (prev === key) {
        setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        return key;
      }
      setSortDir('asc');
      return key;
    });
  }, []);

  const getSortIcon = useCallback(
    (key) => {
      if (sortKey !== key) return 'chevrons-up-down';
      return sortDir === 'asc' ? 'chevron-up' : 'chevron-down';
    },
    [sortKey, sortDir]
  );

  const filtered = useMemo(() => {
    let result = inventory.filter((item) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !search ||
        (item.product && item.product.toLowerCase().includes(q)) ||
        (item.sku && item.sku.toLowerCase().includes(q)) ||
        (item.category && item.category.toLowerCase().includes(q)) ||
        (item.id && item.id.toLowerCase().includes(q));
      const matchesCategory = !category || item.category === category;
      const matchesStatus = !stockStatus || item.status === stockStatus;
      return matchesSearch && matchesCategory && matchesStatus;
    });

    result.sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'current' || sortKey === 'min') {
        aVal = Number(aVal) || 0;
        bVal = Number(bVal) || 0;
      } else {
        aVal = String(aVal || '').toLowerCase();
        bVal = String(bVal || '').toLowerCase();
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [inventory, search, category, stockStatus, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const totalProducts = inventory.length;
  const totalStockUnits = inventory.reduce((sum, i) => sum + (Number(i.current) || 0), 0);
  const lowStockCount = inventory.filter((i) => i.status === 'Low Stock').length;
  const outOfStockCount = inventory.filter((i) => i.status === 'Out of Stock').length;
  const needsAttention = inventory.filter((i) => i.status !== 'In Stock');

  const handleAdjust = async (payload) => {
    setAdjustError(null);
    try {
      await adjustStock(payload);
      setAdjustTarget(null);
      refetch();
    } catch (err) {
      setAdjustError(err.message || 'Adjustment failed.');
    }
  };

  const openAdjust = useCallback((item, type) => {
    setAdjustTarget(item);
    setAdjustType(type);
  }, []);

  const renderSortHeader = (key, label, width) => (
    <th
      key={key}
      className={`inv-th inv-th-sortable ${sortKey === key ? 'inv-th-active' : ''}`}
      style={width ? { width } : undefined}
    >
      <button
        type="button"
        className="inv-sort-btn"
        onClick={() => handleSort(key)}
      >
        {label}
        <Icon name={getSortIcon(key)} size={14} />
      </button>
    </th>
  );

  const renderEmptyState = () => (
    <tr>
      <td colSpan={hasAnyAction ? 9 : 8}>
        <div className="inv-empty">
          <div className="inv-empty-icon">
            <Icon name="inventory" size={48} />
          </div>
          <h3 className="inv-empty-title">No Inventory Data Found</h3>
          <p className="inv-empty-desc">
            {search || category || stockStatus
              ? 'No records match your current filters. Try adjusting your search or filters.'
              : 'No inventory records available.'}
          </p>
          <div className="inv-empty-actions">
            {(search || category || stockStatus) && (
              <Button variant="outline" onClick={resetFilters}>
                {t('inventory.reset')}
              </Button>
            )}
            <Button variant="primary" onClick={() => navigate('/products/create')}>
              <Icon name="plus" size={16} />
              Add Product
            </Button>
          </div>
        </div>
      </td>
    </tr>
  );

  const renderLoadingState = () => (
    <tr>
      <td colSpan={hasAnyAction ? 9 : 8} className="inv-loading-cell">
        <div className="inv-skeleton">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="inv-skeleton-row">
              <div className="inv-skeleton-cell" style={{ width: '80px' }} />
              <div className="inv-skeleton-cell" style={{ width: '200px' }} />
              <div className="inv-skeleton-cell inv-skeleton-circle" style={{ width: '32px' }} />
              <div className="inv-skeleton-cell" style={{ width: '80px' }} />
              <div className="inv-skeleton-cell" style={{ width: '100px' }} />
              <div className="inv-skeleton-cell" style={{ width: '120px' }} />
              <div className="inv-skeleton-cell" style={{ width: '80px' }} />
              <div className="inv-skeleton-cell" style={{ width: '100px' }} />
              <div className="inv-skeleton-cell" style={{ width: '100px' }} />
              {hasAnyAction && <div className="inv-skeleton-cell" style={{ width: '120px' }} />}
            </div>
          ))}
        </div>
      </td>
    </tr>
  );

  const renderRow = (row, index) => {
    const rowKey = row.id || `row-${row.sku || index}`;
    const stockNum = Number(row.current) || 0;
    const minNum = Number(row.min) || 0;
    const rowClass = row.status === 'Out of Stock'
      ? 'inv-row row-danger'
      : row.status === 'Low Stock'
        ? 'inv-row row-warning'
        : 'inv-row';

    const updatedDate = row.updated || row.last_updated || row.updated_at || row.created_at;

    return (
      <tr key={rowKey} className={rowClass}>
        <td className="inv-td inv-td-id">{row.id || '—'}</td>
        <td className="inv-td inv-td-product">
          <div className="inv-product-cell">
            <div className="inv-product-thumb">
              <ProductImage
                src={row.image_url || row.image}
                alt={row.product || row.name || ''}
                size={36}
              />
            </div>
            <div className="inv-product-info">
              <span className="inv-product-name">{row.product || row.name || '—'}</span>
              {row.sku && <span className="inv-product-sku-sub">{row.sku}</span>}
            </div>
          </div>
        </td>
        <td className="inv-td inv-td-sku">
          {row.sku ? (
            <span className="inv-sku-badge">{row.sku}</span>
          ) : (
            <span className="inv-sku-badge inv-sku-badge--empty">—</span>
          )}
        </td>
        <td className="inv-td inv-td-category">
          <span className="inv-category-tag">{row.category || '—'}</span>
        </td>
        <td className="inv-td inv-td-stock">
          <div className="inv-stock-cell">
            <span className="inv-stock-value">{formatNumber(stockNum)}</span>
            <div className="inv-stock-bar">
              <div
                className="inv-stock-bar-fill"
                style={{
                  width: `${getStockBarWidth(stockNum, minNum)}%`,
                  background: getStockBarColor(stockNum, minNum),
                }}
              />
            </div>
          </div>
        </td>
        <td className="inv-td inv-td-reorder">{formatNumber(minNum)}</td>
        <td className="inv-td inv-td-status">
          <span
            className="inv-status-badge"
            data-status={(row.status || '').toLowerCase().replace(/\s/g, '-')}
          >
            <span
              className="inv-status-dot"
              style={{ background: getStatusDotColor(row.status) }}
            />
            {row.status || '—'}
          </span>
        </td>
        <td className="inv-td inv-td-date">{formatDate(updatedDate)}</td>
        <td className="inv-td inv-td-actions">
          <div className="inv-actions">
            {canView && (
              <button
                type="button"
                className="inv-action-btn inv-action-btn--view"
                title={t('inventory.view')}
                onClick={() => row.sku && navigate(`/inventory/${row.sku}`)}
              >
                <Icon name="eye" size={15} />
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                className="inv-action-btn inv-action-btn--edit"
                title={t('inventory.edit')}
                onClick={() => navigate(row.sku ? `/products?edit=${row.sku}` : '/products')}
              >
                <Icon name="pencil" size={15} />
              </button>
            )}
            {canStockIn && (
              <button
                type="button"
                className="inv-action-btn inv-action-btn--stockin"
                title={t('inventory.stockIn')}
                onClick={() => openAdjust(row, 'Stock In')}
              >
                <Icon name="plus" size={15} />
              </button>
            )}
            {canStockOut && (
              <button
                type="button"
                className="inv-action-btn inv-action-btn--stockout"
                title={t('inventory.stockOut')}
                onClick={() => openAdjust(row, 'Stock Out')}
              >
                <Icon name="minus" size={15} />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                className="inv-action-btn inv-action-btn--delete"
                title={t('inventory.delete')}
                onClick={() => {
                  if (window.confirm(t('inventory.deleteConfirm'))) {
                    console.log('Delete', row.sku);
                  }
                }}
              >
                <Icon name="trash" size={15} />
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="inv-page">
      <PageHeader title={t('inventory.title')} subtitle={t('inventory.subtitle')} />

      <div className="inv-stats-row">
        <div className="stat-grid inv-stats">
          <StatCard
            label={t('inventory.totalProducts')}
            value={totalProducts}
            icon="products"
            cardId="inv-total"
            sparkline={SPARKLINE_DATA['inv-total']}
            trend="+2"
            trendVariant="success"
          />
          <StatCard
            label={t('inventory.totalStockUnits')}
            value={formatNumber(totalStockUnits)}
            icon="inventory"
            cardId="inv-units"
            sparkline={SPARKLINE_DATA['inv-units']}
            trend="+8.2%"
            trendVariant="success"
          />
          <StatCard
            label={t('inventory.lowStockProducts')}
            value={lowStockCount}
            icon="bell"
            sparkline={SPARKLINE_DATA['inv-low']}
            trend={lowStockCount > 0 ? `${lowStockCount} items` : undefined}
            trendVariant="warning"
            cardId="inv-low"
          />
          <StatCard
            label={t('inventory.outOfStockProducts')}
            value={outOfStockCount}
            icon="inventory"
            sparkline={SPARKLINE_DATA['inv-out']}
            trend={outOfStockCount > 0 ? `${outOfStockCount} items` : undefined}
            trendVariant="danger"
            cardId="inv-out"
          />
        </div>
      </div>

      {needsAttention.length > 0 && (
        <Alert variant="warning" className="inv-alert inv-alert--compact" title={t('inventory.lowStockWarning')}>
          <span className="inv-alert-inline">
            <span className="inv-alert-count">{needsAttention.length}</span>
            {t('inventory.lowStockWarningDesc', {
              count: needsAttention.length,
              low: lowStockCount,
              out: outOfStockCount,
            })}
          </span>
        </Alert>
      )}

      {adjustError && (
        <Alert variant="danger" className="inv-alert">
          {adjustError}
        </Alert>
      )}

      <div className="inv-toolbar">
        <div className="inv-toolbar-search">
          <Icon name="search" size={16} className="inv-search-icon" />
          <input
            type="text"
            className="inv-search-input"
            placeholder={t('inventory.search')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {search && (
            <button
              type="button"
              className="inv-search-clear"
              onClick={() => {
                setSearch('');
                setPage(1);
              }}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>

        <div className="inv-toolbar-filters">
          <select
            className="inv-select"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t('inventory.category')}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            className="inv-select"
            value={stockStatus}
            onChange={(e) => {
              setStockStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t('inventory.stockStatus')}</option>
            {STOCK_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          {(search || category || stockStatus) && (
            <button type="button" className="inv-reset-btn" onClick={resetFilters}>
              <Icon name="close" size={14} />
              {t('inventory.reset')}
            </button>
          )}
        </div>
      </div>

      <div className="inv-table-wrapper">
        <table className="inv-table">
          <thead className="inv-table-head">
            <tr>
              {renderSortHeader('id', t('inventory.columns.id'), '80px')}
              {renderSortHeader('product', t('inventory.columns.product'), '280px')}
              {renderSortHeader('sku', t('inventory.columns.sku'), '100px')}
              {renderSortHeader('category', t('inventory.columns.category'), '110px')}
              {renderSortHeader('current', t('inventory.columns.currentStock'), '130px')}
              {renderSortHeader('min', t('inventory.columns.reorderLevel'), '100px')}
              {renderSortHeader('status', t('inventory.columns.status'), '110px')}
              {renderSortHeader('updated', t('inventory.columns.lastUpdated'), '100px')}
              {hasAnyAction && (
                <th className="inv-th inv-th-actions">{t('inventory.columns.action')}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading
              ? renderLoadingState()
              : pageRows.length === 0
                ? renderEmptyState()
                : pageRows.map((row, i) => renderRow(row, i)).filter(Boolean)}
          </tbody>
        </table>
      </div>

      {filtered.length > 0 && (
        <div className="inv-pagination">
          <div className="inv-pagination-info">
            {t('inventory.showing')}{' '}
            <strong>{(safePage - 1) * pageSize + 1}</strong>
            {' '}{t('inventory.of')}{' '}
            <strong>{filtered.length}</strong> {t('inventory.items')}
          </div>
          <div className="inv-pagination-right">
            <select
              className="inv-page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              {[5, 8, 10, 25, 50].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      )}

      <InventoryAdjustmentModal
        open={!!adjustTarget}
        product={adjustTarget?.product}
        defaultType={adjustType}
        onClose={() => {
          setAdjustTarget(null);
          setAdjustType('');
        }}
        onConfirm={handleAdjust}
      />
    </div>
  );
}
