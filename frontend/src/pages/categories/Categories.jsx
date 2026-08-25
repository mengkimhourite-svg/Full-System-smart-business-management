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
import { getCategories, deleteCategory } from '../../services/categoryApi.js';

const PAGE_SIZE = 8;

export default function Categories() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const debouncedSearch = useDebounce(search, 300);
  const { data: categories = [], loading, refetch } = useAsync(() => getCategories({ search: debouncedSearch }), [debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(categories.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = categories.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    {
      key: 'name',
      header: t('categories.columns.name'),
      render: (v, row) => (
        <div>
          <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>
          {row.parent_id != null && (
            <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>
              {t('categories.subcategory')}
            </div>
          )}
        </div>
      ),
    },
    { key: 'slug', header: t('categories.columns.slug'), render: (v) => <span style={{ fontFamily: 'var(--font-mono, monospace)' }}>{v}</span> },
    { key: 'description', header: t('categories.columns.description'), render: (v) => v || <span style={{ color: 'var(--color-text-muted)' }}>—</span> },
    {
      key: 'products_count',
      header: t('categories.columns.products'),
      render: (v) => <span className="badge badge-neutral">{v}</span>,
    },
    {
      key: 'action',
      header: t('categories.columns.actions'),
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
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
      setDeleteError(err.message || t('categories.deleteFailed'));
    }
  };

  return (
    <div>
      <PageHeader
        title={t('categories.title')}
        
        actions={
          <Button leftIcon={<Icon name="products" size={18} />} onClick={() => navigate('/categories/create')}>
            {t('categories.addCategory')}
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
            placeholder={t('categories.search')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {search && (
          <Button variant="ghost" onClick={() => { setSearch(''); setPage(1); }}>
            {t('categories.reset')}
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
            title={t('categories.noCategories')}
            description={t('categories.noCategoriesDesc')}
          />
        }
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={!!deleteTarget}
        title={t('categories.deleteCategory')}
        message={
          deleteTarget
            ? t('categories.deleteConfirm', { name: deleteTarget.name })
            : ''
        }
        confirmLabel={t('categories.delete')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
