import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: roles = [], loading, refetch } = useAsync(() => getRoles(), []);

  const columns = [
    {
      key: 'name',
      header: t('roles.columns.role'),
      render: (v, row) => (
        <div className="role-cell">
          <div className="role-avatar">{v?.charAt(0)?.toUpperCase() || 'R'}</div>
          <div>
            <div className="role-name">{v}</div>
            <div className="role-slug">{row.slug}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'description',
      header: t('roles.columns.description'),
      render: (v) => (
        <span className="role-description">
          {v || <span className="text-muted">—</span>}
        </span>
      ),
    },
    {
      key: 'permissions',
      header: t('roles.columns.permissions'),
      render: (_, row) => (
        <Badge variant="info">
          {(row.permissions || []).length} {t('roles.perms')}
        </Badge>
      ),
    },
    {
      key: 'action',
      header: '',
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
      setDeleteError(err.message || t('roles.deleteFailed'));
    }
  };

  return (
    <div className="page-stack">
      <PageHeader
        title={t('roles.title')}
        subtitle={t('roles.subtitle')}
        actions={
          <Button leftIcon={<Icon name="plus" size={16} />} onClick={() => navigate('/admin/roles/create')}>
            {t('roles.addRole')}
          </Button>
        }
      />

      {deleteError && (
        <Alert variant="danger">{deleteError}</Alert>
      )}

      <Table
        columns={columns}
        data={roles}
        loading={loading}
        emptyState={
          <EmptyState
            icon={<Icon name="settings" size={32} />}
            title={t('roles.noRoles')}
            description={t('roles.noRolesDesc')}
            action={
              <Button onClick={() => navigate('/admin/roles/create')} leftIcon={<Icon name="plus" size={16} />}>
                {t('roles.addRole')}
              </Button>
            }
          />
        }
      />

      <ConfirmModal
        open={!!deleteTarget}
        title={t('roles.deleteRole')}
        message={
          deleteTarget
            ? t('roles.deleteConfirm', { name: deleteTarget.name })
            : ''
        }
        confirmLabel={t('roles.delete')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
