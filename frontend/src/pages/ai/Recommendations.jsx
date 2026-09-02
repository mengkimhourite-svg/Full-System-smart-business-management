import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageHeader from '../../components/common/PageHeader.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import ActionButtons from '../../components/common/actions/ActionButtons.jsx';
import { useTranslation } from 'react-i18next';
import { useAsync } from '../../hooks/useAsync.js';
import { useChartTheme } from '../../hooks/useChartTheme.js';
import { getRecommendations } from '../../services/aiApi.js';
import { formatDate } from '../../utils/format.js';

const PAGE_SIZE = 10;

const priorityConfig = {
  High: { variant: 'danger', className: 'priority-badge--high' },
  Medium: { variant: 'warning', className: 'priority-badge--medium' },
  Low: { variant: 'success', className: 'priority-badge--low' },
};

const categoryConfig = {
  Inventory: { icon: 'inventory', color: 'var(--color-info)' },
  Sales: { icon: 'sales', color: 'var(--color-success)' },
  Marketing: { icon: 'customers', color: 'var(--color-secondary)' },
  Customers: { icon: 'customers', color: 'var(--color-warning)' },
  Finance: { icon: 'reports', color: 'var(--color-info)' },
  Purchasing: { icon: 'products', color: 'var(--color-warning)' },
};

const statusConfig = {
  Pending: { variant: 'default', className: 'status-badge--pending' },
  'In Progress': { variant: 'info', className: 'status-badge--in-progress' },
  Completed: { variant: 'success', className: 'status-badge--completed' },
};

function formatRecommendationId(id) {
  return `REC${String(id).padStart(3, '0')}`;
}

