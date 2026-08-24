import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import ConfirmModal from '../../components/business/ConfirmModal.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import RowActions from '../../components/common/actions/RowActions.jsx';
import { formatCurrency } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import {
  getExpenses,
  deleteExpense,
  EXPENSE_CATEGORIES,
  expenseCategoryVariant,
} from '../../services/expenseApi.js';

const PAGE_SIZE = 5;

const CATEGORY_OPTIONS = EXPENSE_CATEGORIES.map((c) => ({
  value: c,
  label: c.charAt(0).toUpperCase() + c.slice(1),
}));

export default function Expenses() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const { data: expenses = [], loading, refetch } = useAsync(() => getExpenses(), []);

  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      const matchesSearch =
        !search ||
        [e.title, e.category, e.note]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase());
      const matchesCategory = !category || e.category === category;
      const matchesFrom = !from || String(e.date) >= from;
      const matchesTo = !to || String(e.date) <= to;
      return matchesSearch && matchesCategory && matchesFrom && matchesTo;
    });
  }, [expenses, search, category, from, to]);

  const totalExpenses = useMemo(
    () => filtered.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [filtered]
  );
  const avgExpense = filtered.length ? totalExpenses / filtered.length : 0;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    {
      key: 'title',
      header: 'Title',
      render: (v, row) => (
        <div>
          <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>
          {row.note && (
            <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>
              {row.note}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (v) => <Badge variant={expenseCategoryVariant(v)}>{v}</Badge>,
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (v) => formatCurrency(v),
    },
    {
      key: 'date',
      header: 'Date',
      render: (v) => v,
    },
    {
      key: 'action',
      header: 'Actions',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <RowActions
          onEdit={() => navigate(`/expenses/${row.id}/edit`)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteExpense(deleteTarget.id);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setDeleteError(err.message || 'Delete failed.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Expenses"
        
        actions={
          <Button leftIcon={<Icon name="reports" size={18} />} onClick={() => navigate('/expenses/create')}>
            Add Expense
          </Button>
        }
      />

      <div className="stat-grid">
        <StatCard
          label="Total Expenses"
          value={formatCurrency(totalExpenses)}
          icon="reports"
          hint={`${filtered.length} entr${filtered.length === 1 ? 'y' : 'ies'}`}
        />
        <StatCard
          label="Average Expense"
          value={formatCurrency(avgExpense)}
          icon="products"
          hint="Per entry (filtered)"
        />
      </div>

      {deleteError && (
        <Alert variant="danger" className="login-alert">
          {deleteError}
        </Alert>
      )}

      <div className="page-toolbar">
        <div className="toolbar-field">
          <Input
            placeholder="Search title, category, or note…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="toolbar-field--sm">
          <Select
            placeholder="Category"
            options={CATEGORY_OPTIONS}
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="toolbar-field--sm">
          <Input type="date" label="From" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        </div>
        <div className="toolbar-field--sm">
          <Input type="date" label="To" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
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
            icon={<Icon name="reports" size={36} />}
            title="No expenses found"
            description="Adjust your search or filters, or add a new expense."
          />
        }
      />

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Expense"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
