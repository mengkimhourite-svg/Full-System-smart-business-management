import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { getCategories, deleteCategory } from '../../services/categoryApi.js';

const PAGE_SIZE = 8;

export default function Categories() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: categories = [], loading, refetch } = useAsync(() => getCategories({ search }), [search]);

  const totalPages = Math.max(1, Math.ceil(categories.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = categories.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (v, row) => (
        <div>
          <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>
          {row.parent_id != null && (
            <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>
              Subcategory
            </div>
          )}
        </div>
      ),
    },
    { key: 'slug', header: 'Slug', render: (v) => <span style={{ fontFamily: 'var(--font-mono, monospace)' }}>{v}</span> },
    { key: 'description', header: 'Description', render: (v) => v || <span style={{ color: 'var(--color-text-muted)' }}>—</span> },
    {
      key: 'products_count',
      header: 'Products',
      render: (v) => <span className="badge badge-neutral">{v}</span>,
    },
    {
      key: 'action',
      header: 'Actions',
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
      setDeleteError(err.message || 'Delete failed.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Categories"
        
        actions={
          <Button leftIcon={<Icon name="products" size={18} />} onClick={() => navigate('/categories/create')}>
            Add Category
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
            placeholder="Search categories…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {search && (
          <Button variant="ghost" onClick={() => { setSearch(''); setPage(1); }}>
            Reset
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
            title="No categories found"
            description="Adjust your search or add a new category."
          />
        }
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Category"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
