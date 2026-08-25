import React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import DetailHeader from '../../components/business/DetailHeader.jsx';
import InfoRow from '../../components/business/InfoRow.jsx';
import Card from '../../components/common/Card.jsx';
import Table from '../../components/common/Table.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Loading from '../../components/common/Loading.jsx';
import IconButton from '../../components/common/actions/IconButton.jsx';
import StatusBadge from '../../components/business/StatusBadge.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getSupplier, getSupplierProducts, getSupplierPurchases } from '../../services/supplierApi.js';

export default function SupplierDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data, loading } = useAsync(async () => {
    const [supplier, products, purchases] = await Promise.all([
      getSupplier(id),
      getSupplierProducts(id),
      getSupplierPurchases(id),
    ]);
    return { supplier, products, related: purchases || [] };
  }, [id]);

  if (loading) return <Loading variant="page" />;

  if (!data || !data.supplier) {
    return (
      <EmptyState
        icon={<Icon name="customers" size={36} />}
        title="Supplier not found"
        description="This supplier may have been removed or the link is invalid."
        action={<Button onClick={() => navigate('/suppliers')}>Back to Suppliers</Button>}
      />
    );
  }

  const { supplier, products = [], related = [] } = data;

  const productColumns = [
    { key: 'id', header: 'ID', render: (v) => (
      <span style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-text-muted)' }}>{v}</span>
    ) },
    { key: 'name', header: 'Product', render: (v, row) => (
      <div>
        <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{v}</div>
        <div style={{ fontSize: 'var(--font-size-caption)', color: 'var(--color-text-muted)' }}>{row.sku}</div>
      </div>
    ) },
    { key: 'category', header: 'Category' },
    { key: 'price', header: 'Price', render: (v) => formatCurrency(v) },
    { key: 'stock', header: 'Stock' },
    { key: 'status', header: 'Status', render: (v) => <StatusBadge status={v} /> },
  ];

  const purchaseColumns = [
    { key: 'reference', header: 'Reference' },
    { key: 'date', header: 'Date', render: (v) => formatDate(v) },
    { key: 'total', header: 'Total', render: (v) => formatCurrency(v) },
    { key: 'status', header: 'Status', render: (v) => <StatusBadge status={v} /> },
    {
      key: 'action',
      header: 'Action',
      render: (_, row) => (
        <IconButton icon="eye" label="View details" onClick={() => navigate(`/purchases/${row.id}`)} />
      ),
    },
  ];

  return (
    <div>
      <DetailHeader
        title={supplier.name}
        subtitle={`Contact: ${supplier.contact_name || '—'}`}
        status={supplier.status}
        backTo="/suppliers"
        actions={
          <Button variant="outline" onClick={() => navigate(`/suppliers/${id}/edit`)}>
            Edit
          </Button>
        }
      />

      <div className="detail-grid">
        <div className="detail-main">
          <Card title="Products from this supplier">
            <Table
              columns={productColumns}
              data={products}
              emptyState={
                <EmptyState
                  icon={<Icon name="products" size={36} />}
                  title="No products linked"
                  description="This supplier currently has no products on record."
                />
              }
            />
          </Card>

          <Card title="Related Purchases">
            <Table
              columns={purchaseColumns}
              data={related}
              emptyState={
                <EmptyState
                  icon={<Icon name="sales" size={36} />}
                  title="No purchases yet"
                  description={
                    <span>
                      No purchase orders reference this supplier.{' '}
                      <Link to="/purchases/create">Create one</Link>.
                    </span>
                  }
                />
              }
            />
          </Card>
        </div>

        <div className="detail-side">
          <Card title="Supplier Information">
            <div className="info-grid">
              <InfoRow label="Name" value={supplier.name} />
              <InfoRow label="Status" value={<StatusBadge status={supplier.status} />} />
              <InfoRow label="Contact" value={supplier.contact_name || '—'} />
              <InfoRow label="Email" value={supplier.email || '—'} />
              <InfoRow label="Phone" value={supplier.phone || '—'} />
              <InfoRow label="Address" value={supplier.address || '—'} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
