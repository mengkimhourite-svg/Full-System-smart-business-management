import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Table from '../../components/common/Table.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import Alert from '../../components/common/Alert.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import RowActions from '../../components/common/actions/RowActions.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getRoles, deleteRole } from '../../services/roleApi.js';

export default function Roles() {
  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: roles = [], loading, refetch } = useAsync(() => getRoles(), []);

  const columns = [
    {
      key: 'name',
      header: 'Role',
      render: (v, row) => (
        <div>
          <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>
          <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>{row.slug}</div>
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      render: (v) => <span style={{ color: 'var(--color-text-secondary)' }}>{v || '—'}</span>,
    },
    {
      key: 'permissions',
      header: 'Permissions',
      render: (_, row) => <Badge variant="info">{(row.permissions || []).length}</Badge>,
    },
    {
      key: 'action',
      header: 'Actions',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onEdit={() => navigate(`/admin/roles/${row.id}/edit`)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteRole(deleteTarget.id);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setDeleteError(err.message || 'Delete failed.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Roles"
        
        actions={
          <Button leftIcon={<Icon name="settings" size={18} />} onClick={() => navigate('/admin/roles/create')}>
            Add Role
          </Button>
        }
      />

      {deleteError && (
        <Alert variant="danger" className="login-alert">
          {deleteError}
        </Alert>
      )}

      <Table
        columns={columns}
        data={roles}
        loading={loading}
        emptyState={
          <EmptyState
            icon={<Icon name="settings" size={36} />}
            title="No roles found"
            description="Create a role to start grouping permissions."
            action={<Button onClick={() => navigate('/admin/roles/create')}>Add Role</Button>}
          />
        }
      />

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Role"
        message={
          deleteTarget
            ? `Are you sure you want to delete the "${deleteTarget.name}" role? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
