import React, { useMemo, useState } from 'react';
import { useAsync } from '../../hooks/useAsync.js';
import { getProducts } from '../../services/productApi.js';
import { createOrder } from '../../services/orderApi.js';
import { formatCurrency } from '../../utils/format.js';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import { useTranslation } from 'react-i18next';

export default function POS() {
  const { t } = useTranslation();
  const { data: products = [], loading } = useAsync(() => getProducts(), []);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState([]);
  const [customer, setCustomer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const filtered = useMemo(
    () =>
      products.filter(
        (p) => !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()))
      ),
    [products, search]
  );

  const addToOrder = (p) =>
    setOrder((prev) => {
      const found = prev.find((x) => x.sku === p.sku);
      if (found) return prev.map((x) => (x.sku === p.sku ? { ...x, qty: x.qty + 1 } : x));
      return [...prev, { sku: p.sku, name: p.name, price: p.price, qty: 1 }];
    });

  const setQty = (sku, qty) =>
    setOrder((prev) => (qty <= 0 ? prev.filter((x) => x.sku !== sku) : prev.map((x) => (x.sku === sku ? { ...x, qty } : x))));

  const subtotal = order.reduce((s, x) => s + x.qty * Number(x.price || 0), 0);

  const handleCharge = async () => {
    if (order.length === 0) {
      setMessage({ type: 'danger', text: 'Add at least one product to the order.' });
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      const payload = {
        customer: customer.trim() || 'Walk-in',
        items: order.map((i) => ({ product: i.name, sku: i.sku, qty: i.qty, unitPrice: Number(i.price) })),
        discount: 0,
        taxRate: 0,
        payment: 'Paid',
        status: 'Completed',
        totals: { subtotal, discount: 0, tax: 0, grand: subtotal },
      };
      await createOrder(payload);
      setOrder([]);
      setCustomer('');
      setMessage({ type: 'success', text: 'Order completed successfully.' });
    } catch (err) {
      setMessage({ type: 'danger', text: err.message || 'Could not complete the order.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-stack">
      <PageHeader title={t('staff.pos.title')}  />

      {message && (
        <Alert variant={message.type} role={message.type === 'danger' ? 'alert' : 'status'} className="form-alert">
          {message.text}
        </Alert>
      )}

      <div className="pos-grid">
        <div className="pos-products">
          <Input
            placeholder={t('staff.pos.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search products"
          />
          {loading ? (
            <Loading variant="block" />
          ) : filtered.length === 0 ? (
            <EmptyState icon={<Icon name="products" size={32} />} title={t('staff.pos.noProducts')} description={t('staff.pos.tryDifferentSearch')} />
          ) : (
            <div className="pos-product-grid">
              {filtered.map((p) => (
                <button key={p.sku} type="button" className="pos-product" onClick={() => addToOrder(p)}>
                  <span className="pos-product-name">{p.name}</span>
                  <span className="pos-product-price">{formatCurrency(p.price)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="pos-order">
          <h2>{t('staff.pos.currentOrder')}</h2>
          <Input label={t('staff.pos.customerOptional')} value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder={t('staff.pos.walkIn')} />
          {order.length === 0 ? (
            <p className="muted">{t('staff.pos.noItems')}</p>
          ) : (
            <ul className="pos-order-list">
              {order.map((i) => (
                <li key={i.sku}>
                  <div className="pos-order-meta">
                    <span>{i.name}</span>
                    <span>{formatCurrency(i.price)}</span>
                  </div>
                  <div className="pos-order-qty">
                    <button type="button" aria-label={`Decrease ${i.name}`} onClick={() => setQty(i.sku, i.qty - 1)}>
                      −
                    </button>
                    <input
                      type="number"
                      min={1}
                      value={i.qty}
                      onChange={(e) => setQty(i.sku, Number(e.target.value) || 1)}
                      aria-label={`Quantity for ${i.name}`}
                    />
                    <button type="button" aria-label={`Increase ${i.name}`} onClick={() => setQty(i.sku, i.qty + 1)}>
                      +
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="pos-order-total">
            <span>{t('staff.pos.total')}</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <Button variant="primary" onClick={handleCharge} loading={submitting} disabled={submitting}>
            {t('staff.pos.charge')}
          </Button>
        </aside>
      </div>
    </div>
  );
}
