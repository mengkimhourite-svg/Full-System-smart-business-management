import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync.js';
import { getProduct } from '../../services/productApi.js';
import { formatCurrency } from '../../utils/format.js';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useCart } from '../../context/CartContext.jsx';

export default function ProductDetail() {
  const { sku } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const { data: product, loading, error } = useAsync(() => getProduct(sku), [sku]);

  if (loading) return <Loading variant="page" />;

  if (error || !product) {
    return (
      <EmptyState
        icon={<Icon name="products" size={36} />}
        title="Product not found"
        description="This product may be unavailable or the link is invalid."
        action={<Button onClick={() => navigate('/store/products')}>Back to Products</Button>}
      />
    );
  }

  const handleAdd = () => {
    addItem(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="store-page">
      <button type="button" className="store-back" onClick={() => navigate('/store/products')}>
        <Icon name="arrow-left" size={18} /> Back to Products
      </button>

      <div className="store-detail">
        <div className="store-detail-media">
          {(product.image_url || product.image) ? (
            <img src={product.image_url || product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '0.75rem' }} />
          ) : (
            <span className="store-detail-thumb">
              <Icon name="products" size={64} />
            </span>
          )}
        </div>

        <div className="store-detail-info">
          <div className="store-card-cat">{product.category}</div>
          <h1 className="store-detail-name">{product.name}</h1>
          <div className="store-detail-price">{formatCurrency(product.price)}</div>
          {product.description && <p className="store-detail-desc">{product.description}</p>}

          <dl className="store-detail-meta">
            <div>
              <dt>SKU</dt>
              <dd>{product.sku}</dd>
            </div>
            <div>
              <dt>Availability</dt>
              <dd>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</dd>
            </div>
          </dl>

          <div className="store-detail-actions">
            <label className="store-qty">
              <span>Qty</span>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                aria-label="Quantity"
              />
            </label>
            <Button variant="primary" onClick={handleAdd} disabled={product.stock <= 0}>
              Add to cart
            </Button>
          </div>

          {added && (
            <Alert variant="success" role="status">
              Added to cart.
            </Alert>
          )}
        </div>
      </div>
    </div>
  );
}
