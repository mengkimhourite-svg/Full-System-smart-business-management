// Suppliers service.
//   GET    /v1/suppliers              -> list (supports ?search=&status=)
//   POST   /v1/suppliers             -> create
//   GET    /v1/suppliers/{id}        -> single
//   PUT    /v1/suppliers/{id}        -> update
//   DELETE /v1/suppliers/{id}        -> delete
//   GET    /v1/suppliers/{id}/products -> supplier's products
import { config } from '../config.js';
import { apiRequest } from './http.js';

// --- In-file mock backend (self-contained; does NOT touch mockBackend.js) ----
const seedSuppliers = [
  {
    id: 1,
    name: 'Acme Supply Co.',
    contact_name: 'Jane Cooper',
    email: 'sales@acmesupply.com',
    phone: '+1 (555) 014-2233',
    address: '120 Industrial Pkwy, Dallas, TX',
    status: 'active',
  },
  {
    id: 2,
    name: 'Global Trade Ltd.',
    contact_name: 'Marcus Lee',
    email: 'procurement@globaltrade.com',
    phone: '+1 (555) 078-9012',
    address: '55 Harbor Rd, New Orleans, LA',
    status: 'active',
  },
  {
    id: 3,
    name: 'Bright Foods Wholesale',
    contact_name: 'Amina Yusuf',
    email: 'orders@brightfoods.com',
    phone: '+1 (555) 045-6677',
    address: '9 Market St, Atlanta, GA',
    status: 'inactive',
  },
  {
    id: 4,
    name: 'NorthStar Packaging',
    contact_name: 'Tom Becker',
    email: 'info@northstarpkg.com',
    phone: '+1 (555) 032-8899',
    address: '300 Lakeview Ave, Chicago, IL',
    status: 'active',
  },
];

const seedSupplierProducts = [
  { id: 'P-1001', supplier_id: 1, name: 'Premium Rice 25kg', sku: 'RICE-25', category: 'Food', price: 42.5, stock: 120, status: 'In Stock' },
  { id: 'P-1002', supplier_id: 1, name: 'Cooking Oil 5L', sku: 'OIL-5L', category: 'Food', price: 18.0, stock: 60, status: 'In Stock' },
  { id: 'P-1003', supplier_id: 2, name: 'Tea 100ct', sku: 'TEA-100', category: 'Beverage', price: 9.75, stock: 200, status: 'In Stock' },
  { id: 'P-1004', supplier_id: 2, name: 'Sugar 1kg', sku: 'SUG-1', category: 'Food', price: 2.4, stock: 0, status: 'Out of Stock' },
  { id: 'P-1005', supplier_id: 3, name: 'Canned Tomatoes 400g', sku: 'TOM-400', category: 'Food', price: 1.2, stock: 340, status: 'In Stock' },
  { id: 'P-1006', supplier_id: 4, name: 'Kraft Box 12x12', sku: 'BOX-12', category: 'Household', price: 0.8, stock: 500, status: 'In Stock' },
];

let suppliers = structuredClone(seedSuppliers);
let supplierProducts = structuredClone(seedSupplierProducts);

const delay = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));

async function mockGetSuppliers(params) {
  const { search, status } = params || {};
  let result = suppliers;
  if (search) {
    const q = String(search).toLowerCase();
    result = result.filter((s) =>
      [s.name, s.contact_name, s.email, s.phone, s.address]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }
  if (status) result = result.filter((s) => s.status === status);
  return delay(result);
}

async function mockCreateSupplier(payload) {
  const newSupplier = {
    id: suppliers.reduce((max, s) => Math.max(max, s.id), 0) + 1,
    name: payload.name,
    contact_name: payload.contact_name || '',
    email: payload.email || '',
    phone: payload.phone || '',
    address: payload.address || '',
    status: payload.status || 'active',
  };
  suppliers = [newSupplier, ...suppliers];
  return delay(newSupplier);
}

async function mockGetSupplier(id) {
  return delay(suppliers.find((s) => s.id === Number(id)) || null);
}

async function mockUpdateSupplier(id, payload) {
  suppliers = suppliers.map((s) => (s.id === Number(id) ? { ...s, ...payload, id: s.id } : s));
  return delay(suppliers.find((s) => s.id === Number(id)));
}

async function mockDeleteSupplier(id) {
  suppliers = suppliers.filter((s) => s.id !== Number(id));
  return delay(true);
}

async function mockGetSupplierProducts(id) {
  return delay(supplierProducts.filter((p) => p.supplier_id === Number(id)));
}

// --- Public API (mock or real) ------------------------------------------------
export const getSuppliers = (params) =>
  config.useMock ? mockGetSuppliers(params) : apiRequest('/v1/suppliers', { params });

export const createSupplier = (payload) =>
  config.useMock
    ? mockCreateSupplier(payload)
    : apiRequest('/v1/suppliers', { method: 'POST', body: payload });

export const getSupplier = (id) =>
  config.useMock ? mockGetSupplier(id) : apiRequest(`/v1/suppliers/${id}`);

export const updateSupplier = (id, payload) =>
  config.useMock
    ? mockUpdateSupplier(id, payload)
    : apiRequest(`/v1/suppliers/${id}`, { method: 'PUT', body: payload });

export const deleteSupplier = (id) =>
  config.useMock
    ? mockDeleteSupplier(id)
    : apiRequest(`/v1/suppliers/${id}`, { method: 'DELETE' });

export const getSupplierProducts = (id) =>
  config.useMock
    ? mockGetSupplierProducts(id)
    : apiRequest(`/v1/suppliers/${id}/products`);

export const getSupplierPurchases = (id) =>
  config.useMock
    ? delay(seedPurchases.filter((p) => p.supplier?.id === Number(id)))
    : apiRequest(`/v1/suppliers/${id}/purchases`);
