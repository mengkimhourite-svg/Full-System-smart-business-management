import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync.js';
import { getProducts } from '../../services/productApi.js';
import { CATEGORIES } from '../../services/reference.js';
import { formatCurrency } from '../../utils/format.js';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Icon from '../../components/common/Icon.jsx';

function ProductThumb({ product }) {
  const src = product.image_url || product.image;
  return (
    <span className="store-thumb">
      {src ? (
        <img src={src} alt={product.name} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '0.5rem' }} />
      ) : (
        <Icon name="products" size={34} />
      )}
    </span>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { data: products = [], loading } = useAsync(() => getProducts(), []);

  const featured = products.slice(0, 8);

  return (
    <div className="store-home">
      <section className="store-hero">
        <div className="store-hero-text">
          <h1 className="store-hero-title">Quality products, delivered with care</h1>
          <p className="store-hero-sub">
            Browse our catalog, add to cart, and check out in minutes. Your everyday business essentials, simplified.
          </p>
          <div className="store-hero-actions">
            <Button variant="primary" onClick={() => navigate('/store/products')}>
              Shop Products
            </Button>
            <Button variant="outline" onClick={() => navigate('/store/products?search=')}>
              View Catalog
            </Button>
          </div>
        </div>
      </section>

      <section className="store-section">
        <div className="store-section-head">
          <h2>Shop by category</h2>
        </div>
        <div className="store-category-grid">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              className="store-category-card"
              onClick={() => navigate(`/store/products?category=${encodeURIComponent(c.value)}`)}
            >
              <Icon name="products" size={22} />
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="store-section">
        <div className="store-section-head">
          <h2>Featured products</h2>
          <Button variant="ghost" onClick={() => navigate('/store/products')}>
            See all
          </Button>
        </div>
        {loading ? (
          <Loading variant="block" />
        ) : featured.length === 0 ? (
          <EmptyState icon={<Icon name="products" size={36} />} title="No products yet" description="Check back soon." />
        ) : (
          <div className="store-grid">
            {featured.map((p) => (
              <article key={p.sku} className="store-card" onClick={() => navigate(`/store/products/${p.sku}`)}>
                <ProductThumb product={p} />
                <div className="store-card-body">
                  <div className="store-card-cat">{p.category}</div>
                  <div className="store-card-name">{p.name}</div>
                  <div className="store-card-price">{formatCurrency(p.price)}</div>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/store/products/${p.sku}`);
                    }}
                  >
                    View
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
