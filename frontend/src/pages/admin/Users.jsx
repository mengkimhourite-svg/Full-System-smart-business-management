import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { getUsers, deleteUser, USER_STATUSES } from '../../services/userApi.js';
import { getRoles } from '../../services/roleApi.js';
import { statusVariant } from '../../utils/format.js';

const PAGE_SIZE = 8;

export default function Users() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: users = [], loading, refetch } = useAsync(() => getUsers(), []);
  const { data: roles = [] } = useAsync(() => getRoles(), []);

  const roleOptions = useMemo(
    () => roles.map((r) => ({ value: r.slug, label: r.name })),
    [roles]
  );

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setRole('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        !search ||
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !status || u.status === status;
      const matchesRole = !role || u.role?.slug === role;
      return matchesSearch && matchesStatus && matchesRole;
    });
  }, [users, search, status, role]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    {
      key: 'name',
      header: 'User',
      render: (v, row) => (
        <div>
          <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>
          <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>{row.email}</div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (_, row) => <Badge variant="secondary">{row.role?.name || '—'}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (v) => <span style={{ color: 'var(--color-text-muted)' }}>{new Date(v).toLocaleDateString()}</span>,
    },
    {
      key: 'action',
      header: 'Actions',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onView={() => navigate(`/admin/users/${row.id}/edit`)}
          onEdit={() => navigate(`/admin/users/${row.id}/edit`)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteUser(deleteTarget.id);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setDeleteError(err.message || 'Delete failed.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Users"
        
        actions={
          <Button leftIcon={<Icon name="customers" size={18} />} onClick={() => navigate('/admin/users/create')}>
            Add User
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
            placeholder="Search name or email…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="toolbar-field--sm">
          <Select
            placeholder="Role"
            options={roleOptions}
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="toolbar-field--sm">
          <Select
            placeholder="Status"
            options={USER_STATUSES}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Button variant="ghost" onClick={resetFilters}>
          Reset
        </Button>
      </div>

      <Table
        columns={columns}
        data={pageRows}
        loading={loading}
        emptyState={
          <EmptyState
            icon={<Icon name="customers" size={36} />}
            title="No users found"
            description="Adjust your search or filters, or add a new user."
          />
        }
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete User"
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
