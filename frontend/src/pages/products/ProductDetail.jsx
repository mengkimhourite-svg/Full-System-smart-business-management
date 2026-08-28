import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DetailHeader from '../../components/business/DetailHeader.jsx';
import InfoRow from '../../components/business/InfoRow.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import Table from '../../components/common/Table.jsx';
import Icon from '../../components/common/Icon.jsx';
import { ProductImage } from '../../components/common/ImageUpload.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getProduct } from '../../services/productApi.js';
import { useTranslation } from 'react-i18next';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const { data: product, loading } = useAsync(() => getProduct(id), [id]);

  if (loading) return <Loading variant="page" />;

  if (!product) {
    return (
      <EmptyState
        icon={<Icon name="products" size={36} />}
        title={t('products.productNotFound')}
        description={t('products.productNotFoundDesc')}
        action={<Button onClick={() => navigate('/products')}>{t('common.back')}</Button>}
      />
    );
  }

  const min = product.min ?? 0;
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
              <span className="product-hero-thumb product-hero-thumb--zoomable" style={{ width: 100, height: 100 }}>
                <ProductImage
                  src={product.image_url || product.image}
                  alt={product.name}
                  size={100}
                />
              </span>
              <div>
                <div className="product-hero-name">{product.name}</div>
                <div className="product-hero-cat">{product.category}</div>
              </div>
            </div>
            {product.description && <p className="product-description">{product.description}</p>}

            <div className="info-grid">
              <InfoRow label="SKU" value={product.sku} />
              <InfoRow label="Category" value={product.category} />
              <InfoRow label="Price" value={formatCurrency(product.price)} />
              <InfoRow label="Current Stock" value={product.stock} />
              <InfoRow label="Minimum Stock" value={min} />
              <InfoRow label="Status" value={product.status} />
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