export default function Recommendations() {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [sortKey, setSortKey] = useState('impact_score');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const { data, loading } = useAsync(() => getRecommendations(), []);

  const recommendations = data?.recommendations || [];
  const summary = data?.summary || {};

  const filtered = useMemo(() => {
    let result = recommendations.filter((r) => {
      const matchesSearch =
        !search ||
        r.title.toLowerCase().includes(search.toLowerCase()) ||
        r.description.toLowerCase().includes(search.toLowerCase()) ||
        formatRecommendationId(r.id).toLowerCase().includes(search.toLowerCase());
      const matchesPriority = !priority || r.priority === priority;
      const matchesCategory = !category || r.category === category;
      const matchesStatus = !status || r.status === status;
      return matchesSearch && matchesPriority && matchesCategory && matchesStatus;
    });

    result.sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];
      if (sortKey === 'id' || sortKey === 'impact_score' || sortKey === 'ai_confidence') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else if (sortKey === 'created_at') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      } else {
        aVal = String(aVal || '').toLowerCase();
        bVal = String(bVal || '').toLowerCase();
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [recommendations, search, priority, category, status, sortKey, sortDir]);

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
        <span className="rec-id-badge">{formatRecommendationId(v)}</span>
      ),
    },
    {
      key: 'title',
      header: 'Recommendation',
      sortable: true,
      render: (v, row) => (
        <div className="rec-title-cell">
          <span className="rec-title">{v}</span>
          <span className="rec-description">{row.description}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortable: true,
      className: 'text-center',
      render: (v) => {
        const config = categoryConfig[v] || { icon: 'reports', color: 'var(--color-text-muted)' };
        return (
          <div className="rec-category">
            <Icon name={config.icon} size={14} style={{ color: config.color }} />
            <span>{v}</span>
          </div>
        );
      },
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      className: 'text-center',
      render: (v) => {
        const config = priorityConfig[v] || priorityConfig.Low;
        return (
          <Badge variant={config.variant} className={`priority-badge ${config.className}`}>
            {v}
          </Badge>
        );
      },
    },
    {
      key: 'impact_score',
      header: 'Impact Score',
      sortable: true,
      className: 'text-center',
      render: (v) => {
        const score = v || 0;
        const color = score >= 80 ? theme.status.success : score >= 60 ? theme.status.warning : 'var(--color-text-muted)';
        return (
          <div className="impact-score-cell">
            <div className="impact-score-bar">
              <div className="impact-score-fill" style={{ width: `${score}%`, backgroundColor: color }} />
            </div>
            <span className="impact-score-value" style={{ color }}>{score}</span>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      className: 'text-center',
      render: (v) => {
        const config = statusConfig[v] || statusConfig.Pending;
        return (
          <Badge variant={config.variant} className={`status-badge ${config.className}`}>
            <span className="status-dot" />
            {v}
          </Badge>
        );
      },
    },
    {
      key: 'created_at',
      header: 'Created Date',
      sortable: true,
      render: (v) => (
        <span className="rec-created-date">{formatDate(v)}</span>
      ),
    },
    {
      key: 'action',
      header: 'Actions',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <ActionButtons
          onView={() => console.log('View', row)}
          onEdit={() => console.log('Edit', row)}
          onDelete={() => {}}
        />
      ),
    },
  ];

  return (
    <div className="recommendations-page">
      <PageHeader
        title="AI Recommendations"
        subtitle="AI-powered business insights and actionable recommendations"
        actions={
          <Button variant="outline" leftIcon={<Icon name="sparkles" size={18} />} onClick={() => navigate('/ai')}>
            AI Hub
          </Button>
        }
      />

      {/* KPI Cards */}
      <motion.div
        className="recommendations-kpis"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="rec-kpi-card">
          <div className="rec-kpi-icon rec-kpi-icon--total">
            <Icon name="ai" size={20} />
          </div>
          <div className="rec-kpi-content">
            <span className="rec-kpi-value">{summary.total || 0}</span>
            <span className="rec-kpi-label">Total Recommendations</span>
          </div>
        </div>
        <div className="rec-kpi-card">
          <div className="rec-kpi-icon rec-kpi-icon--high">
            <Icon name="alert" size={20} />
          </div>
          <div className="rec-kpi-content">
            <span className="rec-kpi-value">{summary.high || 0}</span>
            <span className="rec-kpi-label">High Priority</span>
          </div>
        </div>
        <div className="rec-kpi-card">
          <div className="rec-kpi-icon rec-kpi-icon--medium">
            <Icon name="refresh" size={20} />
          </div>
          <div className="rec-kpi-content">
            <span className="rec-kpi-value">{summary.medium || 0}</span>
            <span className="rec-kpi-label">Medium Priority</span>
          </div>
        </div>
        <div className="rec-kpi-card">
          <div className="rec-kpi-icon rec-kpi-icon--low">
            <Icon name="check" size={20} />
          </div>
          <div className="rec-kpi-content">
            <span className="rec-kpi-value">{summary.low || 0}</span>
            <span className="rec-kpi-label">Low Priority</span>
          </div>
        </div>
      </motion.div>

      {/* Status Summary */}
      <motion.div
        className="recommendations-status-summary"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <div className="status-summary-item">
          <span className="status-summary-dot status-summary-dot--pending" />
          <span className="status-summary-label">Pending</span>
          <span className="status-summary-value">{summary.pending || 0}</span>
        </div>
        <div className="status-summary-item">
          <span className="status-summary-dot status-summary-dot--progress" />
          <span className="status-summary-label">In Progress</span>
          <span className="status-summary-value">{summary.inProgress || 0}</span>
        </div>
        <div className="status-summary-item">
          <span className="status-summary-dot status-summary-dot--completed" />
          <span className="status-summary-label">Completed</span>
          <span className="status-summary-value">{summary.completed || 0}</span>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        className="recommendations-filters"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <div className="recommendations-search">
          <Icon name="search" size={16} className="recommendations-search-icon" />
          <input
            type="text"
            placeholder="Search recommendations..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="recommendations-search-input"
          />
          {search && (
            <button
              className="recommendations-search-clear"
              onClick={() => setSearch('')}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="recommendations-filters-right">
          <select
            value={priority}
            onChange={(e) => { setPriority(e.target.value); setPage(1); }}
            className="recommendations-select"
          >
            <option value="">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className="recommendations-select"
          >
            <option value="">All Categories</option>
            <option value="Inventory">Inventory</option>
            <option value="Sales">Sales</option>
            <option value="Marketing">Marketing</option>
            <option value="Customers">Customers</option>
            <option value="Finance">Finance</option>
            <option value="Purchasing">Purchasing</option>
          </select>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="recommendations-select"
          >
            <option value="">All Status</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
          <Button variant="ghost" onClick={() => { setSearch(''); setPriority(''); setCategory(''); setStatus(''); setPage(1); }} className="recommendations-reset-btn">
            <Icon name="refresh" size={14} />
            Reset
          </Button>
        </div>
      </motion.div>

      {/* Table */}
      <motion.div
        className="recommendations-table-wrapper"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.4 }}
      >
        <div className="recommendations-table">
          <div className="recommendations-table-header">
            <div className="recommendations-table-row">
              {columns.map((col) => (
                <div
                  key={col.key}
                  className={`recommendations-table-header-cell ${col.className || ''} ${col.headerClassName || ''} ${col.sortable ? 'sortable' : ''}`}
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
          <div className="recommendations-table-body">
            {loading ? (
              <div className="recommendations-table-loading">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="recommendations-table-row skeleton-row">
                    {columns.map((col) => (
                      <div key={col.key} className={`recommendations-table-cell ${col.className || ''}`}>
                        <div className="skeleton-block" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : pageRows.length === 0 ? (
              <div className="recommendations-empty">
                <Icon name="ai" size={48} className="recommendations-empty-icon" />
                <h3>No recommendations found</h3>
                <p>Try adjusting your search criteria</p>
              </div>
            ) : (
              pageRows.map((row, idx) => (
                <motion.div
                  key={row.id || idx}
                  className="recommendations-table-row"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.03 }}
                >
                  {columns.map((col) => (
                    <div key={col.key} className={`recommendations-table-cell ${col.className || ''}`}>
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
      <div className="recommendations-pagination">
        <div className="recommendations-pagination-info">
          Showing {filtered.length > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0} to{' '}
          {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} recommendations
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>

      {/* AI Insights */}
      <motion.div
        className="recommendations-insights"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.5 }}
      >
        <div className="insights-header">
          <Icon name="sparkles" size={20} />
          <h3 className="insights-title">AI Insights</h3>
        </div>
        <div className="insights-grid">
          <div className="insight-card">
            <div className="insight-icon" style={{ backgroundColor: 'var(--color-primary-muted)', color: 'var(--color-primary)' }}>
              <Icon name="inventory" size={20} />
            </div>
            <div className="insight-content">
              <span className="insight-label">Inventory Optimization</span>
              <span className="insight-text">2 items need immediate restocking to prevent stockouts</span>
            </div>
          </div>
          <div className="insight-card">
            <div className="insight-icon" style={{ backgroundColor: 'var(--color-success-muted)', color: 'var(--color-success)' }}>
              <Icon name="sales" size={20} />
            </div>
            <div className="insight-content">
              <span className="insight-label">Sales Growth</span>
              <span className="insight-text">Bundle promotions could increase avg order by 18%</span>
            </div>
          </div>
          <div className="insight-card">
            <div className="insight-icon" style={{ backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
              <Icon name="customers" size={20} />
            </div>
            <div className="insight-content">
              <span className="insight-label">Customer Retention</span>
              <span className="insight-text">12 at-risk customers can be recovered with targeted campaigns</span>
            </div>
          </div>
          <div className="insight-card">
            <div className="insight-icon" style={{ backgroundColor: 'var(--color-info-muted)', color: 'var(--color-info)' }}>
              <Icon name="reports" size={20} />
            </div>
            <div className="insight-content">
              <span className="insight-label">Revenue Opportunities</span>
              <span className="insight-text">Pricing optimization could improve margins by 5-8%</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
