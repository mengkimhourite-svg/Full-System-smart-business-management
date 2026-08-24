import React from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import Table from '../../components/common/Table.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import IconButton from '../../components/common/actions/IconButton.jsx';
import ContentGrid, { GridItem } from '../../components/layout/ContentGrid.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getProducts } from '../../services/productApi.js';
import { getCustomers } from '../../services/customerApi.js';
import { getOrders } from '../../services/orderApi.js';
import { getInventory } from '../../services/inventoryApi.js';

export default function StaffDashboard() {
  const navigate = useNavigate();
  const { data: products = [], loading: lp } = useAsync(() => getProducts(), []);
  const { data: customers = [], loading: lc } = useAsync(() => getCustomers(), []);
  const { data: orders = [], loading: lo } = useAsync(() => getOrders(), []);
  const { data: inventory = [], loading: li } = useAsync(() => getInventory(), []);

  const recentOrders = orders.slice(0, 5);
  const lowStock = inventory.filter((i) => i.stock !== undefined && i.stock <= (i.min ?? 20)).slice(0, 5);

  const orderColumns = [
    { key: 'id', header: 'Order' },
    { key: 'customer', header: 'Customer' },
    { key: 'date', header: 'Date', render: (v) => formatDate(v) },
    { key: 'total', header: 'Amount', render: (v) => formatCurrency(v) },
    {
      key: 'action',
      header: '',
      render: (_, row) => (
        <IconButton icon="eye" label="View details" onClick={() => navigate(`/staff/orders/${row.id}`)} />
      ),
    },
  ];

  const stockColumns = [
    { key: 'name', header: 'Product' },
    { key: 'sku', header: 'SKU' },
    { key: 'stock', header: 'Stock' },
  ];

  return (
    <div>
      <PageHeader
        title="Staff Workspace"
        
        actions={
          <Button variant="outline" onClick={() => navigate('/staff/products')}>
            Browse Products
          </Button>
        }
      />

      <div className="stat-grid stat-grid--4">
        <StatCard label="Products" value={products.length} icon="products" hint="Catalog items" loading={lp} />
        <StatCard label="Customers" value={customers.length} icon="customers" hint="Records" loading={lc} />
        <StatCard label="Orders" value={orders.length} icon="sales" hint="All orders" loading={lo} />
        <StatCard label="Inventory Items" value={inventory.length} icon="inventory" hint="Stock records" loading={li} />
      </div>

      <ContentGrid>
        <GridItem span={7}>
          <Card title="Recent Orders" description="Latest transactions">
            {lo ? (
              <Loading variant="block" />
            ) : (
              <Table
                columns={orderColumns}
                data={recentOrders}
                emptyState={<EmptyState icon={<Icon name="sales" size={32} />} title="No orders yet" />}
              />
            )}
          </Card>
        </GridItem>
        <GridItem span={5}>
          <Card title="Low Stock Watch" description="Items at or below threshold">
            {li ? (
              <Loading variant="block" />
            ) : (
              <Table
                columns={stockColumns}
                data={lowStock}
                emptyState={<EmptyState icon={<Icon name="inventory" size={32} />} title="All stocked up" />}
              />
            )}
          </Card>
        </GridItem>
      </ContentGrid>
    </div>
  );
}
