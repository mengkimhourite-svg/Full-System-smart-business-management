import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import Table from '../../components/common/Table.jsx';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import Alert from '../../components/common/Alert.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import RowActions from '../../components/common/actions/RowActions.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { getBrands, deleteBrand } from '../../services/brandApi.js';

const PAGE_SIZE = 8;

export default function Brands() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const debouncedSearch = useDebounce(search, 300);
  const { data: brands = [], loading, refetch } = useAsync(() => getBrands({ search: debouncedSearch }), [debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(brands.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = brands.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    {
      key: 'name',
      header: t('brands.columns.name'),
      render: (v) => <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>,
    },
    { key: 'slug', header: t('brands.columns.slug'), render: (v) => <span style={{ fontFamily: 'var(--font-mono, monospace)' }}>{v}</span> },
    { key: 'description', header: t('brands.columns.description'), render: (v) => v || <span style={{ color: 'var(--color-text-muted)' }}>—</span> },
    {
      key: 'products_count',
      header: t('brands.columns.products'),
      render: (v) => <span className="badge badge-neutral">{v}</span>,
    },
    {
      key: 'action',
      header: t('brands.columns.actions'),
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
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
      setDeleteError(err.message || t('brands.deleteFailed'));
    }
  };

  return (
    <div>
      <PageHeader
        title={t('brands.title')}
        
        actions={
          <Button leftIcon={<Icon name="products" size={18} />} onClick={() => navigate('/brands/create')}>
            {t('brands.addBrand')}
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
          <Input
            placeholder={t('brands.search')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {search && (
          <Button variant="ghost" onClick={() => { setSearch(''); setPage(1); }}>
            {t('brands.reset')}
          </Button>
        )}
      </div>

      <Table
        columns={columns}
        data={pageRows}
        loading={loading}
        emptyState={
          <EmptyState
            icon={<Icon name="products" size={36} />}
            title={t('brands.noBrands')}
            description={t('brands.noBrandsDesc')}
          />
        }
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={!!deleteTarget}
        title={t('brands.deleteBrand')}
        message={
          deleteTarget
            ? t('brands.deleteConfirm', { name: deleteTarget.name })
            : ''
        }
        confirmLabel={t('brands.delete')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
