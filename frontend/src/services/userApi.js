// Users service.
//   GET    /v1/users                  -> list (supports ?search=&status=&role=)
//   POST   /v1/users                  -> create
//   GET    /v1/users/{id}             -> single
//   PUT    /v1/users/{id}             -> update
//   DELETE /v1/users/{id}             -> delete
//   PATCH  /v1/users/{id}/status      -> set status
//
// The mock branch is self-contained (no changes to mockBackend.js).
import { config } from '../config.js';
import { apiRequest } from './http.js';

const delay = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));

const seedUsers = [
  {
    id: 1,
    name: 'Alice Manager',
    email: 'alice@smartbiz.test',
    role: { id: 1, name: 'Admin', slug: 'admin' },
    status: 'active',
    created_at: '2025-01-12T09:24:00Z',
  },
  {
    id: 2,
    name: 'Bob Seller',
    email: 'bob@smartbiz.test',
    role: { id: 2, name: 'Sales', slug: 'sales' },
    status: 'active',
    created_at: '2025-02-03T14:10:00Z',
  },
  {
    id: 3,
    name: 'Carol Clerk',
    email: 'carol@smartbiz.test',
    role: { id: 3, name: 'Inventory', slug: 'inventory' },
    status: 'inactive',
    created_at: '2025-03-21T08:00:00Z',
  },
  {
    id: 4,
    name: 'Dan Accountant',
    email: 'dan@smartbiz.test',
    role: { id: 4, name: 'Accountant', slug: 'accountant' },
    status: 'active',
    created_at: '2025-04-18T11:45:00Z',
  },
];

let users = structuredClone(seedUsers);
let nextId = seedUsers.length + 1;

function matchesUser(user, { search, status, role } = {}) {
  if (search) {
    const haystack = [user.name, user.email].filter(Boolean).join(' ').toLowerCase();
    if (!haystack.includes(String(search).toLowerCase())) return false;
  }
  if (status && user.status !== status) return false;
  if (role && user.role.slug !== role) return false;
  return true;
}

async function getUsersMock(params) {
  const filtered = users.filter((u) => matchesUser(u, params));
  return delay(filtered);
}

async function createUserMock(payload) {
  const newUser = {
    id: nextId++,
    name: payload.name,
    email: payload.email,
    role: payload.role || { id: payload.role_id, name: payload.role_name || 'User', slug: payload.role_slug || 'user' },
    status: payload.status || 'active',
    created_at: new Date().toISOString(),
  };
  users = [newUser, ...users];
  return delay(newUser);
}

async function getUserMock(id) {
  return delay(users.find((u) => u.id === Number(id)) || null);
}

async function updateUserMock(id, payload) {
  users = users.map((u) =>
    u.id === Number(id)
      ? {
          ...u,
          ...payload,
          id: u.id,
          role: payload.role || u.role,
        }
      : u
  );
  return delay(users.find((u) => u.id === Number(id)));
}

async function deleteUserMock(id) {
  users = users.filter((u) => u.id !== Number(id));
  return delay(true);
}

async function setUserStatusMock(id, status) {
  users = users.map((u) => (u.id === Number(id) ? { ...u, status } : u));
  return delay(users.find((u) => u.id === Number(id)));
}

export const getUsers = (params) =>
  config.useMock ? getUsersMock(params) : apiRequest('/v1/users', { params });

export const createUser = (payload) =>
  config.useMock ? createUserMock(payload) : apiRequest('/v1/users', { method: 'POST', body: payload });

export const getUser = (id) =>
  config.useMock ? getUserMock(id) : apiRequest(`/v1/users/${id}`);

export const updateUser = (id, payload) =>
  config.useMock
    ? updateUserMock(id, payload)
    : apiRequest(`/v1/users/${id}`, { method: 'PUT', body: payload });

export const deleteUser = (id) =>
  config.useMock ? deleteUserMock(id) : apiRequest(`/v1/users/${id}`, { method: 'DELETE' });

export const setUserStatus = (id, status) =>
  config.useMock
    ? setUserStatusMock(id, status)
    : apiRequest(`/v1/users/${id}/status`, { method: 'PATCH', body: { status } });

export const USER_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];
