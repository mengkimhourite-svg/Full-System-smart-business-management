import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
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
import { formatCurrency, formatDate } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getPurchases, receivePurchase, cancelPurchase } from '../../services/purchaseApi.js';

const PAGE_SIZE = 5;

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'received', label: 'Received' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function Purchases() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [actionTarget, setActionTarget] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [actionError, setActionError] = useState(null);

  const { data: purchases = [], loading, refetch } = useAsync(() => getPurchases(), []);

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    return purchases.filter((p) => {
      const matchesSearch =
        !search ||
        [p.reference, p.supplier?.name]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase());
      const matchesStatus = !status || p.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [purchases, search, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const received = purchases.filter((p) => p.status === 'received').length;
  const pending = purchases.filter((p) => p.status === 'pending').length;
  const totalSpend = purchases
    .filter((p) => p.status !== 'cancelled')
    .reduce((sum, p) => sum + (Number(p.total) || 0), 0);

  const columns = [
    { key: 'reference', header: 'Reference' },
    { key: 'supplier', header: 'Supplier', render: (_, row) => row.supplier?.name || '—' },
    { key: 'date', header: 'Date', render: (v) => formatDate(v) },
    { key: 'total', header: 'Total', render: (v) => formatCurrency(v) },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <StatusBadge status={v} />,
    },
    {
      key: 'action',
      header: 'Actions',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onView={() => navigate(`/purchases/${row.id}`)}
          moreItems={[
            ...(row.status === 'pending'
              ? [
                  { label: 'Receive', icon: 'download', onClick: () => { setActionTarget(row); setActionType('receive'); } },
                  { label: 'Cancel', icon: 'close', onClick: () => { setActionTarget(row); setActionType('cancel'); } },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  const handleConfirmAction = async () => {
    setActionError(null);
    try {
      if (actionType === 'receive') await receivePurchase(actionTarget.id);
      else if (actionType === 'cancel') await cancelPurchase(actionTarget.id);
      setActionTarget(null);
      setActionType(null);
      refetch();
    } catch (err) {
      setActionError(err.message || 'Action failed.');
    }
  };

  const actionConfig = {
    receive: {
      title: 'Receive Purchase',
      message: (t) => `Mark purchase "${t.reference}" as received? Stock will be updated.`,
      label: 'Receive',
    },
    cancel: {
      title: 'Cancel Purchase',
      message: (t) => `Are you sure you want to cancel purchase "${t.reference}"? This action cannot be undone.`,
      label: 'Cancel Purchase',
    },
  };

  const cfg = actionType ? actionConfig[actionType] : null;

  return (
    <div>
      <PageHeader
        title="Purchases"
        
        actions={
          <Button leftIcon={<Icon name="sales" size={18} />} onClick={() => navigate('/purchases/create')}>
            Create Purchase
          </Button>
        }
      />

      {actionError && (
        <Alert variant="danger" className="login-alert">
          {actionError}
        </Alert>
      )}

      <div className="stat-grid">
        <StatCard label="Total Orders" value={purchases.length} icon="sales" />
        <StatCard label="Pending" value={pending} icon="bell" trend="To receive" trendVariant="warning" />
        <StatCard label="Received" value={received} icon="check" trend="Fulfilled" trendVariant="success" />
        <StatCard label="Total Spend" value={formatCurrency(totalSpend)} icon="reports" trend="Received + pending" trendVariant="info" />
      </div>

      <div className="page-toolbar">
        <div className="toolbar-field">
          <Input
            placeholder="Search reference or supplier…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="toolbar-field--sm">
          <Select
            placeholder="Status"
            options={STATUS_OPTIONS}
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
            icon={<Icon name="sales" size={36} />}
            title="No purchases found"
            description="Adjust your search or filters, or create a new purchase order."
          />
        }
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={!!actionTarget}
        title={cfg?.title || 'Confirm'}
        message={actionTarget && cfg ? cfg.message(actionTarget) : ''}
        confirmLabel={cfg?.label || 'Confirm'}
        variant={actionType === 'cancel' ? 'danger' : 'primary'}
        onCancel={() => {
          setActionTarget(null);
          setActionType(null);
        }}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
