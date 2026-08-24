import React from 'react';
import { useTranslation } from 'react-i18next';
import Loading from './Loading.jsx';
import EmptyState from './EmptyState.jsx';

export default function Table({
  columns = [],
  data = [],
  loading = false,
  emptyState,
  rowKey = 'id',
  className = '',
}) {
  const { t } = useTranslation();
  const classes = ['table-wrap', className].filter(Boolean).join(' ');

  const renderBody = () => {
    if (loading) {
      return (
        <tr>
          <td colSpan={columns.length}>
            <div className="table-loading">
              <Loading text={t('common.loading')} />
            </div>
          </td>
        </tr>
      );
    }

    if (data.length === 0) {
      return (
        <tr>
          <td colSpan={columns.length}>
            {emptyState || (
               <EmptyState title={t('common.table.noData')} description={t('common.table.empty')} />
            )}
          </td>
        </tr>
      );
    }

    return data.map((row, i) => (
      <tr key={row[rowKey] ?? i}>
          {columns.map((col) => (
            <td key={col.key} className={col.className}>
              {col.render ? col.render(row[col.key], row, i) : row[col.key]}
            </td>
          ))}
      </tr>
    ));
  };

  return (
    <div className={classes}>
      <table className="table">
        <thead>
          <tr>
          {columns.map((col) => (
            <th
              key={col.key}
              className={col.headerClassName}
              style={col.width ? { width: col.width } : undefined}
            >
              {col.header}
            </th>
          ))}
          </tr>
        </thead>
        <tbody>{renderBody()}</tbody>
      </table>
    </div>
  );
}
