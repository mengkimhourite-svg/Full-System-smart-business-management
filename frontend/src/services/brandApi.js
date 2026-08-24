// Brands service.
//   GET    /v1/brands        -> list (supports ?search=)
//   POST   /v1/brands        -> create
//   GET    /v1/brands/{id}   -> single
//   PUT    /v1/brands/{id}   -> update
//   DELETE /v1/brands/{id}   -> delete
import { config } from '../config.js';
import { apiRequest, ApiError } from './http.js';

// Self-contained in-file mock so the service is fully functional without the
// shared mockBackend.js.
const delay = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));

let brands = [
  { id: 1, name: 'Nestlé', slug: 'nestle', description: 'Global food and beverage brand.', products_count: 9 },
  { id: 2, name: 'Coca-Cola', slug: 'coca-cola', description: 'Soft drinks and bottled water.', products_count: 6 },
  { id: 3, name: 'PepsiCo', slug: 'pepsico', description: 'Snacks and beverages.', products_count: 7 },
  { id: 4, name: 'Lipton', slug: 'lipton', description: 'Tea and ready-to-drink beverages.', products_count: 4 },
  { id: 5, name: '3M', slug: '3m', description: 'Office and stationery supplies.', products_count: 11 },
];

let nextId = brands.length + 1;

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// --- Mock implementations ----------------------------------------------------
async function mockGetBrands(params) {
  const search = params?.search;
  const filtered = brands.filter((b) => {
    if (!search) return true;
    const haystack = `${b.name} ${b.slug} ${b.description || ''}`.toLowerCase();
    return haystack.includes(String(search).toLowerCase());
  });
  return delay(filtered);
}

async function mockGetBrand(id) {
  return delay(brands.find((b) => b.id === Number(id)) || null);
}

async function mockCreateBrand(payload) {
  const name = payload.name?.trim();
  if (!name) throw new ApiError('The name field is required.', 422, { name: ['The name field is required.'] });
  const slug = payload.slug?.trim() || slugify(name);
  const created = {
    id: nextId,
    name,
    slug,
    description: payload.description?.trim() || '',
    products_count: 0,
  };
  nextId += 1;
  brands = [created, ...brands];
  return delay(created);
}

async function mockUpdateBrand(id, payload) {
  const existing = brands.find((b) => b.id === Number(id));
  if (!existing) throw new ApiError('Brand not found.', 404);
  const updated = {
    ...existing,
    name: payload.name?.trim() ?? existing.name,
    slug: payload.slug?.trim() || existing.slug,
    description: payload.description?.trim() ?? existing.description,
  };
  brands = brands.map((b) => (b.id === Number(id) ? updated : b));
  return delay(updated);
}

async function mockDeleteBrand(id) {
  const existing = brands.find((b) => b.id === Number(id));
  if (!existing) throw new ApiError('Brand not found.', 404);
  brands = brands.filter((b) => b.id !== Number(id));
  return delay(true);
}

// --- Public API ---------------------------------------------------------------
export const getBrands = (params) =>
  config.useMock ? mockGetBrands(params) : apiRequest('/v1/brands', { params });

export const getBrand = (id) =>
  config.useMock ? mockGetBrand(id) : apiRequest(`/v1/brands/${id}`);

export const createBrand = (payload) =>
  config.useMock ? mockCreateBrand(payload) : apiRequest('/v1/brands', { method: 'POST', body: payload });

export const updateBrand = (id, payload) =>
  config.useMock ? mockUpdateBrand(id, payload) : apiRequest(`/v1/brands/${id}`, { method: 'PUT', body: payload });

export const deleteBrand = (id) =>
  config.useMock ? mockDeleteBrand(id) : apiRequest(`/v1/brands/${id}`, { method: 'DELETE' });
