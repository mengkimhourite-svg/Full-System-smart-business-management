import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DetailHeader from '../../components/business/DetailHeader.jsx';
import InfoRow from '../../components/business/InfoRow.jsx';
import Card from '../../components/common/Card.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Icon from '../../components/common/Icon.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import { formatCurrency, formatDate, statusVariant } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getInventoryItem } from '../../services/inventoryApi.js';
import { getProduct } from '../../services/productApi.js';
import { useTranslation } from 'react-i18next';

const MOVEMENTS = [
  { date: '2026-08-21', type: 'Stock In', qty: 50, reference: 'PO-1042', balance: 210 },
  { date: '2026-08-19', type: 'Stock Out', qty: -18, reference: 'ORD-1020', balance: 160 },
  { date: '2026-08-17', type: 'Stock In', qty: 40, reference: 'PO-1038', balance: 178 },
  { date: '2026-08-15', type: 'Adjustment', qty: -2, reference: 'Audit', balance: 138 },
  { date: '2026-08-12', type: 'Stock Out', qty: -25, reference: 'ORD-1009', balance: 140 },
];

export default function InventoryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const { data: item, loading } = useAsync(() => getInventoryItem(id), [id]);
  const { data: product } = useAsync(() => getProduct(id), [id]);

  if (loading) return <Loading variant="page" />;

  if (!item) {
    return (
      <EmptyState
        icon={<Icon name="inventory" size={36} />}
        title={t('common.itemNotFound', { type: 'Inventory item' })}
        description={t('common.itemNotFoundDesc', { type: 'inventory item' })}
        action={<Button onClick={() => navigate('/inventory')}>{t('inventory.back')}</Button>}
      />
    );
  }

  const price = product?.price ?? 0;
  const stockValue = item.current * price;

  const columns = [
    { key: 'date', header: 'Date', render: (v) => formatDate(v) },
    {
      key: 'type',
      header: 'Type',
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    { key: 'qty', header: 'Quantity' },
    { key: 'reference', header: 'Reference' },
    { key: 'balance', header: 'Balance' },
  ];

  return (
    <div>
      <DetailHeader
        title={item.product}
        subtitle={`SKU: ${item.sku}`}
        status={item.status}
        backTo="/inventory"
      />

      <div className="detail-grid">
        <div className="detail-main">
          <Card title="Stock Movement" description="Recent inventory transactions">
            <Table columns={columns} data={MOVEMENTS} />
          </Card>
        </div>

        <div className="detail-side">
          <Card title="Product Information">
            <div className="info-grid">
              <InfoRow label="Product" value={item.product} />
              <InfoRow label="SKU" value={item.sku} />
              <InfoRow label="Category" value={item.category} />
            </div>
          </Card>

          <Card title="Stock Summary">
            <div className="info-grid">
              <InfoRow label="Current Stock" value={item.current} />
              <InfoRow label="Minimum Stock" value={item.min} />
              <InfoRow label="Stock Status" value={item.status} />
              <InfoRow label="Stock Value" value={formatCurrency(stockValue)} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
