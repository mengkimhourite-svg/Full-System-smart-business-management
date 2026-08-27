// Purchases (purchase orders) service.
//   GET    /v1/purchases                 -> list (paginated)
//   POST   /v1/purchases                 -> create
//   GET    /v1/purchases/{id}            -> single
//   PUT    /v1/purchases/{id}            -> update
//   DELETE /v1/purchases/{id}            -> delete
//   POST   /v1/purchases/{id}/receive    -> mark received + update inventory
//   POST   /v1/purchases/{id}/cancel     -> mark cancelled
import { config } from '../config.js';
import { apiRequest } from './http.js';

// --- Mock backend -----------------------------------------------------------
const seedPurchases = [
  {
    id: 1,
    purchase_number: 'PUR-20260820-0001',
    supplier: { id: 1, name: 'Acme Supply Co.', phone: '+85512345678', email: 'orders@acme.com' },
    user: { id: 1, name: 'Admin' },
    status: 'received',
    subtotal: 1820.00,
    tax: 145.60,
    discount: 50.00,
    total: 1915.60,
    notes: 'Bulk order for Q3 restocking',
    received_at: '2026-08-22T10:30:00Z',
    created_at: '2026-08-20T08:00:00Z',
    items: [
      { id: 1, product_id: 1, product: { id: 1, name: 'Premium Rice 25kg', sku: 'RICE-25', unit_price: 42.00, cost_price: 38.00 }, quantity: 40, unit_price: 38.00, total: 1520.00 },
      { id: 2, product_id: 2, product: { id: 2, name: 'Cooking Oil 5L', sku: 'OIL-5L', unit_price: 18.00, cost_price: 15.50 }, quantity: 20, unit_price: 15.00, total: 300.00 },
    ],
  },
  {
    id: 2,
    purchase_number: 'PUR-20260822-0002',
    supplier: { id: 2, name: 'Global Trade Ltd.', phone: '+85588999999', email: 'sales@globaltrade.com' },
    user: { id: 1, name: 'Admin' },
    status: 'ordered',
    subtotal: 1070.00,
    tax: 85.60,
    discount: 0,
    total: 1155.60,
    notes: 'Monthly tea and sugar order',
    received_at: null,
    created_at: '2026-08-22T09:15:00Z',
    items: [
      { id: 3, product_id: 3, product: { id: 3, name: 'Tea 100ct', sku: 'TEA-100', unit_price: 10.00, cost_price: 8.20 }, quantity: 100, unit_price: 8.20, total: 820.00 },
      { id: 4, product_id: 4, product: { id: 4, name: 'Sugar 1kg', sku: 'SUG-1', unit_price: 2.50, cost_price: 1.90 }, quantity: 150, unit_price: 1.70, total: 255.00 },
    ],
  },
  {
    id: 3,
    purchase_number: 'PUR-20260824-0003',
    supplier: { id: 4, name: 'NorthStar Packaging', phone: '+85510987654', email: 'orders@northstar.com' },
    user: { id: 2, name: 'Manager' },
    status: 'pending',
    subtotal: 195.00,
    tax: 15.60,
    discount: 10.00,
    total: 200.60,
    notes: 'Packaging materials for holiday season',
    received_at: null,
    created_at: '2026-08-24T14:00:00Z',
    items: [
      { id: 5, product_id: 5, product: { id: 5, name: 'Kraft Box 12x12', sku: 'BOX-12', unit_price: 0.80, cost_price: 0.65 }, quantity: 300, unit_price: 0.65, total: 195.00 },
    ],
  },
  {
    id: 4,
    purchase_number: 'PUR-20260815-0004',
    supplier: { id: 1, name: 'Acme Supply Co.', phone: '+85512345678', email: 'orders@acme.com' },
    user: { id: 1, name: 'Admin' },
    status: 'cancelled',
    subtotal: 500.00,
    tax: 40.00,
    discount: 0,
    total: 540.00,
    notes: 'Cancelled - duplicate order',
    received_at: null,
    created_at: '2026-08-15T11:00:00Z',
    items: [
      { id: 6, product_id: 1, product: { id: 1, name: 'Premium Rice 25kg', sku: 'RICE-25', unit_price: 42.00, cost_price: 38.00 }, quantity: 10, unit_price: 38.00, total: 380.00 },
      { id: 7, product_id: 2, product: { id: 2, name: 'Cooking Oil 5L', sku: 'OIL-5L', unit_price: 18.00, cost_price: 15.50 }, quantity: 8, unit_price: 15.00, total: 120.00 },
    ],
  },
  {
    id: 5,
    purchase_number: 'PUR-20260826-0005',
    supplier: { id: 3, name: 'Fresh Foods Wholesale', phone: '+85597777777', email: 'orders@freshfoods.com' },
    user: { id: 1, name: 'Admin' },
    status: 'received',
    subtotal: 2400.00,
    tax: 192.00,
    discount: 100.00,
    total: 2492.00,
    notes: 'Weekly fresh produce delivery',
    received_at: '2026-08-27T07:00:00Z',
    created_at: '2026-08-26T16:00:00Z',
    items: [
      { id: 8, product_id: 6, product: { id: 6, name: 'Coffee Beans 1kg', sku: 'COF-1KG', unit_price: 25.00, cost_price: 22.00 }, quantity: 50, unit_price: 22.00, total: 1100.00 },
      { id: 9, product_id: 7, product: { id: 7, name: 'Milk Powder 500g', sku: 'MILK-500', unit_price: 12.00, cost_price: 10.00 }, quantity: 80, unit_price: 10.00, total: 800.00 },
      { id: 10, product_id: 8, product: { id: 8, name: 'Salt 1kg', sku: 'SALT-1', unit_price: 1.50, cost_price: 1.00 }, quantity: 200, unit_price: 2.50, total: 500.00 },
    ],
  },
];

