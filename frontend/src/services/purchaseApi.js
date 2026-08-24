// Purchases (purchase orders) service.
//   GET    /v1/purchases                 -> list (supports ?search=&status=)
//   POST   /v1/purchases                 -> create
//   GET    /v1/purchases/{id}            -> single
//   PUT    /v1/purchases/{id}            -> update
//   DELETE /v1/purchases/{id}            -> delete
//   POST   /v1/purchases/{id}/receive    -> mark received
//   POST   /v1/purchases/{id}/cancel     -> mark cancelled
import { config } from '../config.js';
import { apiRequest } from './http.js';

// --- In-file mock backend (self-contained; does NOT touch mockBackend.js) ----
const seedPurchases = [
  {
    id: 1,
    reference: 'PO-1001',
    supplier: { id: 1, name: 'Acme Supply Co.' },
    date: '2026-08-12',
    items: [
      { product_name: 'Premium Rice 25kg', sku: 'RICE-25', quantity: 40, unit_cost: 38.0 },
      { product_name: 'Cooking Oil 5L', sku: 'OIL-5L', quantity: 20, unit_cost: 15.5 },
    ],
    total: 40 * 38.0 + 20 * 15.5,
    status: 'received',
  },
  {
    id: 2,
    reference: 'PO-1002',
    supplier: { id: 2, name: 'Global Trade Ltd.' },
    date: '2026-08-18',
    items: [
      { product_name: 'Tea 100ct', sku: 'TEA-100', quantity: 100, unit_cost: 8.2 },
      { product_name: 'Sugar 1kg', sku: 'SUG-1', quantity: 150, unit_cost: 1.9 },
    ],
    total: 100 * 8.2 + 150 * 1.9,
    status: 'pending',
  },
  {
    id: 3,
    reference: 'PO-1003',
    supplier: { id: 4, name: 'NorthStar Packaging' },
    date: '2026-08-20',
    items: [{ product_name: 'Kraft Box 12x12', sku: 'BOX-12', quantity: 300, unit_cost: 0.65 }],
    total: 300 * 0.65,
    status: 'pending',
  },
];

let purchases = structuredClone(seedPurchases);

const delay = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));

function computeTotal(items = []) {
  return items.reduce((sum, it) => sum + Number(it.quantity) * Number(it.unit_cost), 0);
}

async function mockGetPurchases(params) {
  const { search, status } = params || {};
  let result = purchases;
  if (search) {
    const q = String(search).toLowerCase();
    result = result.filter((p) =>
      [p.reference, p.supplier?.name, p.supplier?.id]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }
  if (status) result = result.filter((p) => p.status === status);
  return delay(result);
}

async function mockCreatePurchase(payload) {
  const items = Array.isArray(payload.items) ? payload.items : [];
  const newPurchase = {
    id: purchases.reduce((max, p) => Math.max(max, p.id), 1000) + 1,
    reference: payload.reference || `PO-${1001 + purchases.length}`,
    supplier: { id: Number(payload.supplier_id), name: payload.supplier_name },
    date: payload.date || new Date().toISOString().slice(0, 10),
    items: items.map((it) => ({
      product_name: it.product_name,
      sku: it.sku || '',
      quantity: Number(it.quantity) || 0,
      unit_cost: Number(it.unit_cost) || 0,
    })),
    total: computeTotal(items),
    status: 'pending',
  };
  purchases = [newPurchase, ...purchases];
  return delay(newPurchase);
}

async function mockGetPurchase(id) {
  return delay(purchases.find((p) => p.id === Number(id)) || null);
}

async function mockUpdatePurchase(id, payload) {
  purchases = purchases.map((p) => {
    if (p.id !== Number(id)) return p;
    const items = Array.isArray(payload.items) ? payload.items : p.items;
    return {
      ...p,
      ...payload,
      id: p.id,
      items,
      total: payload.items ? computeTotal(items) : p.total,
    };
  });
  return delay(purchases.find((p) => p.id === Number(id)));
}

async function mockDeletePurchase(id) {
  purchases = purchases.filter((p) => p.id !== Number(id));
  return delay(true);
}

async function mockReceivePurchase(id) {
  purchases = purchases.map((p) =>
    p.id === Number(id) && p.status !== 'cancelled' ? { ...p, status: 'received' } : p
  );
  return delay(purchases.find((p) => p.id === Number(id)));
}

async function mockCancelPurchase(id) {
  purchases = purchases.map((p) =>
    p.id === Number(id) && p.status !== 'received' ? { ...p, status: 'cancelled' } : p
  );
  return delay(purchases.find((p) => p.id === Number(id)));
}

// --- Public API (mock or real) ------------------------------------------------
export const getPurchases = (params) =>
  config.useMock ? mockGetPurchases(params) : apiRequest('/v1/purchases', { params });

export const createPurchase = (payload) =>
  config.useMock
    ? mockCreatePurchase(payload)
    : apiRequest('/v1/purchases', { method: 'POST', body: payload });

export const getPurchase = (id) =>
  config.useMock ? mockGetPurchase(id) : apiRequest(`/v1/purchases/${id}`);

export const updatePurchase = (id, payload) =>
  config.useMock
    ? mockUpdatePurchase(id, payload)
    : apiRequest(`/v1/purchases/${id}`, { method: 'PUT', body: payload });

export const deletePurchase = (id) =>
  config.useMock
    ? mockDeletePurchase(id)
    : apiRequest(`/v1/purchases/${id}`, { method: 'DELETE' });

export const receivePurchase = (id) =>
  config.useMock
    ? mockReceivePurchase(id)
    : apiRequest(`/v1/purchases/${id}/receive`, { method: 'POST' });

export const cancelPurchase = (id) =>
  config.useMock
    ? mockCancelPurchase(id)
    : apiRequest(`/v1/purchases/${id}/cancel`, { method: 'POST' });
