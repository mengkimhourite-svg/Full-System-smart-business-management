// Branches service.
//   GET    /v1/branches               -> list (supports ?search=&status=)
//   POST   /v1/branches               -> create
//   GET    /v1/branches/{id}          -> single
//   PUT    /v1/branches/{id}          -> update
//   DELETE /v1/branches/{id}          -> delete
//
// The mock branch is self-contained (no changes to mockBackend.js).
import { config } from '../config.js';
import { apiRequest } from './http.js';

const delay = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));

const seedBranches = [
  {
    id: 1,
    name: 'Downtown Main',
    location: '123 Market St, Springfield',
    phone: '+85512000001',
    contact_name: 'Alice Manager',
    email: 'downtown@smartbiz.test',
    status: 'active',
    business_id: 1,
    business: { id: 1, name: 'Smart Business Co.' },
    created_at: '2025-01-12T09:24:00Z',
  },
  {
    id: 2,
    name: 'Westside Store',
    location: '88 Sunset Blvd, Springfield',
    phone: '+85512000002',
    contact_name: 'Bob Seller',
    email: 'westside@smartbiz.test',
    status: 'active',
    business_id: 1,
    business: { id: 1, name: 'Smart Business Co.' },
    created_at: '2025-02-03T14:10:00Z',
  },
  {
    id: 3,
    name: 'Northgate Outlet',
    location: '5 North Ave, Rivertown',
    phone: '+85512000003',
    contact_name: 'Carol Clerk',
    email: 'northgate@smartbiz.test',
    status: 'inactive',
    business_id: 2,
    business: { id: 2, name: 'River Trading Ltd.' },
    created_at: '2025-03-21T08:00:00Z',
  },
  {
    id: 4,
    name: 'Harbor Point',
    location: '200 Pier Rd, Lakeside',
    phone: '+85512000004',
    contact_name: 'Dan Accountant',
    email: 'harbor@smartbiz.test',
    status: 'active',
    business_id: 3,
    business: { id: 3, name: 'Lakeview Retail' },
    created_at: '2025-04-18T11:45:00Z',
  },
];

let branches = structuredClone(seedBranches);
let nextId = seedBranches.length + 1;

function matchesBranch(branch, { search, status } = {}) {
  if (search) {
    const haystack = [
      branch.name,
      branch.location,
      branch.contact_name,
      branch.email,
      branch.phone,
      branch.business?.name,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(String(search).toLowerCase())) return false;
  }
  if (status && branch.status !== status) return false;
  return true;
}

function normalizeBusiness(value) {
  if (!value) return null;
  if (typeof value === 'string') return { id: value, name: value };
  return value;
}

async function getBranchesMock(params) {
  const filtered = branches.filter((b) => matchesBranch(b, params));
  return delay(filtered);
}

async function createBranchMock(payload) {
  const business = normalizeBusiness(payload.business);
  const newBranch = {
    id: nextId++,
    name: payload.name,
    location: payload.location || '',
    phone: payload.phone || '',
    contact_name: payload.contact_name || '',
    email: payload.email || '',
    status: payload.status || 'active',
    business_id: business?.id ?? null,
    business,
    created_at: new Date().toISOString(),
  };
  branches = [newBranch, ...branches];
  return delay(newBranch);
}

async function getBranchMock(id) {
  return delay(branches.find((b) => b.id === Number(id)) || null);
}

async function updateBranchMock(id, payload) {
  const business = payload.business !== undefined ? normalizeBusiness(payload.business) : undefined;
  branches = branches.map((b) => {
    if (b.id !== Number(id)) return b;
    const updated = { ...b, ...payload, id: b.id };
    if (business !== undefined) {
      updated.business = business;
      updated.business_id = business?.id ?? null;
    }
    return updated;
  });
  return delay(branches.find((b) => b.id === Number(id)));
}

async function deleteBranchMock(id) {
  branches = branches.filter((b) => b.id !== Number(id));
  return delay(true);
}

export const getBranches = (params) =>
  config.useMock ? getBranchesMock(params) : apiRequest('/v1/branches', { params });

export const createBranch = (payload) =>
  config.useMock
    ? createBranchMock(payload)
    : apiRequest('/v1/branches', { method: 'POST', body: payload });

export const getBranch = (id) =>
  config.useMock ? getBranchMock(id) : apiRequest(`/v1/branches/${id}`);

export const updateBranch = (id, payload) =>
  config.useMock
    ? updateBranchMock(id, payload)
    : apiRequest(`/v1/branches/${id}`, { method: 'PUT', body: payload });

export const deleteBranch = (id) =>
  config.useMock ? deleteBranchMock(id) : apiRequest(`/v1/branches/${id}`, { method: 'DELETE' });

export const BRANCH_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];
