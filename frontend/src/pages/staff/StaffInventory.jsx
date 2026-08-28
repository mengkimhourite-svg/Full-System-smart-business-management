import React, { useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import { ProductImage } from '../../components/common/ImageUpload.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import { formatNumber, formatDate } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getInventory } from '../../services/inventoryApi.js';
import { useTranslation } from 'react-i18next';

const PAGE_SIZE = 10;
const CATEGORIES = ['Food', 'Beverage', 'Household', 'Electronics'];
const STOCK_STATUSES = ['In Stock', 'Low Stock', 'Out of Stock'];

function getStockStatusVariant(status) {
  if (status === 'In Stock') return 'success';
  if (status === 'Low Stock') return 'warning';
  return 'danger';
}

function getStockBarColor(current, min) {
  if (current === 0) return 'var(--color-danger, #ef4444)';
  if (current <= min) return 'var(--color-warning, #f59e0b)';
  return 'var(--color-success, #22c55e)';
}

function getStockBarWidth(current, min) {
  if (min <= 0) return 100;
  return Math.min(100, Math.round((current / (min * 2)) * 100));
}

export default function StaffInventory() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [sortKey, setSortKey] = useState('id');
  const [sortDir, setSortDir] = useState('asc');

  const { data: rawInventory, loading, error } = useAsync(() => getInventory(), []);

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
        (item.id && String(item.id).toLowerCase().includes(q));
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
  const inStockCount = inventory.filter((i) => i.status === 'In Stock').length;

  const renderSortHeader = (key, label, width) => (
    <th
      key={key}
      className={`si-th ${sortKey === key ? 'si-th--active' : ''}`}
      style={width ? { width } : undefined}
    >
      <button type="button" className="si-sort-btn" onClick={() => handleSort(key)}>
        {label}
        <Icon name={getSortIcon(key)} size={14} />
      </button>
    </th>
  );

  return (
    <div className="si-page">
      <PageHeader
        title={t('staff.inventory.title')}
        subtitle={t('staff.inventory.subtitle')}
        icon="inventory"
        actions={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Icon name="refresh" size={16} />}
            onClick={() => window.location.reload()}
          >
            {t('staff.inventory.refreshBtn')}
          </Button>
        }
      />

      <div className="si-info-banner">
        <Icon name="eye" size={16} />
        <span>{t('staff.inventory.readOnlyNotice')}</span>
      </div>

      <div className="si-kpis">
        <StatCard label={t('staff.inventory.totalProducts')} value={totalProducts} icon="products" cardId="si-total" />
        <StatCard label={t('staff.inventory.inStock')} value={inStockCount} icon="check" cardId="si-instock" />
        <StatCard label={t('staff.inventory.lowStock')} value={lowStockCount} icon="bell" cardId="si-low" />
        <StatCard label={t('staff.inventory.outOfStock')} value={outOfStockCount} icon="inventory" cardId="si-out" />
      </div>

      <div className="si-toolbar">
        <div className="si-search">
          <Icon name="search" size={16} className="si-search-icon" />
          <input
            type="text"
            className="si-search-input"
            placeholder={t('staff.inventory.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          {search && (
            <button type="button" className="si-search-clear" onClick={() => { setSearch(''); setPage(1); }}>
              <Icon name="close" size={14} />
            </button>
          )}
        </div>

        <div className="si-filters">
          <select
            className="si-select"
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          >
            <option value="">{t('staff.inventory.allCategories')}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            className="si-select"
            value={stockStatus}
            onChange={(e) => { setStockStatus(e.target.value); setPage(1); }}
          >
            <option value="">{t('staff.inventory.allStatuses')}</option>
            {STOCK_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          {(search || category || stockStatus) && (
            <button type="button" className="si-reset-btn" onClick={resetFilters}>
              <Icon name="close" size={14} />
              {t('staff.inventory.resetBtn')}
            </button>
          )}
        </div>
      </div>

      <div className="si-table-wrapper">
        <table className="si-table">
          <thead>
            <tr>
              {renderSortHeader('id', 'ID', '70px')}
              {renderSortHeader('product', 'Product Name', '200px')}
              <th className="si-th" style={{ width: '60px' }}>Image</th>
              {renderSortHeader('sku', 'SKU', '100px')}
              {renderSortHeader('category', 'Category', '110px')}
              {renderSortHeader('current', 'Current Stock', '130px')}
              {renderSortHeader('status', 'Status', '120px')}
              {renderSortHeader('updated', 'Last Updated', '110px')}
              <th className="si-th si-th--actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="si-loading">
                  <div className="si-skeleton">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="si-skeleton-row">
                        <div className="si-skeleton-cell" style={{ width: '60px' }} />
                        <div className="si-skeleton-cell" style={{ width: '180px' }} />
                        <div className="si-skeleton-cell si-skeleton-circle" style={{ width: '36px' }} />
                        <div className="si-skeleton-cell" style={{ width: '80px' }} />
                        <div className="si-skeleton-cell" style={{ width: '90px' }} />
                        <div className="si-skeleton-cell" style={{ width: '100px' }} />
                        <div className="si-skeleton-cell" style={{ width: '100px' }} />
                        <div className="si-skeleton-cell" style={{ width: '90px' }} />
                        <div className="si-skeleton-cell" style={{ width: '60px' }} />
                      </div>
                    ))}
                  </div>
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={9}>
                  <div className="si-empty">
                    <div className="si-empty-icon">
                      <Icon name="alert-triangle" size={48} />
                    </div>
                    <h3>{t('staff.inventory.loadError', 'Failed to load inventory')}</h3>
                    <p>{error.message || t('staff.inventory.loadErrorDesc', 'An error occurred while fetching inventory data.')}</p>
                    <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
                      {t('staff.inventory.retry', 'Retry')}
                    </Button>
                  </div>
                </td>
              </tr>
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={9}>
                  <div className="si-empty">
                    <div className="si-empty-icon">
                      <Icon name="inventory" size={48} />
                    </div>
                    <h3>{t('staff.inventory.noDataFound')}</h3>
                    <p>
                      {search || category || stockStatus
                        ? t('staff.inventory.noDataDesc')
                        : t('staff.inventory.noDataAvailable')}
                    </p>
                    {(search || category || stockStatus) && (
                      <Button variant="outline" size="sm" onClick={resetFilters}>{t('staff.inventory.resetFilters')}</Button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              pageRows.map((row, i) => {
                const rowKey = row.id || `row-${row.sku || i}`;
                const stockNum = Number(row.current) || 0;
                const minNum = Number(row.min) || 0;
                const updatedDate = row.updated || row.last_updated || row.updated_at;

                return (
                  <tr key={rowKey} className={`si-row ${row.status === 'Out of Stock' ? 'si-row--danger' : row.status === 'Low Stock' ? 'si-row--warning' : ''}`}>
                    <td className="si-td si-td--id">{row.id || '—'}</td>
                    <td className="si-td si-td--product">
                      <span className="si-product-name">{row.product || row.name || '—'}</span>
                    </td>
                    <td className="si-td si-td--image">
                      <ProductImage src={row.image_url || row.image} alt={row.product || row.name || ''} size={36} />
                    </td>
                    <td className="si-td si-td--sku">
                      {row.sku ? <span className="si-sku-badge">{row.sku}</span> : <span className="si-sku-badge si-sku-badge--empty">—</span>}
                    </td>
                    <td className="si-td si-td--category">
                      <span className="si-category-tag">{row.category || '—'}</span>
                    </td>
                    <td className="si-td si-td--stock">
                      <div className="si-stock-cell">
                        <span className="si-stock-value">{formatNumber(stockNum)}</span>
                        <div className="si-stock-bar">
                          <div
                            className="si-stock-bar-fill"
                            style={{
                              width: `${getStockBarWidth(stockNum, minNum)}%`,
                              background: getStockBarColor(stockNum, minNum),
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="si-td si-td--status">
                      <Badge variant={getStockStatusVariant(row.status)}>
                        {row.status || '—'}
                      </Badge>
                    </td>
                    <td className="si-td si-td--date">{formatDate(updatedDate)}</td>
                    <td className="si-td si-td--actions">
                      <button
                        type="button"
                        className="si-action-btn"
                        title="View Details"
                        onClick={() => row.sku && navigate(`/inventory/${row.sku}`)}
                      >
                        <Icon name="eye" size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > 0 && (
        <div className="si-pagination">
          <div className="si-pagination-info">
            Showing <strong>{(safePage - 1) * pageSize + 1}</strong> to{' '}
            <strong>{Math.min(safePage * pageSize, filtered.length)}</strong> of{' '}
            <strong>{filtered.length}</strong> items
          </div>
          <div className="si-pagination-right">
            <select
              className="si-page-size"
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
            >
              {[10, 25, 50].map((s) => (
                <option key={s} value={s}>{s} / page</option>
              ))}
            </select>
            <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      )}
    </div>
  );
}
