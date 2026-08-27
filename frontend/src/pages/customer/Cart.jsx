import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext.jsx';
import { formatCurrency } from '../../utils/format.js';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';

export default function Cart() {
  const { items, setQty, removeItem, subtotal, clear } = useCart();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="store-page">
        <header className="store-page-head">
          <h1>Your Cart</h1>
        </header>
        <EmptyState
          icon={<Icon name="cart" size={36} />}
          title="Your cart is empty"
          description="Add products from the catalog to get started."
          action={<Button variant="primary" onClick={() => navigate('/store/products')}>Browse Products</Button>}
        />
      </div>
    );
  }

  return (
    <div className="store-page">
      <header className="store-page-head">
        <h1>Your Cart</h1>
        <p>{items.reduce((s, i) => s + i.qty, 0)} item(s)</p>
      </header>

      <div className="store-cart">
        <ul className="store-cart-list">
          {items.map((item) => (
            <li key={item.sku} className="store-cart-row">
              <span className="store-cart-thumb">
                {item.image_url || item.image ? (
                  <img src={item.image_url || item.image} alt={item.name} />
                ) : (
                  <Icon name="products" size={22} />
                )}
              </span>
              <div className="store-cart-meta">
                <div className="store-cart-name">{item.name}</div>
                <div className="store-cart-price">{formatCurrency(item.price)}</div>
              </div>
              <div className="store-cart-qty">
                <button type="button" aria-label={`Decrease ${item.name}`} onClick={() => setQty(item.sku, item.qty - 1)}>
                  −
                </button>
                <input
                  type="number"
                  min={1}
                  value={item.qty}
                  onChange={(e) => setQty(item.sku, Number(e.target.value) || 1)}
                  aria-label={`Quantity for ${item.name}`}
                />
                <button type="button" aria-label={`Increase ${item.name}`} onClick={() => setQty(item.sku, item.qty + 1)}>
                  +
                </button>
              </div>
              <div className="store-cart-line">{formatCurrency(item.qty * item.price)}</div>
              <button
                type="button"
                className="store-cart-remove"
                aria-label={`Remove ${item.name}`}
                onClick={() => removeItem(item.sku)}
              >
                <Icon name="close" size={18} />
              </button>
            </li>
          ))}
        </ul>

        <aside className="store-cart-summary">
          <h2>Summary</h2>
          <div className="store-cart-total">
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <Button variant="primary" onClick={() => navigate('/store/checkout')}>
            Proceed to Checkout
          </Button>
          <Button variant="ghost" onClick={clear}>
            Clear cart
          </Button>
        </aside>
      </div>
    </div>
  );
}
