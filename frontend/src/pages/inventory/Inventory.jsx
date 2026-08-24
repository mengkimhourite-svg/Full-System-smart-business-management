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

const PAGE_SIZE = 5;

export default function Inventory() {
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
    { key: 'product', header: 'Product' },
    { key: 'sku', header: 'SKU' },
    { key: 'category', header: 'Category' },
    { key: 'current', header: 'Current Stock' },
    { key: 'min', header: 'Minimum Stock' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    { key: 'updated', header: 'Last Updated', render: (v) => formatDate(v) },
    {
      key: 'action',
      header: 'Action',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onView={() => navigate(`/inventory/${row.sku}`)}
          moreItems={[{ label: 'Adjust stock', icon: 'refresh', onClick: () => setAdjustTarget(row.product) }]}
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
      <PageHeader title="Inventory"  />

      <div className="stat-grid">
        <StatCard label="Total Items" value={total} icon="inventory" />
        <StatCard label="In Stock" value={inStock} icon="products" trend="Healthy" trendVariant="success" />
        <StatCard label="Low Stock" value={lowStock} icon="bell" trend="Reorder soon" trendVariant="warning" />
        <StatCard label="Out of Stock" value={outOfStock} icon="inventory" trend="Urgent" trendVariant="danger" />
      </div>

      {needsAttention.length > 0 && (
        <Alert variant="warning" title="Low stock warning" className="login-alert">
          {needsAttention.length} item(s) need attention — {lowStock} low and {outOfStock} out of stock.
        </Alert>
      )}

      {adjustError && (
        <Alert variant="danger" className="login-alert">
          {adjustError}
        </Alert>
      )}

      <div className="page-toolbar mt-section">
        <div className="toolbar-field">
          <Input placeholder="Search products or SKU…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="toolbar-field--sm">
          <Select placeholder="Category" options={CATEGORIES} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} />
        </div>
        <div className="toolbar-field--sm">
          <Select placeholder="Stock Status" options={STOCK_STATUSES} value={stockStatus} onChange={(e) => { setStockStatus(e.target.value); setPage(1); }} />
        </div>
        <Button variant="ghost" onClick={resetFilters}>
          Reset
        </Button>
      </div>

      <Table
        columns={columns}
        data={pageRows}
        loading={loading}
        emptyState={<EmptyState icon={<Icon name="inventory" size={36} />} title="No inventory items" description="No items match your current filters." />}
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
