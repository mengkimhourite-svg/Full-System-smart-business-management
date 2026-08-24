import React, { useState } from 'react';
import Input from '../common/Input.jsx';
import Select from '../common/Select.jsx';
import Button from '../common/Button.jsx';
import Alert from '../common/Alert.jsx';
import Icon from '../common/Icon.jsx';
import { validateRequired, validateNumber } from '../../utils/validation.js';
import { formatCurrency } from '../../utils/format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getCustomers } from '../../services/customerApi.js';
import { getProducts } from '../../services/productApi.js';
import { ORDER_STATUSES, CUSTOMER_STATUSES } from '../../services/reference.js';

const PAYMENT_STATUSES = ['Paid', 'Pending', 'Partial', 'Refunded'];

const emptyItem = () => ({ product: '', qty: 1, unitPrice: 0 });

export default function OrderForm({ initialValues, onSubmit, onCancel, submitting = false }) {
  const { data: customerList = [] } = useAsync(() => getCustomers(), []);
  const { data: productList = [] } = useAsync(() => getProducts(), []);
  const PRODUCT_NAMES = productList.map((p) => p.name);
  const CUSTOMER_NAMES = customerList.map((c) => c.name);

  const [customer, setCustomer] = useState(initialValues?.customer || '');
  const [items, setItems] = useState(initialValues?.items?.length ? initialValues.items : [emptyItem()]);
  const [discount, setDiscount] = useState(initialValues?.discount || 0);
  const [taxRate, setTaxRate] = useState(initialValues?.taxRate || 10);
  const [payment, setPayment] = useState(initialValues?.payment || 'Paid');
  const [status, setStatus] = useState(initialValues?.status || 'Pending');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);

  const setItem = (idx, key, val) => {
    setItems((list) => list.map((it, i) => (i === idx ? { ...it, [key]: val } : it)));
    setMessage(null);
  };
  const addItem = () => setItems((list) => [...list, emptyItem()]);
  const removeItem = (idx) => setItems((list) => list.filter((_, i) => i !== idx));

  const subtotal = items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.unitPrice || 0), 0);
  const disc = Number(discount || 0);
  const tax = (subtotal - disc) * (Number(taxRate || 0) / 100);
  const grand = subtotal - disc + tax;

  const validate = () => {
    const e = {};
    e.customer = validateRequired(customer, 'Customer');
    if (items.length === 0) e.items = 'Add at least one product.';
    items.forEach((it, i) => {
      if (!it.product) e[`item${i}`] = 'Product is required.';
      const qtyErr = validateNumber(it.qty, { min: 1, label: 'Quantity' });
      if (qtyErr) e[`qty${i}`] = qtyErr;
    });
    return e;
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setMessage({ type: 'danger', text: 'Please correct the highlighted fields.' });
      return;
    }
    setMessage({ type: 'success', text: 'Order form validated successfully.' });
    onSubmit?.({ customer, items, discount: disc, taxRate: Number(taxRate), payment, status, totals: { subtotal, disc, tax, grand } });
  };

  return (
    <form className="business-form" onSubmit={handleSubmit} noValidate>
      {message && (
        <Alert variant={message.type} className="form-alert">
          {message.text}
        </Alert>
      )}

      <div className="form-grid">
        <Select
          label="Customer"
          required
          options={CUSTOMER_NAMES}
          value={customer}
          onChange={(e) => {
            setCustomer(e.target.value);
            setMessage(null);
          }}
          error={errors.customer}
        />
        <Select label="Payment Status" options={PAYMENT_STATUSES} value={payment} onChange={(e) => setPayment(e.target.value)} />
        <Select
          label="Order Status"
          options={ORDER_STATUSES}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        />
        <Input
          label="Tax Rate (%)"
          type="number"
          value={taxRate}
          onChange={(e) => setTaxRate(e.target.value)}
          placeholder="10"
        />
      </div>

      <div className="order-items">
        <div className="order-items-head">
          <span>Order Items</span>
          <Button type="button" size="sm" variant="outline" onClick={addItem} leftIcon={<Icon name="products" size={16} />}>
            Add Item
          </Button>
        </div>

        {items.map((it, idx) => (
          <div className="order-item-row" key={idx}>
            <Select
              placeholder="Select product"
              options={PRODUCT_NAMES}
              value={it.product}
              onChange={(e) => setItem(idx, 'product', e.target.value)}
              error={errors[`item${idx}`]}
            />
            <Input
              type="number"
              placeholder="Qty"
              value={it.qty}
              onChange={(e) => setItem(idx, 'qty', e.target.value)}
              error={errors[`qty${idx}`]}
            />
            <Input
              type="number"
              placeholder="Unit price"
              value={it.unitPrice}
              onChange={(e) => setItem(idx, 'unitPrice', e.target.value)}
            />
            <button
              type="button"
              className="order-item-remove"
              aria-label="Remove item"
              onClick={() => removeItem(idx)}
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        ))}

        <div className="order-totals">
          <div className="summary-row">
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Discount</span>
            <span>
              <Input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} className="totals-input" />
            </span>
          </div>
          <div className="summary-row">
            <span>Tax</span>
            <span>{formatCurrency(tax)}</span>
          </div>
          <div className="summary-row summary-row--total">
            <span>Grand Total</span>
            <span>{formatCurrency(grand)}</span>
          </div>
        </div>
      </div>

      <div className="form-actions">
        <Button type="submit" loading={submitting}>
          Save
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
