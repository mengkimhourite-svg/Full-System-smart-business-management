import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const { data: products = [], loading: lp } = useAsync(() => getProducts(), []);
  const { data: customers = [], loading: lc } = useAsync(() => getCustomers(), []);
  const { data: orders = [], loading: lo } = useAsync(() => getOrders(), []);
  const { data: inventory = [], loading: li } = useAsync(() => getInventory(), []);

  const recentOrders = orders.slice(0, 5);
  const lowStock = inventory.filter((i) => i.stock !== undefined && i.stock <= (i.min ?? 20)).slice(0, 5);

  const orderColumns = [
    { key: 'id', header: t('columns.order') },
    { key: 'customer', header: t('columns.customer') },
    { key: 'date', header: t('columns.date'), render: (v) => formatDate(v) },
    { key: 'total', header: t('columns.amount'), render: (v) => formatCurrency(v) },
    {
      key: 'action',
      header: '',
      render: (_, row) => (
        <IconButton icon="eye" label={t('recentOrders.viewDetails')} onClick={() => navigate(`/staff/orders/${row.id}`)} />
      ),
    },
  ];

  const stockColumns = [
    { key: 'name', header: t('columns.product') },
    { key: 'sku', header: t('columns.sku') },
    { key: 'stock', header: t('columns.stock') },
  ];

  return (
    <div className="page-stack">
      <PageHeader
        title={t('title')}
        
        actions={
          <Button variant="outline" onClick={() => navigate('/staff/products')}>
            {t('browseProducts')}
          </Button>
        }
      />

      <div className="stat-grid stat-grid--4">
        <StatCard label={t('products')} value={products.length} icon="products" hint={t('catalogItems')} loading={lp} />
        <StatCard label={t('customers')} value={customers.length} icon="customers" hint={t('records')} loading={lc} />
        <StatCard label={t('orders')} value={orders.length} icon="sales" hint={t('allOrders')} loading={lo} />
        <StatCard label={t('inventoryItems')} value={inventory.length} icon="inventory" hint={t('stockRecords')} loading={li} />
      </div>

      <ContentGrid>
        <GridItem span={7}>
          <Card title={t('recentOrders.title')} description={t('recentOrders.description')}>
            {lo ? (
              <Loading variant="block" />
            ) : (
              <Table
                columns={orderColumns}
                data={recentOrders}
                emptyState={<EmptyState icon={<Icon name="sales" size={32} />} title={t('recentOrders.emptyTitle')} />}
              />
            )}
          </Card>
        </GridItem>
        <GridItem span={5}>
          <Card title={t('lowStock.title')} description={t('lowStock.description')}>
            {li ? (
              <Loading variant="block" />
            ) : (
              <Table
                columns={stockColumns}
                data={lowStock}
                emptyState={<EmptyState icon={<Icon name="inventory" size={32} />} title={t('lowStock.emptyTitle')} />}
              />
            )}
          </Card>
        </GridItem>
      </ContentGrid>
    </div>
  );
}
