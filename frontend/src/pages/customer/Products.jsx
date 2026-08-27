import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync.js';
import { getProducts } from '../../services/productApi.js';
import { CATEGORIES } from '../../services/reference.js';
import { formatCurrency } from '../../utils/format.js';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import Button from '../../components/common/Button.jsx';
import Loading from '../../components/common/Loading.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Pagination from '../../components/business/Pagination.jsx';
import Icon from '../../components/common/Icon.jsx';

const PAGE_SIZE = 9;

function ProductThumb({ product }) {
  const src = product.image_url || product.image;
  return (
    <span className="store-thumb">
      {src ? <img src={src} alt={product.name} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '0.5rem' }} /> : <Icon name="products" size={34} />}
    </span>
  );
}

export default function Products() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const category = params.get('category') || '';
  const [page, setPage] = useState(1);

  const { data: products = [], loading } = useAsync(() => getProducts(), []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()));
      const matchesCategory = !category || p.category === category;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
    setPage(1);
  };

  return (
    <div className="store-page">
      <header className="store-page-head">
        <h1>Products</h1>
        <p>Browse our full catalog.</p>
      </header>

      <div className="store-toolbar">
        <Input
          placeholder="Search products or SKU…"
          value={search}
          onChange={(e) => updateParam('search', e.target.value)}
          aria-label="Search products"
        />
        <Select
          placeholder="All categories"
          options={CATEGORIES}
          value={category}
          onChange={(e) => updateParam('category', e.target.value)}
          aria-label="Filter by category"
        />
      </div>

      {loading ? (
        <Loading variant="block" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Icon name="products" size={36} />}
          title="No products found"
          description="Try a different search or category."
          action={<Button onClick={() => { updateParam('search', ''); updateParam('category', ''); }}>Clear filters</Button>}
        />
      ) : (
        <>
          <div className="store-grid">
            {pageRows.map((p) => (
              <article key={p.sku} className="store-card" onClick={() => navigate(`/store/products/${p.sku}`)}>
                <ProductThumb product={p} />
                <div className="store-card-body">
                  <div className="store-card-cat">{p.category}</div>
                  <div className="store-card-name">{p.name}</div>
                  <div className="store-card-price">{formatCurrency(p.price)}</div>
                  {p.stock !== undefined && (
                    <div className={`store-card-stock ${p.stock > 0 ? 'in' : 'out'}`}>
                      {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
          <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
