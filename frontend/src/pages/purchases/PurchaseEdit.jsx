import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Icon from '../../components/common/Icon.jsx';
import Loading from '../../components/common/Loading.jsx';
import { formatCurrency } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useMutation } from '../../hooks/useAsync.js';
import { getSuppliers } from '../../services/supplierApi.js';
import { getProducts } from '../../services/productApi.js';
import { getPurchase, updatePurchase } from '../../services/purchaseApi.js';

export default function PurchaseEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: purchase, loading: purchaseLoading } = useAsync(() => getPurchase(id), [id]);
  const { data: suppliersResp, loading: suppliersLoading } = useAsync(() => getSuppliers(), []);
  const { data: productsResp, loading: productsLoading } = useAsync(() => getProducts(), []);

  const suppliers = useMemo(() => {
    if (Array.isArray(suppliersResp)) return suppliersResp;
    return suppliersResp?.data || [];
  }, [suppliersResp]);

  const products = useMemo(() => {
    if (Array.isArray(productsResp)) return productsResp;
    return productsResp?.data || [];
  }, [productsResp]);

  const [supplierId, setSupplierId] = useState('');
  const [notes, setNotes] = useState('');
  const [tax, setTax] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [items, setItems] = useState([]);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const { mutate: update, loading } = useMutation((payload) => updatePurchase(id, payload));

  useEffect(() => {
    if (purchase) {
      setSupplierId(purchase.supplier?.id ? String(purchase.supplier.id) : '');
      setNotes(purchase.notes || '');
      setTax(purchase.tax || 0);
      setDiscount(purchase.discount || 0);
      setItems(
        (purchase.items || []).map((it) => ({
          product_id: it.product_id || it.product?.id || '',
          quantity: it.quantity || 1,
          unit_price: it.unit_price || 0,
        }))
      );
    }
  }, [purchase]);

  const addItem = () => setItems((prev) => [...prev, { product_id: '', quantity: 1, unit_price: 0 }]);
  const removeItem = (idx) => setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));

  const updateItem = (idx, field, value) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const next = { ...it, [field]: value };
        if (field === 'product_id') {
          const product = products.find((p) => p.id === Number(value));
          if (product) {
            next.unit_price = Number(product.cost_price) || Number(product.unit_price) || 0;
          }
        }
        return next;
      })
    );
    setErrors((prev) => ({ ...prev, items: undefined }));
  };

  const subtotal = items.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0), 0);
  const total = subtotal + (Number(tax) || 0) - (Number(discount) || 0);

  const validate = () => {
    const next = {};
    if (!supplierId) next.supplierId = 'Please select a supplier.';
    const hasInvalid = items.some((it) => !it.product_id || (Number(it.quantity) || 0) <= 0);
    if (hasInvalid) next.items = 'Each line must have a product selected and quantity greater than zero.';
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
    try {
      await update({
        supplier_id: Number(supplierId),
        tax: Number(tax) || 0,
        discount: Number(discount) || 0,
        notes: notes || null,
        items: items.map((it) => ({
          product_id: Number(it.product_id),
          quantity: Number(it.quantity) || 0,
          unit_price: Number(it.unit_price) || 0,
        })),
      });
      navigate(`/purchases/${id}`);
    } catch (err) {
      setError(err.message || 'Could not update purchase.');
    }
  };

  const isLoading = purchaseLoading || suppliersLoading || productsLoading;

  if (isLoading) return <Loading variant="block" />;

  if (!purchase) {
    return (
      <div className="purchases-empty-state">
        <Icon name="sales" size={48} />
        <h3>Purchase not found</h3>
        <Button onClick={() => navigate('/purchases')}>Back to Purchases</Button>
      </div>
    );
  }

  return (
    <div className="purchase-form-page">
      <PageHeader
        title="Edit Purchase Order"
        subtitle={purchase.purchase_number}
        actions={
          <Button variant="outline" leftIcon={<Icon name="arrow-right" size={18} />} onClick={() => navigate(`/purchases/${id}`)}>
            Back to Purchase
          </Button>
        }
      />

      {error && (
        <div className="purchase-form-error">
          <Icon name="close" size={16} />
          <span>{error}</span>
          <button onClick={() => setError(null)}><Icon name="close" size={14} /></button>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="purchase-form-grid">
          <div className="purchase-form-main">
            <motion.div className="purchase-form-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div className="purchase-form-card-header">
                <h3 className="purchase-form-card-title">
                  <Icon name="inventory" size={18} /> Purchase Items
                </h3>
                <Button type="button" size="sm" variant="outline" onClick={addItem} leftIcon={<Icon name="products" size={16} />}>
                  Add Item
                </Button>
              </div>

              {errors.items && (
                <div className="purchase-form-field-error">{errors.items}</div>
              )}

              <div className="purchase-form-items">
                {items.map((item, idx) => {
                  const lineTotal = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
                  return (
                    <motion.div
                      key={idx}
                      className="purchase-form-item"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.05 }}
                    >
                      <div className="purchase-form-item-index">{idx + 1}</div>
                      <div className="purchase-form-item-fields">
                        <div className="purchase-form-field purchase-form-field--product">
                          <label className="purchase-form-label">Product *</label>
                          <select
                            value={item.product_id}
                            onChange={(e) => updateItem(idx, 'product_id', e.target.value)}
                            className="purchase-form-select"
                          >
                            <option value="">Select product...</option>
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.sku}) - {formatCurrency(p.cost_price || p.unit_price)}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="purchase-form-field purchase-form-field--qty">
                          <label className="purchase-form-label">Quantity *</label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                            className="purchase-form-input"
                          />
                        </div>
                        <div className="purchase-form-field purchase-form-field--price">
                          <label className="purchase-form-label">Unit Price *</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unit_price}
                            onChange={(e) => updateItem(idx, 'unit_price', e.target.value)}
                            className="purchase-form-input"
                          />
                        </div>
                        <div className="purchase-form-field purchase-form-field--total">
                          <label className="purchase-form-label">Line Total</label>
                          <div className="purchase-form-line-total">{formatCurrency(lineTotal)}</div>
                        </div>
                        <button
                          type="button"
                          className="purchase-form-remove-btn"
                          disabled={items.length <= 1}
                          onClick={() => removeItem(idx)}
                          title="Remove item"
                        >
                          <Icon name="close" size={16} />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </div>

          <div className="purchase-form-sidebar">
            <motion.div className="purchase-form-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <div className="purchase-form-card-header">
                <h3 className="purchase-form-card-title">
                  <Icon name="reports" size={18} /> Order Summary
                </h3>
              </div>

              <div className="purchase-form-field">
                <label className="purchase-form-label">Supplier *</label>
                <select
                  value={supplierId}
                  onChange={(e) => { setSupplierId(e.target.value); setErrors((prev) => ({ ...prev, supplierId: undefined })); }}
                  className="purchase-form-select"
                >
                  <option value="">{suppliersLoading ? 'Loading suppliers...' : 'Select supplier...'}</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                {errors.supplierId && <span className="purchase-form-field-error">{errors.supplierId}</span>}
              </div>

              <div className="purchase-form-field">
                <label className="purchase-form-label">Tax</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={tax}
                  onChange={(e) => setTax(e.target.value)}
                  className="purchase-form-input"
                  placeholder="0.00"
                />
              </div>

              <div className="purchase-form-field">
                <label className="purchase-form-label">Discount</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="purchase-form-input"
                  placeholder="0.00"
                />
              </div>

              <div className="purchase-form-field">
                <label className="purchase-form-label">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="purchase-form-textarea"
                  rows={3}
                  placeholder="Order notes, delivery instructions..."
                />
              </div>

              <div className="purchase-form-totals">
                <div className="purchase-form-total-row">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="purchase-form-total-row">
                  <span>Tax</span>
                  <span>{formatCurrency(Number(tax) || 0)}</span>
                </div>
                {(Number(discount) || 0) > 0 && (
                  <div className="purchase-form-total-row purchase-form-total-row--discount">
                    <span>Discount</span>
                    <span>-{formatCurrency(Number(discount) || 0)}</span>
                  </div>
                )}
                <div className="purchase-form-total-row purchase-form-total-row--grand">
                  <span>Total</span>
                  <span>{formatCurrency(Math.max(0, total))}</span>
                </div>
              </div>
            </motion.div>

            <div className="purchase-form-actions">
              <Button type="submit" loading={loading} className="purchase-form-submit">
                Update Purchase Order
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate(`/purchases/${id}`)} className="purchase-form-cancel">
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
