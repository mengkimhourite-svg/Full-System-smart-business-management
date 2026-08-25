import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import Alert from '../../components/common/Alert.jsx';
import RowActions from '../../components/common/actions/RowActions.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import { statusVariant, formatCurrency } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getProducts, deleteProduct } from '../../services/productApi.js';
import { CATEGORIES, PRODUCT_STATUSES } from '../../services/reference.js';
import { useTranslation } from 'react-i18next';

const PAGE_SIZE = 5;

export default function Products() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: products = [], loading, refetch } = useAsync(() => getProducts(), []);

  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setStatus('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = !category || p.category === category;
      const matchesStatus = !status || p.status === status;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, category, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    {
      key: 'id',
      header: t('products.columns.id'),
      render: (v) => (
        <span style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-muted)' }}>
          {v}
        </span>
      ),
    },
    {
      key: 'name',
      header: t('products.columns.name'),
      render: (v, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span className="product-thumb">
            <Icon name="products" size={20} />
          </span>
          <div>
            <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>
            <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>{row.sku}</div>
          </div>
        </div>
      ),
    },
    { key: 'category', header: t('products.columns.category') },
    { key: 'price', header: t('products.columns.price'), render: (v) => formatCurrency(v) },
    { key: 'stock', header: t('products.columns.stock') },
    {
      key: 'status',
      header: t('products.columns.status'),
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    {
      key: 'action',
      header: t('products.columns.actions'),
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onView={() => navigate(`/products/${row.sku}`)}
          onEdit={() => navigate(`/products/${row.sku}/edit`)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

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
    <div>
      <PageHeader
        title={t('products.title')}
        
        actions={
          <Button leftIcon={<Icon name="plus" size={18} />} onClick={() => navigate('/products/create')}>
            {t('products.addProduct')}
          </Button>
        }
      />

      {deleteError && (
        <Alert variant="danger" className="login-alert">
          {deleteError}
        </Alert>
      )}

      <div className="page-toolbar">
        <div className="toolbar-field">
          <Input placeholder={t('products.search')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="toolbar-field--sm">
          <Select placeholder={t('products.category')} options={CATEGORIES} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} />
        </div>
        <div className="toolbar-field--sm">
          <Select placeholder={t('products.status')} options={PRODUCT_STATUSES} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} />
        </div>
        <Button variant="ghost" onClick={resetFilters}>
          {t('common.reset')}
        </Button>
      </div>

      <Table
        columns={columns}
        data={pageRows}
        loading={loading}
        emptyState={<EmptyState icon={<Icon name="products" size={36} />} title={t('products.noProducts')} description={t('products.noProductsDesc')} />}
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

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
