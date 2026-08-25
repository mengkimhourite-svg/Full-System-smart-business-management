import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import Table from '../../components/common/Table.jsx';
import StatusBadge from '../../components/business/StatusBadge.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import Alert from '../../components/common/Alert.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import RowActions from '../../components/common/actions/RowActions.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getSuppliers, deleteSupplier } from '../../services/supplierApi.js';

const PAGE_SIZE = 5;

export default function Suppliers() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const STATUS_OPTIONS = [
    { value: 'active', label: t('suppliers.statusActive') },
    { value: 'inactive', label: t('suppliers.statusInactive') },
  ];

  const { data: suppliers = [], loading, refetch } = useAsync(() => getSuppliers(), []);

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    return suppliers.filter((s) => {
      const matchesSearch =
        !search ||
        [s.name, s.contact_name, s.email, s.phone]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase());
      const matchesStatus = !status || s.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [suppliers, search, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    {
      key: 'name',
      header: t('suppliers.columns.name'),
      render: (v, row) => (
        <div>
          <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>
          {row.address && (
            <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>{row.address}</div>
          )}
        </div>
      ),
    },
    { key: 'contact_name', header: t('suppliers.columns.contact') },
    { key: 'email', header: t('suppliers.columns.email') },
    { key: 'phone', header: t('suppliers.columns.phone') },
    {
      key: 'status',
      header: t('suppliers.columns.status'),
      render: (v) => <StatusBadge status={v} />,
    },
    {
      key: 'action',
      header: t('suppliers.columns.actions'),
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onView={() => navigate(`/suppliers/${row.id}`)}
          onEdit={() => navigate(`/suppliers/${row.id}/edit`)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteSupplier(deleteTarget.id);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setDeleteError(err.message || t('suppliers.deleteFailed'));
    }
  };

  return (
    <div>
      <PageHeader
        title={t('suppliers.title')}
        
        actions={
          <Button leftIcon={<Icon name="customers" size={18} />} onClick={() => navigate('/suppliers/create')}>
            {t('suppliers.addSupplier')}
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
            placeholder={t('suppliers.search')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="toolbar-field--sm">
          <Select
            placeholder={t('suppliers.status')}
            options={STATUS_OPTIONS}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Button variant="ghost" onClick={resetFilters}>
          {t('suppliers.reset')}
        </Button>
      </div>

      <Table
        columns={columns}
        data={pageRows}
        loading={loading}
        emptyState={
          <EmptyState
            icon={<Icon name="customers" size={36} />}
            title={t('suppliers.noSuppliers')}
            description={t('suppliers.noSuppliersDesc')}
          />
        }
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={!!deleteTarget}
        title={t('suppliers.deleteSupplier')}
        message={
          deleteTarget
            ? t('suppliers.deleteConfirm', { name: deleteTarget.name })
            : ''
        }
        confirmLabel={t('suppliers.delete')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
