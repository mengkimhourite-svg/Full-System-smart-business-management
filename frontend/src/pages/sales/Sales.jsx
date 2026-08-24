import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import RowActions from '../../components/common/actions/RowActions.jsx';
import { formatCurrency, formatDate, statusVariant } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getSales } from '../../services/salesApi.js';
import { ORDER_STATUSES } from '../../services/reference.js';

const PAGE_SIZE = 5;

export default function Sales() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [dateRange, setDateRange] = useState('');
  const [page, setPage] = useState(1);

  const { data: sales = [], loading, refetch } = useAsync(() => getSales(), []);

  const filtered = useMemo(() => {
    return sales.filter((s) => {
      const matchesSearch =
        !search ||
        s.customer.toLowerCase().includes(search.toLowerCase()) ||
        s.invoice.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = !status || s.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [sales, search, status]);

  const revenue = sales.reduce((sum, s) => sum + s.total, 0);
  const pending = sales.filter((s) => s.status === 'Pending').length;
  const avg = sales.length ? revenue / sales.length : 0;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    { key: 'invoice', header: 'Invoice' },
    { key: 'customer', header: 'Customer' },
    { key: 'date', header: 'Date', render: (v) => formatDate(v) },
    { key: 'items', header: 'Items' },
    { key: 'total', header: 'Total', render: (v) => formatCurrency(v) },
    {
      key: 'payment',
      header: 'Payment Status',
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    {
      key: 'status',
      header: 'Order Status',
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    {
      key: 'action',
      header: 'Action',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions onView={() => navigate(`/sales/${row.invoice}`)} />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Sales"
        
        actions={
          <Button variant="outline" onClick={refetch} leftIcon={<Icon name="reports" size={18} />}>
            Refresh
          </Button>
        }
      />

      <div className="stat-grid">
        <StatCard label="Revenue" value={formatCurrency(revenue)} icon="reports" trend="+8.6%" trendVariant="success" />
        <StatCard label="Orders" value={sales.length} icon="sales" hint="This period" />
        <StatCard label="Avg Order Value" value={formatCurrency(avg)} icon="products" />
        <StatCard label="Pending" value={pending} icon="bell" trend="Awaiting payment" trendVariant="warning" />
      </div>

      <div className="page-toolbar">
        <div className="toolbar-field">
          <Input placeholder="Search invoice or customer…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="toolbar-field--sm">
          <Select
            placeholder="Date range"
            options={['This Week', 'This Month', 'This Quarter']}
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
          />
        </div>
        <div className="toolbar-field--sm">
          <Select
            placeholder="Status"
            options={ORDER_STATUSES}
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          />
        </div>
        <Button variant="ghost" onClick={() => { setSearch(''); setStatus(''); setDateRange(''); setPage(1); }}>
          Reset
        </Button>
      </div>

      <Table
        columns={columns}
        data={pageRows}
        loading={loading}
        emptyState={<EmptyState icon={<Icon name="sales" size={36} />} title="No sales found" description="Try adjusting your search or filters." />}
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
