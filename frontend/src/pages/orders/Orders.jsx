import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import Alert from '../../components/common/Alert.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import RowActions from '../../components/common/actions/RowActions.jsx';
import IconButton from '../../components/common/actions/IconButton.jsx';
import KanbanBoard from '../../components/common/KanbanBoard.jsx';
import { formatCurrency, statusVariant } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getOrders, updateOrder, cancelOrder } from '../../services/orderApi.js';
import { ORDER_STATUSES } from '../../services/reference.js';

const PAGE_SIZE = 5;

export default function Orders() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [dateRange, setDateRange] = useState('');
  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelError, setCancelError] = useState(null);
  const [view, setView] = useState('table');
  const [boardItems, setBoardItems] = useState([]);

  const { data: orders = [], loading, refetch } = useAsync(() => getOrders(), []);

  useEffect(() => {
    if (view === 'board') {
      setBoardItems(orders.map((o) => ({ ...o, columnId: o.status })));
    }
  }, [orders, view]);

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setDateRange('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const matchesSearch =
        !search ||
        o.id.toLowerCase().includes(search.toLowerCase()) ||
        o.customer.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !status || o.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [orders, search, status]);

  const total = orders.length;
  const pending = orders.filter((o) => o.status === 'Pending').length;
  const completed = orders.filter((o) => o.status === 'Completed').length;
  const revenue = orders.reduce((sum, o) => sum + o.total, 0);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    { key: 'id', header: t('columns.orderId') },
    { key: 'customer', header: t('columns.customer') },
    { key: 'date', header: t('columns.date') },
    { key: 'items', header: t('columns.items') },
    { key: 'total', header: t('columns.total'), render: (v) => formatCurrency(v) },
    {
      key: 'payment',
      header: t('columns.payment'),
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    {
      key: 'status',
      header: t('columns.status'),
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    {
      key: 'action',
      header: t('columns.action'),
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onView={() => navigate(`/orders/${row.id}`)}
          moreItems={[{ label: t('cancelOrder'), icon: 'close', onClick: () => setCancelTarget(row) }]}
        />
      ),
    },
  ];

  const handleCancel = async () => {
    setCancelError(null);
    try {
      await cancelOrder(cancelTarget.id);
      setCancelTarget(null);
      refetch();
    } catch (err) {
      setCancelError(err.message || 'Cancel failed.');
    }
  };

  const handleBoardMove = (itemId, toCol, beforeId) => {
    const moved = boardItems.find((i) => i.id === itemId);
    const oldCol = moved?.columnId;
    setBoardItems((prev) => {
      const target = prev.find((i) => i.id === itemId);
      if (!target) return prev;
      const without = prev.filter((i) => i.id !== itemId);
      const updated = { ...target, columnId: toCol };
      let insertAt;
      if (beforeId == null) {
        insertAt = without.length;
        for (let i = without.length - 1; i >= 0; i--) {
          if (without[i].columnId === toCol) {
            insertAt = i + 1;
            break;
          }
        }
      } else {
        const idx = without.findIndex((i) => i.id === beforeId);
        insertAt = idx === -1 ? without.length : idx;
      }
      without.splice(insertAt, 0, updated);
      return without;
    });
    if (oldCol && oldCol !== toCol) {
      updateOrder(itemId, { status: toCol })
        .then(refetch)
        .catch((e) => setCancelError(e.message || 'Could not update status.'));
    }
  };

  const boardColumns = ORDER_STATUSES.map((s) => ({ id: s, title: s }));

  return (
    <div>
      <PageHeader
        title={t('title')}
        actions={
          <>
            <div className="segmented" role="group" aria-label="View mode">
              <button
                type="button"
                className={view === 'table' ? 'is-active' : ''}
                onClick={() => setView('table')}
                aria-pressed={view === 'table'}
              >
                <Icon name="reports" size={16} /> {t('table')}
              </button>
              <button
                type="button"
                className={view === 'board' ? 'is-active' : ''}
                onClick={() => setView('board')}
                aria-pressed={view === 'board'}
              >
                <Icon name="drag" size={16} /> {t('board')}
              </button>
            </div>
            <Button leftIcon={<Icon name="sales" size={18} />} onClick={() => navigate('/orders/create')}>
              {t('createOrder')}
            </Button>
          </>
        }
      />

      {cancelError && (
        <Alert variant="danger" className="login-alert">
          {cancelError}
        </Alert>
      )}

      <div className="stat-grid">
        <StatCard label={t('totalOrders')} value={total} icon="sales" />
        <StatCard label={t('pending')} value={pending} icon="bell" trend={t('toProcess')} trendVariant="warning" />
        <StatCard label={t('completed')} value={completed} icon="sales" trend={t('fulfilled')} trendVariant="success" />
        <StatCard label={t('revenue')} value={formatCurrency(revenue)} icon="reports" trend="+6.2%" trendVariant="success" />
      </div>

      {view === 'table' ? (
        <>
          <div className="page-toolbar">
            <div className="toolbar-field">
              <Input placeholder={t('search')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <div className="toolbar-field--sm">
              <Select placeholder={t('status')} options={ORDER_STATUSES} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} />
            </div>
            <div className="toolbar-field--sm">
              <Select
                placeholder={t('date')}
                options={[t('today'), t('thisWeek'), t('thisMonth')]}
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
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
            emptyState={<EmptyState icon={<Icon name="sales" size={36} />} title={t('noOrders')} description={t('noOrdersDesc')} />}
          />

          <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
        </>
      ) : (
        <KanbanBoard
          columns={boardColumns}
          items={boardItems}
          onMove={handleBoardMove}
          emptyLabel={t('noOrdersBoard')}
          renderCard={(item) => (
            <div>
              <div className="kanban-card-title">{item.id}</div>
              <div className="kanban-card-meta">
                <span>{item.customer}</span>
                <span>{formatCurrency(item.total)}</span>
              </div>
              <div className="kanban-card-meta">
                <Badge variant={statusVariant(item.status)}>{item.status}</Badge>
                <IconButton icon="eye" label="View details" onClick={() => navigate(`/orders/${item.id}`)} />
              </div>
            </div>
          )}
        />
      )}

      <ConfirmModal
        open={!!cancelTarget}
        title={t('cancelTitle')}
        message={cancelTarget ? t('cancelConfirm', { name: cancelTarget.id }) : ''}
        confirmLabel={t('cancelLabel')}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleCancel}
      />
    </div>
  );
}
