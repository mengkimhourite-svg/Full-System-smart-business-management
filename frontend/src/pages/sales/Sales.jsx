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
import { useTranslation } from 'react-i18next';

const PAGE_SIZE = 5;

export default function Sales() {
  const { t } = useTranslation();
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
    { key: 'invoice', header: t('sales.columns.invoice') },
    { key: 'customer', header: t('sales.columns.customer') },
    { key: 'date', header: t('sales.columns.date'), render: (v) => formatDate(v) },
    { key: 'items', header: t('sales.columns.items') },
    { key: 'total', header: t('sales.columns.total'), render: (v) => formatCurrency(v) },
    {
      key: 'payment',
      header: t('sales.columns.paymentStatus'),
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    {
      key: 'status',
      header: t('sales.columns.orderStatus'),
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    {
      key: 'action',
      header: t('sales.columns.action'),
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
        title={t('sales.title')}
        
        actions={
          <Button variant="outline" onClick={refetch} leftIcon={<Icon name="reports" size={18} />}>
            {t('sales.refresh')}
          </Button>
        }
      />

      <div className="stat-grid">
        <StatCard label={t('sales.revenue')} value={formatCurrency(revenue)} icon="reports" trend="+8.6%" trendVariant="success" />
        <StatCard label={t('sales.orders')} value={sales.length} icon="sales" hint="This period" />
        <StatCard label={t('sales.avgOrderValue')} value={formatCurrency(avg)} icon="products" />
        <StatCard label={t('sales.pending')} value={pending} icon="bell" trend="Awaiting payment" trendVariant="warning" />
      </div>

      <div className="page-toolbar">
        <div className="toolbar-field">
          <Input placeholder={t('sales.search')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="toolbar-field--sm">
          <Select
            placeholder={t('sales.dateRange')}
            options={[t('sales.thisWeek'), t('sales.thisMonth'), t('sales.thisQuarter')]}
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
          />
        </div>
        <div className="toolbar-field--sm">
          <Select
            placeholder={t('sales.status')}
            options={ORDER_STATUSES}
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          />
        </div>
        <Button variant="ghost" onClick={() => { setSearch(''); setStatus(''); setDateRange(''); setPage(1); }}>
          {t('common.reset')}
        </Button>
      </div>

      <Table
        columns={columns}
        data={pageRows}
        loading={loading}
        emptyState={<EmptyState icon={<Icon name="sales" size={36} />} title={t('sales.noSales')} description={t('sales.noSalesDesc')} />}
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
