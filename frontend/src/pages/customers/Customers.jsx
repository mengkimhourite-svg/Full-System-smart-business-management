import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import RowActions from '../../components/common/actions/RowActions.jsx';
import { statusVariant, formatCurrency } from '../../utils/format.js';
import { useTranslation } from 'react-i18next';
import { useAsync } from '../../hooks/useAsync.js';
import { getCustomers, deleteCustomer } from '../../services/customerApi.js';
import { CUSTOMER_STATUSES } from '../../services/reference.js';

const PAGE_SIZE = 5;

export default function Customers() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: customers = [], loading, refetch } = useAsync(() => getCustomers(), []);

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      const matchesSearch =
        !search ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.email.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !status || c.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [customers, search, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
      {
        key: 'name',
        header: t('customers.customerName'),
        render: (v, row) => (
          <div>
            <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>
            <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>{row.email}</div>
          </div>
        ),
      },
      { key: 'phone', header: t('customers.phone') },
      { key: 'orders', header: t('customers.ordersCount') },
      { key: 'spent', header: t('customers.totalSpent'), render: (v) => formatCurrency(v) },
      { key: 'last', header: t('customers.lastPurchase') },
      {
        key: 'status',
        header: t('common.field.status'),
        render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
      },
      {
        key: 'action',
        header: t('common.actions'),
        headerClassName: 'actions-col',
        className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onView={() => navigate(`/customers/${encodeURIComponent(row.email)}`)}
          onEdit={() => navigate(`/customers/${encodeURIComponent(row.email)}/edit`)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteCustomer(deleteTarget.email);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setDeleteError(err.message || 'Delete failed.');
    }
  };

  return (
    <div>
      <PageHeader
        title={t('customers.title')}
        
        actions={
          <Button leftIcon={<Icon name="customers" size={18} />} onClick={() => navigate('/customers/create')}>
            {t('customers.addCustomer')}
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
          <Input placeholder={t('customers.searchPlaceholder')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="toolbar-field--sm">
          <Select placeholder={t('common.field.status')} options={CUSTOMER_STATUSES} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} />
        </div>
        <Button variant="ghost" onClick={resetFilters}>
          {t('common.reset')}
        </Button>
      </div>

      <Table
        columns={columns}
        data={pageRows}
        loading={loading}
        emptyState={<EmptyState icon={<Icon name="customers" size={36} />} title={t('customers.noCustomers')} description={t('customers.noCustomersHint')} />}
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={!!deleteTarget}
        title={t('customers.deleteCustomer')}
        message={deleteTarget ? t('customers.deleteConfirm', { name: deleteTarget.name }) : ''}
        confirmLabel={t('common.delete')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
