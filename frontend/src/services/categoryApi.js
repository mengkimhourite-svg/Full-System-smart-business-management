// Categories service.
//   GET    /v1/categories        -> list (supports ?search=)
//   POST   /v1/categories        -> create
//   GET    /v1/categories/{id}   -> single
//   PUT    /v1/categories/{id}   -> update
//   DELETE /v1/categories/{id}   -> delete
import { config } from '../config.js';
import { apiRequest, ApiError } from './http.js';

// Self-contained in-file mock so the service is fully functional without the
// shared mockBackend.js. Seeds a small category tree.
const delay = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));

let categories = [
  { id: 1, name: 'Beverages', slug: 'beverages', description: 'Drinks and liquid refreshments.', parent_id: null, products_count: 12 },
  { id: 2, name: 'Coffee', slug: 'coffee', description: 'Roasted beans and ground coffee.', parent_id: 1, products_count: 5 },
  { id: 3, name: 'Tea', slug: 'tea', description: 'Loose leaf and bagged teas.', parent_id: 1, products_count: 4 },
  { id: 4, name: 'Snacks', slug: 'snacks', description: 'Chips, nuts and light bites.', parent_id: null, products_count: 8 },
  { id: 5, name: 'Stationery', slug: 'stationery', description: 'Pens, paper and office supplies.', parent_id: null, products_count: 15 },
];

let nextId = categories.length + 1;

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// --- Mock implementations ----------------------------------------------------
async function mockGetCategories(params) {
  const search = params?.search;
  const filtered = categories.filter((c) => {
    if (!search) return true;
    const haystack = `${c.name} ${c.slug} ${c.description || ''}`.toLowerCase();
    return haystack.includes(String(search).toLowerCase());
  });
  return delay(filtered);
}

async function mockGetCategory(id) {
  return delay(categories.find((c) => c.id === Number(id)) || null);
}

async function mockCreateCategory(payload) {
  const name = payload.name?.trim();
  if (!name) throw new ApiError('The name field is required.', 422, { name: ['The name field is required.'] });
  const slug = payload.slug?.trim() || slugify(name);
  const created = {
    id: nextId,
    name,
    slug,
    description: payload.description?.trim() || '',
    parent_id: payload.parent_id ? Number(payload.parent_id) : null,
    products_count: 0,
  };
  nextId += 1;
  categories = [created, ...categories];
  return delay(created);
}

async function mockUpdateCategory(id, payload) {
  const existing = categories.find((c) => c.id === Number(id));
  if (!existing) throw new ApiError('Category not found.', 404);
  if (payload.parent_id && Number(payload.parent_id) === Number(id)) {
    throw new ApiError('A category cannot be its own parent.', 422, { parent_id: ['A category cannot be its own parent.'] });
  }
  const updated = {
    ...existing,
    name: payload.name?.trim() ?? existing.name,
    slug: payload.slug?.trim() || existing.slug,
    description: payload.description?.trim() ?? existing.description,
    parent_id: payload.parent_id !== undefined ? (payload.parent_id ? Number(payload.parent_id) : null) : existing.parent_id,
  };
  categories = categories.map((c) => (c.id === Number(id) ? updated : c));
  return delay(updated);
}

async function mockDeleteCategory(id) {
  const existing = categories.find((c) => c.id === Number(id));
  if (!existing) throw new ApiError('Category not found.', 404);
  categories = categories.filter((c) => c.id !== Number(id));
  return delay(true);
}

// --- Public API ---------------------------------------------------------------
export const getCategories = (params) =>
  config.useMock ? mockGetCategories(params) : apiRequest('/v1/categories', { params });

export const getCategory = (id) =>
  config.useMock ? mockGetCategory(id) : apiRequest(`/v1/categories/${id}`);

export const createCategory = (payload) =>
  config.useMock ? mockCreateCategory(payload) : apiRequest('/v1/categories', { method: 'POST', body: payload });

export const updateCategory = (id, payload) =>
  config.useMock ? mockUpdateCategory(id, payload) : apiRequest(`/v1/categories/${id}`, { method: 'PUT', body: payload });

export const deleteCategory = (id) =>
  config.useMock ? mockDeleteCategory(id) : apiRequest(`/v1/categories/${id}`, { method: 'DELETE' });
