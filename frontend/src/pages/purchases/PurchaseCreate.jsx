import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Icon from '../../components/common/Icon.jsx';
import Alert from '../../components/common/Alert.jsx';
import { formatCurrency } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useMutation } from '../../hooks/useAsync.js';
import { getSuppliers } from '../../services/supplierApi.js';
import { createPurchase } from '../../services/purchaseApi.js';

const emptyItem = { product_name: '', sku: '', quantity: 1, unit_cost: 0 };

export default function PurchaseCreate() {
  const navigate = useNavigate();
  const { data: suppliers = [], loading: suppliersLoading } = useAsync(() => getSuppliers(), []);

  const [supplierId, setSupplierId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState([{ ...emptyItem }]);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const { mutate: create, loading } = useMutation(createPurchase);

  const addItem = () => setItems((prev) => [...prev, { ...emptyItem }]);
  const removeItem = (idx) => setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));

  const updateItem = (idx, field, value) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const next = { ...it, [field]: value };
        if (field === 'quantity' || field === 'unit_cost') {
          next.quantity = field === 'quantity' ? Number(value) || 0 : next.quantity;
          next.unit_cost = field === 'unit_cost' ? Number(value) || 0 : next.unit_cost;
        }
        return next;
      })
    );
    setErrors((prev) => ({ ...prev, items: undefined }));
  };

  const total = items.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unit_cost) || 0), 0);

  const validate = () => {
    const next = {};
    if (!supplierId) next.supplierId = 'Select a supplier.';
    if (!date) next.date = 'Date is required.';
    const invalidLine = items.some((it) => !it.product_name.trim() || (Number(it.quantity) || 0) <= 0);
    if (invalidLine) next.items = 'Each line needs a product name and a quantity greater than zero.';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const next = validate();
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    const supplier = suppliers.find((s) => s.id === Number(supplierId));
    try {
      await create({
        supplier_id: Number(supplierId),
        supplier_name: supplier?.name || '',
        date,
        items: items.map((it) => ({
          product_name: it.product_name,
          sku: it.sku,
          quantity: Number(it.quantity) || 0,
          unit_cost: Number(it.unit_cost) || 0,
        })),
      });
      navigate('/purchases');
    } catch (err) {
      setError(err.message || 'Could not create purchase.');
    }
  };

  const supplierOptions = suppliers.map((s) => ({ value: String(s.id), label: s.name }));

  return (
    <div>
      <PageHeader
        title="Create Purchase"
        
        actions={<Button variant="outline" onClick={() => navigate('/purchases')}>Back</Button>}
      />
      {error && (
        <Alert variant="danger" className="login-alert">
          {error}
        </Alert>
      )}
      <Card>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <Select
              label="Supplier"
              required
              placeholder={suppliersLoading ? 'Loading…' : 'Select supplier'}
              options={supplierOptions}
              value={supplierId}
              onChange={(e) => {
                setSupplierId(e.target.value);
                setErrors((prev) => ({ ...prev, supplierId: undefined }));
              }}
              error={errors.supplierId}
            />
            <Input
              label="Date"
              type="date"
              required
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setErrors((prev) => ({ ...prev, date: undefined }));
              }}
              error={errors.date}
            />
          </div>

          <div className="field-full" style={{ marginTop: 'var(--space-4)' }}>
            <div className="order-items-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
              <span style={{ fontWeight: 'var(--font-weight-semibold)' }}>Line Items</span>
              <Button type="button" size="sm" variant="outline" onClick={addItem} leftIcon={<Icon name="products" size={16} />}>
                Add Item
              </Button>
            </div>

            {errors.items && (
              <Alert variant="danger" className="login-alert" style={{ marginBottom: 'var(--space-3)' }}>
                {errors.items}
              </Alert>
            )}

            <div className="order-items">
              {items.map((it, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: 'var(--space-3)', alignItems: 'end' }}>
                  <Input
                    label="Product Name"
                    value={it.product_name}
                    onChange={(e) => updateItem(idx, 'product_name', e.target.value)}
                  />
                  <Input
                    label="SKU"
                    value={it.sku}
                    onChange={(e) => updateItem(idx, 'sku', e.target.value)}
                  />
                  <Input
                    label="Quantity"
                    type="number"
                    min="0"
                    value={it.quantity}
                    onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                  />
                  <Input
                    label="Unit Cost"
                    type="number"
                    min="0"
                    step="0.01"
                    value={it.unit_cost}
                    onChange={(e) => updateItem(idx, 'unit_cost', e.target.value)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={items.length <= 1}
                    onClick={() => removeItem(idx)}
                    aria-label="Remove item"
                  >
                    <Icon name="close" size={16} />
                  </Button>
                </div>
              ))}
            </div>

            <div className="summary-list" style={{ marginTop: 'var(--space-4)', maxWidth: 320 }}>
              <div className="summary-row summary-row--total">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <Button type="submit" loading={loading}>
              Create Purchase
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/purchases')}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