let purchases = structuredClone(seedPurchases);

const delay = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));

function computeTotal(items = []) {
  return items.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0), 0);
}

async function mockGetPurchases(params) {
  const { search, status, supplier_id, page = 1, per_page = 15 } = params || {};
  let result = purchases;
  if (search) {
    const q = String(search).toLowerCase();
    result = result.filter((p) =>
      [p.purchase_number, p.supplier?.name, p.notes]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }
  if (status) result = result.filter((p) => p.status === status);
  if (supplier_id) result = result.filter((p) => p.supplier?.id === Number(supplier_id));

  const total = result.length;
  const start = (Number(page) - 1) * Number(per_page);
  const paginated = result.slice(start, start + Number(per_page));

  return delay({
    current_page: Number(page),
    data: paginated,
    last_page: Math.ceil(total / Number(per_page)),
    per_page: Number(per_page),
    total,
  });
}

async function mockCreatePurchase(payload) {
  const items = Array.isArray(payload.items) ? payload.items : [];
  const subtotal = computeTotal(items);
  const tax = Number(payload.tax) || 0;
  const discount = Number(payload.discount) || 0;
  const newPurchase = {
    id: purchases.reduce((max, p) => Math.max(max, p.id), 1000) + 1,
    purchase_number: 'PUR-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + String(purchases.length + 1).padStart(4, '0'),
    supplier: { id: Number(payload.supplier_id), name: payload.supplier_name || 'Supplier' },
    user: { id: 1, name: 'Admin' },
    status: payload.status || 'ordered',
    subtotal,
    tax,
    discount,
    total: subtotal + tax - discount,
    notes: payload.notes || null,
    received_at: null,
    created_at: new Date().toISOString(),
    items: items.map((it, idx) => ({
      id: idx + 1,
      product_id: it.product_id,
      product: { id: it.product_id, name: it.product_name || 'Product', sku: it.sku || 'N/A', unit_price: it.unit_price, cost_price: it.unit_price },
      quantity: Number(it.quantity) || 0,
      unit_price: Number(it.unit_price) || 0,
      total: (Number(it.quantity) || 0) * (Number(it.unit_price) || 0),
    })),
  };
  purchases = [newPurchase, ...purchases];
  return delay(newPurchase);
}

async function mockGetPurchase(id) {
  return delay(purchases.find((p) => p.id === Number(id)) || null);
}

async function mockUpdatePurchase(id, payload) {
  const items = Array.isArray(payload.items) ? payload.items : [];
  const subtotal = computeTotal(items);
  const tax = Number(payload.tax) || 0;
  const discount = Number(payload.discount) || 0;

  purchases = purchases.map((p) => {
    if (p.id !== Number(id)) return p;
    return {
      ...p,
      supplier: { id: Number(payload.supplier_id), name: payload.supplier_name || p.supplier?.name },
      subtotal,
      tax,
      discount,
      total: subtotal + tax - discount,
      notes: payload.notes ?? p.notes,
      items: items.map((it, idx) => ({
        id: idx + 1,
        product_id: it.product_id,
        product: { id: it.product_id, name: it.product_name || 'Product', sku: it.sku || 'N/A', unit_price: it.unit_price, cost_price: it.unit_price },
        quantity: Number(it.quantity) || 0,
        unit_price: Number(it.unit_price) || 0,
        total: (Number(it.quantity) || 0) * (Number(it.unit_price) || 0),
      })),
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
    p.id === Number(id) && p.status !== 'cancelled'
      ? { ...p, status: 'received', received_at: new Date().toISOString() }
      : p
  );
  return delay(purchases.find((p) => p.id === Number(id)));
}

async function mockCancelPurchase(id) {
  purchases = purchases.map((p) =>
    p.id === Number(id) && p.status !== 'received'
      ? { ...p, status: 'cancelled', received_at: null }
      : p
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
