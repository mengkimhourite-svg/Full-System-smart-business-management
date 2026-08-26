import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import PageHeader from '../../components/common/PageHeader.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import Alert from '../../components/common/Alert.jsx';
import ActionButtons from '../../components/common/actions/ActionButtons.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getRoles, deleteRole } from '../../services/roleApi.js';

const ROLE_COLORS = {
  admin: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/20' },
  manager: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20' },
  staff: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
  viewer: { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/20' },
  default: { bg: 'bg-violet-500/10', text: 'text-violet-400', border: 'border-violet-500/20' },
};

const STATUS_CONFIG = {
  active: { label: 'Active', variant: 'success', dot: 'bg-emerald-400' },
  inactive: { label: 'Inactive', variant: 'neutral', dot: 'bg-slate-400' },
  archived: { label: 'Archived', variant: 'warning', dot: 'bg-amber-400' },
};

export default function Roles() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: roles = [], loading, refetch } = useAsync(() => getRoles(), []);

  const filteredRoles = useMemo(() => {
    return roles.filter((role) => {
      const matchesSearch = !searchQuery ||
        role.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        role.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || role.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [roles, searchQuery, statusFilter]);

  const stats = useMemo(() => ({
    total: roles.length,
    active: roles.filter(r => r.status === 'active').length || roles.length,
    permissions: roles.reduce((acc, r) => acc + (r.permissions?.length || 0), 0),
  }), [roles]);

  const getRoleColor = (slug) => {
    const key = slug?.toLowerCase() || 'default';
    return ROLE_COLORS[key] || ROLE_COLORS.default;
  };

  const columns = [
    {
      key: 'id',
      header: 'ID',
      width: '70px',
      render: (v, row, i) => (
        <span className="role-id">
          {v || i + 1}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Role Name',
      render: (v, row) => {
        const colors = getRoleColor(row.slug);
        return (
          <div className="role-cell">
            <div className={`role-avatar ${colors.bg} ${colors.text} ${colors.border}`}>
              {v?.charAt(0)?.toUpperCase() || 'R'}
            </div>
            <div className="role-info">
              <span className="role-name">{v}</span>
              <span className="role-slug">{row.slug}</span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'description',
      header: 'Description',
      render: (v) => (
        <span className="role-description">
          {v || <span className="text-muted">—</span>}
        </span>
      ),
    },
    {
      key: 'permissions',
      header: 'Permissions',
      width: '120px',
      render: (_, row) => {
        const count = row.permissions?.length || 0;
        return (
          <div className="role-permissions">
            <div className="permissions-bar">
              <div
                className="permissions-fill"
                style={{ width: `${Math.min((count / 20) * 100, 100)}%` }}
              />
            </div>
            <span className="permissions-count">{count}</span>
          </div>
        );
      },
    },
    {
      key: 'users_count',
      header: 'Users',
      width: '90px',
      render: (v, row) => (
        <div className="role-users">
          <Icon name="customers" size={14} className="role-users-icon" />
          <span>{v || row.users?.length || 0}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '100px',
      render: (v) => {
        const status = STATUS_CONFIG[v] || STATUS_CONFIG.active;
        return (
          <div className="role-status">
            <span className={`status-dot ${status.dot}`} />
            <span className="status-label">{status.label}</span>
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: '',
      width: '100px',
      render: (_, row) => (
        <ActionButtons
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

      {/* Stats cards */}
      <div className="roles-stats">
        <div className="role-stat-card">
          <div className="role-stat-icon role-stat-icon--total">
            <Icon name="settings" size={18} />
          </div>
          <div className="role-stat-content">
            <span className="role-stat-value">{stats.total}</span>
            <span className="role-stat-label">Total Roles</span>
          </div>
        </div>
        <div className="role-stat-card">
          <div className="role-stat-icon role-stat-icon--active">
            <Icon name="dashboard" size={18} />
          </div>
          <div className="role-stat-content">
            <span className="role-stat-value">{stats.active}</span>
            <span className="role-stat-label">Active</span>
          </div>
        </div>
        <div className="role-stat-card">
          <div className="role-stat-icon role-stat-icon--perms">
            <Icon name="reports" size={18} />
          </div>
          <div className="role-stat-content">
            <span className="role-stat-value">{stats.permissions}</span>
            <span className="role-stat-label">Permissions</span>
          </div>
        </div>
      </div>

      {/* Filters bar */}
      <div className="roles-filters">
        <div className="roles-search">
          <Icon name="search" size={16} className="roles-search-icon" />
          <input
            type="text"
            placeholder="Search roles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="roles-search-input"
          />
          {searchQuery && (
            <button className="roles-search-clear" onClick={() => setSearchQuery('')}>
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="roles-status-filter">
          {['all', 'active', 'inactive'].map((status) => (
            <button
              key={status}
              className={`roles-filter-btn ${statusFilter === status ? 'roles-filter-btn--active' : ''}`}
              onClick={() => setStatusFilter(status)}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {deleteError && (
        <Alert variant="danger">{deleteError}</Alert>
      )}

      {/* Table */}
      <div className="roles-table-wrapper">
        <table className="roles-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length}>
                  <div className="table-loading">
                    <div className="loading-spinner" />
                    <span>Loading roles...</span>
                  </div>
                </td>
              </tr>
            ) : filteredRoles.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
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
                </td>
              </tr>
            ) : (
              filteredRoles.map((row, i) => (
                <motion.tr
                  key={row.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: i * 0.03 }}
                >
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(row[col.key], row, i) : row[col.key]}
                    </td>
                  ))}
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </div>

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
