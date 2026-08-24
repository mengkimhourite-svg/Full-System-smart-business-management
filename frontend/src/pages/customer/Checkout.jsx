import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { createOrder } from '../../services/orderApi.js';
import { formatCurrency } from '../../utils/format.js';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';

export default function Checkout() {
  const { items, subtotal, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    address: '',
    note: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (items.length === 0) {
    return (
      <div className="store-page">
        <EmptyState
          icon={<Icon name="cart" size={36} />}
          title="Nothing to check out"
          description="Your cart is empty."
          action={<Button variant="primary" onClick={() => navigate('/store/products')}>Browse Products</Button>}
        />
      </div>
    );
  }

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.address.trim()) {
      setError('Please provide your name, email, and delivery address.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        customer: form.name.trim(),
        customer_email: form.email.trim(),
        address: form.address.trim(),
        note: form.note.trim(),
        items: items.map((i) => ({ product: i.name, sku: i.sku, qty: i.qty, unitPrice: Number(i.price) })),
        discount: 0,
        taxRate: 0,
        payment: 'Paid',
        status: 'Pending',
        totals: { subtotal, discount: 0, tax: 0, grand: subtotal },
      };
      await createOrder(payload);
      clear();
      navigate('/store/orders', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not place your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="store-page">
      <header className="store-page-head">
        <h1>Checkout</h1>
        <p>Review your order and complete your purchase.</p>
      </header>

      <div className="store-checkout">
        <form className="store-checkout-form" onSubmit={handleSubmit} noValidate>
          <h2>Contact & Delivery</h2>
          {error && (
            <Alert variant="danger" role="alert">
              {error}
            </Alert>
          )}
          <Input label="Full name" value={form.name} onChange={update('name')} required autoComplete="name" />
          <Input label="Email" type="email" value={form.email} onChange={update('email')} required autoComplete="email" />
          <Input label="Delivery address" value={form.address} onChange={update('address')} required />
          <Input label="Order note (optional)" value={form.note} onChange={update('note')} />

          <Button type="submit" variant="primary" loading={submitting} disabled={submitting}>
            Place Order
          </Button>
        </form>

        <aside className="store-checkout-summary">
          <h2>Order Summary</h2>
          <ul className="store-checkout-items">
            {items.map((i) => (
              <li key={i.sku}>
                <span>
                  {i.name} × {i.qty}
                </span>
                <span>{formatCurrency(i.qty * i.price)}</span>
              </li>
            ))}
          </ul>
          <div className="store-checkout-total">
            <span>Total</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
