import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Table from '../../components/common/Table.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import IconButton from '../../components/common/actions/IconButton.jsx';
import InventoryAdjustmentModal from '../../components/business/InventoryAdjustmentModal.jsx';
import { statusVariant } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getInventory, adjustStock } from '../../services/inventoryApi.js';
import { useTranslation } from 'react-i18next';

export default function InventoryAdjust() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustError, setAdjustError] = useState(null);

  const { data: inventory = [], loading, refetch } = useAsync(() => getInventory(), []);

  const columns = [
    { key: 'product', header: 'Product' },
    { key: 'sku', header: 'SKU' },
    { key: 'category', header: 'Category' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <Badge variant={statusVariant(v)}>{v}</Badge>,
    },
    {
      key: 'action',
      header: 'Action',
      headerClassName: 'actions-col',
      className: 'actions-col',
      render: (_, row) => (
        <IconButton icon="pencil" label="Adjust stock" onClick={() => setAdjustTarget(row.product)} />
      ),
    },
  ];

  const handleAdjust = async (payload) => {
    setAdjustError(null);
    try {
      await adjustStock(payload);
      setAdjustTarget(null);
      refetch();
    } catch (err) {
      setAdjustError(err.message || 'Adjustment failed.');
    }
  };

  return (
    <div>
      <PageHeader
        title={t('inventory.adjustStock')}
        
        actions={<Button variant="outline" onClick={() => navigate('/inventory')}>{t('inventory.back')}</Button>}
      />

      {adjustError && (
        <Alert variant="danger" className="login-alert">
          {adjustError}
        </Alert>
      )}

      <Card>
        <Table columns={columns} data={inventory} loading={loading} />
      </Card>

      <InventoryAdjustmentModal
        open={!!adjustTarget}
        product={adjustTarget}
        onClose={() => setAdjustTarget(null)}
        onConfirm={handleAdjust}
      />
    </div>
  );
}
