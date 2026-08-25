import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import RowActions from '../../components/common/actions/RowActions.jsx';
import InventoryAdjustmentModal from '../../components/business/InventoryAdjustmentModal.jsx';
import { formatDate, statusVariant } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getInventory, adjustStock } from '../../services/inventoryApi.js';
import { CATEGORIES, STOCK_STATUSES } from '../../services/reference.js';
import { useTranslation } from 'react-i18next';

const PAGE_SIZE = 5;

export default function Inventory() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [page, setPage] = useState(1);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustError, setAdjustError] = useState(null);

  const { data: inventory = [], loading, refetch } = useAsync(() => getInventory(), []);

  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setStockStatus('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    return inventory.filter((item) => {
      const matchesSearch =
        !search ||
        item.product.toLowerCase().includes(search.toLowerCase()) ||
        item.sku.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = !category || item.category === category;
      const matchesStatus = !stockStatus || item.status === stockStatus;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [inventory, search, category, stockStatus]);

  const total = inventory.length;
  const inStock = inventory.filter((i) => i.status === 'In Stock').length;
  const lowStock = inventory.filter((i) => i.status === 'Low Stock').length;
  const outOfStock = inventory.filter((i) => i.status === 'Out of Stock').length;
  const needsAttention = inventory.filter((i) => i.status !== 'In Stock');

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    { key: 'product', header: t('inventory.columns.product') },
    { key: 'sku', header: t('inventory.columns.sku') },
    { key: 'category', header: t('inventory.columns.category') },
    { key: 'current', header: t('inventory.columns.currentStock') },
    { key: 'min', header: t('inventory.columns.minimumStock') },
    {
      key: 'status',
      header: t('inventory.columns.status'),
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    { key: 'updated', header: t('inventory.columns.lastUpdated'), render: (v) => formatDate(v) },
    {
      key: 'action',
      header: t('inventory.columns.action'),
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onView={() => navigate(`/inventory/${row.sku}`)}
          moreItems={[{ label: t('inventory.adjustStock'), icon: 'refresh', onClick: () => setAdjustTarget(row.product) }]}
        />
      ),
    },
  ];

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

  return (
    <div>
      <PageHeader title={t('inventory.title')}  />

      <div className="stat-grid">
        <StatCard label={t('inventory.totalItems')} value={total} icon="inventory" />
        <StatCard label={t('inventory.inStock')} value={inStock} icon="products" trend={t('inventory.healthy')} trendVariant="success" />
        <StatCard label={t('inventory.lowStock')} value={lowStock} icon="bell" trend={t('inventory.reorderSoon')} trendVariant="warning" />
        <StatCard label={t('inventory.outOfStock')} value={outOfStock} icon="inventory" trend={t('inventory.urgent')} trendVariant="danger" />
      </div>

      {needsAttention.length > 0 && (
        <Alert variant="warning" title={t('inventory.lowStockWarning')} className="login-alert">
          {t('inventory.lowStockWarningDesc', { count: needsAttention.length, low: lowStock, out: outOfStock })}
        </Alert>
      )}

      {adjustError && (
        <Alert variant="danger" className="login-alert">
          {adjustError}
        </Alert>
      )}

      <div className="page-toolbar mt-section">
        <div className="toolbar-field">
          <Input placeholder={t('inventory.search')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="toolbar-field--sm">
          <Select placeholder={t('inventory.category')} options={CATEGORIES} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} />
        </div>
        <div className="toolbar-field--sm">
          <Select placeholder={t('inventory.stockStatus')} options={STOCK_STATUSES} value={stockStatus} onChange={(e) => { setStockStatus(e.target.value); setPage(1); }} />
        </div>
        <Button variant="ghost" onClick={resetFilters}>
          {t('common.reset')}
        </Button>
      </div>

      <Table
        columns={columns}
        data={pageRows}
        loading={loading}
        emptyState={<EmptyState icon={<Icon name="inventory" size={36} />} title={t('inventory.noItems')} description={t('inventory.noItemsDesc')} />}
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      <InventoryAdjustmentModal
        open={!!adjustTarget}
        product={adjustTarget}
        onClose={() => setAdjustTarget(null)}
        onConfirm={handleAdjust}
      />
    </div>
  );
}
