import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageHeader from '../../components/common/PageHeader.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import ActionButtons from '../../components/common/actions/ActionButtons.jsx';
import { useTranslation } from 'react-i18next';
import { useAsync } from '../../hooks/useAsync.js';
import { getUsers, deleteUser, USER_STATUSES } from '../../services/userApi.js';
import { getRoles } from '../../services/roleApi.js';
import { formatDate } from '../../utils/format.js';

const PAGE_SIZE = 10;

const statusConfig = {
  active: { variant: 'success', className: 'status-badge--active' },
  inactive: { variant: 'default', className: 'status-badge--inactive' },
  suspended: { variant: 'danger', className: 'status-badge--suspended' },
};

function getStatusConfig(status) {
  const key = String(status).toLowerCase();
  return statusConfig[key] || statusConfig.active;
}

function formatUserId(id) {
  return `USR${String(id).padStart(3, '0')}`;
}

function formatDateTime(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Users() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [role, setRole] = useState('');
  const [sortKey, setSortKey] = useState('id');
  const [sortDir, setSortDir] = useState('asc');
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
    let result = users.filter((u) => {
      const matchesSearch =
        !search ||
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.username?.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase()) ||
        formatUserId(u.id).toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !status || u.status === status;
      const matchesRole = !role || u.role?.slug === role;
      return matchesSearch && matchesStatus && matchesRole;
    });

    // Sort
    result.sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'id') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else if (sortKey === 'role') {
        aVal = String(a.role?.name || '').toLowerCase();
        bVal = String(b.role?.name || '').toLowerCase();
      } else if (sortKey === 'branch') {
        aVal = String(a.branch?.name || '').toLowerCase();
        bVal = String(b.branch?.name || '').toLowerCase();
      } else if (sortKey === 'last_login_at') {
        aVal = a.last_login_at ? new Date(a.last_login_at).getTime() : 0;
        bVal = b.last_login_at ? new Date(b.last_login_at).getTime() : 0;
      } else {
        aVal = String(aVal || '').toLowerCase();
        bVal = String(bVal || '').toLowerCase();
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [users, search, status, role, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const getSortIndicator = (key) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? ' ↑' : ' ↓';
  };

  const columns = [
    {
      key: 'id',
      header: 'ID',
      sortable: true,
      render: (v) => (
        <span className="user-id-badge">{formatUserId(v)}</span>
      ),
    },
    {
      key: 'name',
      header: 'Full Name',
      sortable: true,
      render: (v, row) => (
        <div className="user-name-cell">
          <div className="user-avatar-mini">
            {row.avatar ? (
              <img src={row.avatar} alt={v} className="user-avatar-img" />
            ) : (
              <span className="user-avatar-initials">{v?.charAt(0)?.toUpperCase()}</span>
            )}
          </div>
          <span className="user-name">{v}</span>
        </div>
      ),
    },
    {
      key: 'username',
      header: 'Username',
      sortable: true,
      render: (v) => (
        <span className="user-username">{v || '—'}</span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      sortable: true,
      render: (v) => (
        <span className="user-email">{v}</span>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      className: 'text-center',
      render: (_, row) => {
        const role = row.role;
        const roleColors = {
          admin: 'danger',
          manager: 'warning',
          sales: 'info',
          inventory: 'success',
          accountant: 'primary',
          staff: 'default',
        };
        const variant = roleColors[role?.slug] || 'secondary';
        return (
          <Badge variant={variant} className="user-role-badge">
            {role?.name || '—'}
          </Badge>
        );
      },
    },
    {
      key: 'branch',
      header: 'Branch',
      sortable: true,
      render: (_, row) => (
        <span className="user-branch">
          {row.branch?.name || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      className: 'text-center',
      render: (_, row) => {
        const status = row.status || 'active';
        const config = getStatusConfig(status);
        return (
          <Badge variant={config.variant} className={`status-badge ${config.className}`}>
            <span className="status-dot" />
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Badge>
        );
      },
    },
    {
      key: 'last_login_at',
      header: 'Last Login',
      sortable: true,
      render: (v) => (
        <span className="user-last-login">
          {formatDateTime(v)}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Actions',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <ActionButtons
          onView={() => navigate(`/admin/users/${row.id}/edit`)}
          onEdit={() => navigate(`/admin/users/${row.id}/edit`)}
          onDelete={() => setDeleteTarget(row)}
          customActions={[
            {
              key: 'reset',
              icon: 'refresh',
              label: 'Reset Password',
              onClick: () => handleResetPassword(row),
              className: 'action-btn--warning',
            },
          ]}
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

  const handleResetPassword = (user) => {
    // Placeholder for reset password functionality
    console.log('Reset password for:', user.name);
  };

  // Stats
  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === 'active').length;
    const inactive = users.filter((u) => u.status === 'inactive').length;
    const suspended = users.filter((u) => u.status === 'suspended').length;
    return { total, active, inactive, suspended };
  }, [users]);

  return (
    <div className="users-page">
      <PageHeader
        title="Users"
        subtitle="Manage user accounts, roles, and permissions"
        actions={
          <Button leftIcon={<Icon name="customers" size={18} />} onClick={() => navigate('/admin/users/create')}>
            Add User
          </Button>
        }
      />

      {/* Stats Cards */}
      <motion.div
        className="users-stats"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="user-stat-card">
          <div className="user-stat-icon user-stat-icon--total">
            <Icon name="customers" size={20} />
          </div>
          <div className="user-stat-content">
            <span className="user-stat-value">{stats.total}</span>
            <span className="user-stat-label">Total Users</span>
          </div>
        </div>
        <div className="user-stat-card">
          <div className="user-stat-icon user-stat-icon--active">
            <Icon name="check" size={20} />
          </div>
          <div className="user-stat-content">
            <span className="user-stat-value">{stats.active}</span>
            <span className="user-stat-label">Active Users</span>
          </div>
        </div>
        <div className="user-stat-card">
          <div className="user-stat-icon user-stat-icon--inactive">
            <Icon name="close" size={20} />
          </div>
          <div className="user-stat-content">
            <span className="user-stat-value">{stats.inactive}</span>
            <span className="user-stat-label">Inactive Users</span>
          </div>
        </div>
        <div className="user-stat-card">
          <div className="user-stat-icon user-stat-icon--suspended">
            <Icon name="alert" size={20} />
          </div>
          <div className="user-stat-content">
            <span className="user-stat-value">{stats.suspended}</span>
            <span className="user-stat-label">Suspended</span>
          </div>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        className="users-filters"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <div className="users-search">
          <Icon name="search" size={16} className="users-search-icon" />
          <input
            type="text"
            placeholder="Search by name, username, email, or ID..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="users-search-input"
          />
          {search && (
            <button
              className="users-search-clear"
              onClick={() => setSearch('')}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="users-filters-right">
          <select
            value={role}
            onChange={(e) => { setRole(e.target.value); setPage(1); }}
            className="users-role-select"
          >
            <option value="">All Roles</option>
            {roleOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="users-status-select"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
          <Button variant="ghost" onClick={resetFilters} className="users-reset-btn">
            <Icon name="refresh" size={14} />
            Reset
          </Button>
        </div>
      </motion.div>

      {deleteError && (
        <div className="users-error">
          <Icon name="alert" size={16} />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Table */}
      <motion.div
        className="users-table-wrapper"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <div className="users-table">
          <div className="users-table-header">
            <div className="users-table-row">
              {columns.map((col) => (
                <div
                  key={col.key}
                  className={`users-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  {col.header}
                  {col.sortable && (
                    <span className="sort-indicator">
                      {getSortIndicator(col.key) || ' ↕'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="users-table-body">
            {loading ? (
              <div className="users-table-loading">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="users-table-row skeleton-row">
                    {columns.map((col) => (
                      <div key={col.key} className={`users-table-cell ${col.className || ''}`}>
                        <div className="skeleton-block" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : pageRows.length === 0 ? (
              <div className="users-empty">
                <Icon name="customers" size={48} className="users-empty-icon" />
                <h3>No users found</h3>
                <p>Try adjusting your search criteria or add a new user</p>
              </div>
            ) : (
              pageRows.map((row, idx) => (
                <motion.div
                  key={row.id || idx}
                  className="users-table-row"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.03 }}
                >
                  {columns.map((col) => (
                    <div key={col.key} className={`users-table-cell ${col.className || ''}`}>
                      {col.render ? col.render(row[col.key], row) : row[col.key]}
                    </div>
                  ))}
                </motion.div>
              ))
            )}
          </div>
        </div>
      </motion.div>

      {/* Pagination */}
      <div className="users-pagination">
        <div className="users-pagination-info">
          Showing {filtered.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
          {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} users
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete User"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.name}? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
