import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const navigate = useNavigate();

  const statusOptions = useMemo(() => [
    { value: 'pending', label: t('pending') },
    { value: 'received', label: t('received') },
    { value: 'cancelled', label: t('cancelled') },
  ], [t]);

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
    { key: 'reference', header: t('columns.reference') },
    { key: 'supplier', header: t('columns.supplier'), render: (_, row) => row.supplier?.name || '—' },
    { key: 'date', header: t('columns.date'), render: (v) => formatDate(v) },
    { key: 'total', header: t('columns.total'), render: (v) => formatCurrency(v) },
    {
      key: 'status',
      header: t('columns.status'),
      render: (v) => <StatusBadge status={v} />,
    },
    {
      key: 'action',
      header: t('columns.actions'),
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onView={() => navigate(`/purchases/${row.id}`)}
          moreItems={[
            ...(row.status === 'pending'
              ? [
                  { label: t('receive'), icon: 'download', onClick: () => { setActionTarget(row); setActionType('receive'); } },
                  { label: t('cancelLabel'), icon: 'close', onClick: () => { setActionTarget(row); setActionType('cancel'); } },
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
      title: t('receivePurchase'),
      message: (target) => t('receiveConfirm', { name: target.reference }),
      label: t('receive'),
    },
    cancel: {
      title: t('cancelPurchase'),
      message: (target) => t('cancelConfirm', { name: target.reference }),
      label: t('cancelLabel'),
    },
  };

  const cfg = actionType ? actionConfig[actionType] : null;

  return (
    <div>
      <PageHeader
        title={t('title')}
        
        actions={
          <Button leftIcon={<Icon name="sales" size={18} />} onClick={() => navigate('/purchases/create')}>
            {t('createPurchase')}
          </Button>
        }
      />

      {actionError && (
        <Alert variant="danger" className="login-alert">
          {actionError}
        </Alert>
      )}

      <div className="stat-grid">
        <StatCard label={t('totalOrders')} value={purchases.length} icon="sales" />
        <StatCard label={t('pending')} value={pending} icon="bell" trend={t('toReceive')} trendVariant="warning" />
        <StatCard label={t('received')} value={received} icon="check" trend={t('fulfilled')} trendVariant="success" />
        <StatCard label={t('totalSpend')} value={formatCurrency(totalSpend)} icon="reports" trend={t('receivedPending')} trendVariant="info" />
      </div>

      <div className="page-toolbar">
        <div className="toolbar-field">
          <Input
            placeholder={t('search')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="toolbar-field--sm">
          <Select
            placeholder={t('status')}
            options={statusOptions}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Button variant="ghost" onClick={resetFilters}>
          {t('reset')}
        </Button>
      </div>

      <Table
        columns={columns}
        data={pageRows}
        loading={loading}
        emptyState={
          <EmptyState
            icon={<Icon name="sales" size={36} />}
            title={t('noPurchases')}
            description={t('noPurchasesDesc')}
          />
        }
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={!!actionTarget}
        title={cfg?.title || t('confirm')}
        message={actionTarget && cfg ? cfg.message(actionTarget) : ''}
        confirmLabel={cfg?.label || t('confirm')}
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
