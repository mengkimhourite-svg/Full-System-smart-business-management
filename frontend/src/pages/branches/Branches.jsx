import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import Table from '../../components/common/Table.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import Alert from '../../components/common/Alert.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import RowActions from '../../components/common/actions/RowActions.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getBranches, deleteBranch, BRANCH_STATUSES } from '../../services/branchApi.js';

const PAGE_SIZE = 8;

export default function Branches() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: branches = [], loading, error, refetch } = useAsync(() => getBranches(), []);

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    return branches.filter((b) => {
      const matchesSearch =
        !search ||
        [b.name, b.location, b.contact_name, b.email, b.phone, b.business?.name]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase());
      const matchesStatus = !status || b.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [branches, search, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    {
      key: 'name',
      header: t('branches.columns.branch'),
      render: (v, row) => (
        <div>
          <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>
          <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>
            {row.location || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'contact',
      header: t('branches.columns.contact'),
      render: (_, row) => (
        <div>
          <div>{row.contact_name || '—'}</div>
          <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>
            {row.phone || row.email || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'business',
      header: t('branches.columns.business'),
      render: (_, row) =>
        row.business?.name ? (
          <Badge variant="secondary">{row.business.name}</Badge>
        ) : (
          <span style={{ color: 'var(--color-text-muted)' }}>—</span>
        ),
    },
    {
      key: 'status',
      header: t('branches.columns.status'),
      render: (v) => <Badge variant={v === 'active' ? 'success' : 'neutral'}>{v}</Badge>,
    },
    {
      key: 'action',
      header: t('branches.columns.actions'),
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onView={() => navigate(`/branches/${row.id}`)}
          onEdit={() => navigate(`/branches/${row.id}/edit`)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteBranch(deleteTarget.id);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setDeleteError(err.message || t('branches.deleteFailed'));
    }
  };

  return (
    <div className="page-stack">
      <PageHeader
        title={t('branches.title')}
        
        actions={
          <Button leftIcon={<Icon name="products" size={18} />} onClick={() => navigate('/branches/create')}>
            {t('branches.addBranch')}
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
            placeholder={t('branches.search')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="toolbar-field--sm">
          <Select
            placeholder={t('branches.status')}
            options={BRANCH_STATUSES}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Button variant="ghost" onClick={resetFilters}>
          {t('branches.reset')}
        </Button>
      </div>

      {error ? (
        <Alert variant="danger">{error.message || t('branches.loadError')}</Alert>
      ) : (
        <>
          <Table
            columns={columns}
            data={pageRows}
            loading={loading}
            emptyState={
              <EmptyState
                icon={<Icon name="products" size={36} />}
                title={t('branches.noBranches')}
                description={t('branches.noBranchesDesc')}
              />
            }
          />

          <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title={t('branches.deleteBranch')}
        message={
          deleteTarget
            ? t('branches.deleteConfirm', { name: deleteTarget.name })
            : ''
        }
        confirmLabel={t('branches.delete')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
