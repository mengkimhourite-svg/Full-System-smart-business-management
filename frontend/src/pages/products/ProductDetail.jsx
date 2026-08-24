import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DetailHeader from '../../components/business/DetailHeader.jsx';
import InfoRow from '../../components/business/InfoRow.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import Table from '../../components/common/Table.jsx';
import Icon from '../../components/common/Icon.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getProduct } from '../../services/productApi.js';

const PRODUCT_EXTRA = {
  'PR-25': { description: 'High-quality premium long-grain rice in a 25kg sack.', created: '2026-01-12', updated: '2026-08-21' },
  'CO-5': { description: 'Pure refined cooking oil, 5 litre bottle.', created: '2026-01-15', updated: '2026-08-21' },
  'SG-1': { description: 'Fine white granulated sugar, 1kg pack.', created: '2026-02-02', updated: '2026-08-20' },
  'SL-05': { description: 'Iodized table salt, 500g pack.', created: '2026-02-02', updated: '2026-08-20' },
  'TE-100': { description: 'Assorted black tea, 100 tea bags.', created: '2026-03-10', updated: '2026-08-19' },
  'DS-1': { description: 'Lemon-scented dish washing liquid, 1 litre.', created: '2026-03-18', updated: '2026-08-19' },
  'IN-30': { description: 'Instant noodles combo pack, 30 pieces.', created: '2026-04-01', updated: '2026-08-18' },
  'MW-15': { description: 'Natural mineral drinking water, 1.5 litre bottle.', created: '2026-04-05', updated: '2026-08-18' },
};

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: product, loading } = useAsync(() => getProduct(id), [id]);

  if (loading) return <Loading variant="page" />;

  if (!product) {
    return (
      <EmptyState
        icon={<Icon name="products" size={36} />}
        title="Product not found"
        description="This product may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/products')}>Back to Products</Button>}
      />
    );
  }

  const extra = PRODUCT_EXTRA[product.sku] || {
    description: 'No description available.',
    created: '2026-01-01',
    updated: '2026-08-01',
  };
  const min = product.min ?? 40;
  const unitsSold = 120 + (product.stock % 50);
  const revenue = unitsSold * product.price;
  const avgPrice = product.price;

  const recentSales = [
    { date: '2026-08-21', invoice: 'INV-2041', customer: 'Sokha Meas', qty: 12, total: 12 * product.price },
    { date: '2026-08-20', invoice: 'INV-2039', customer: 'Vannida Im', qty: 8, total: 8 * product.price },
    { date: '2026-08-19', invoice: 'INV-2037', customer: 'Bunna Khy', qty: 5, total: 5 * product.price },
  ];

  const columns = [
    { key: 'date', header: 'Date', render: (v) => formatDate(v) },
    { key: 'invoice', header: 'Invoice' },
    { key: 'customer', header: 'Customer' },
    { key: 'qty', header: 'Qty' },
    { key: 'total', header: 'Total', render: (v) => formatCurrency(v) },
  ];

  return (
    <div>
      <DetailHeader
        title={product.name}
        subtitle={`SKU: ${product.sku}`}
        status={product.status}
        backTo="/products"
      />

      <div className="detail-grid">
        <div className="detail-main">
          <Card>
            <div className="product-hero">
              <span className="product-hero-thumb">
                <Icon name="products" size={40} />
              </span>
              <div>
                <div className="product-hero-name">{product.name}</div>
                <div className="product-hero-cat">{product.category}</div>
              </div>
            </div>
            <p className="product-description">{extra.description}</p>

            <div className="info-grid">
              <InfoRow label="SKU" value={product.sku} />
              <InfoRow label="Category" value={product.category} />
              <InfoRow label="Price" value={formatCurrency(product.price)} />
              <InfoRow label="Current Stock" value={product.stock} />
              <InfoRow label="Minimum Stock" value={min} />
              <InfoRow label="Status" value={product.status} />
              <InfoRow label="Created" value={formatDate(extra.created)} />
              <InfoRow label="Last Updated" value={formatDate(extra.updated)} />
            </div>
          </Card>

          <Card title="Recent Sales" description="Latest transactions for this product">
            <Table columns={columns} data={recentSales} />
          </Card>
        </div>

        <div className="detail-side">
          <Card title="Sales Summary">
            <div className="stat-stack">
              <StatCard label="Total Units Sold" value={unitsSold} icon="sales" />
              <StatCard label="Revenue" value={formatCurrency(revenue)} icon="reports" trendVariant="success" />
              <StatCard label="Avg Selling Price" value={formatCurrency(avgPrice)} icon="products" />
            </div>
          </Card>

          <Card title="Inventory Summary">
            <div className="info-grid">
              <InfoRow label="Current Stock" value={product.stock} />
              <InfoRow label="Stock Movement" value="+18 / -6 this week" />
              <InfoRow label="Low-stock Threshold" value={min} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
