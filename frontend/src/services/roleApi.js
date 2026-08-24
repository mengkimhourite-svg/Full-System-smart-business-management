// Roles & permissions service.
//   GET    /v1/roles                          -> list
//   POST   /v1/roles                          -> create
//   GET    /v1/roles/{id}                     -> single
//   PUT    /v1/roles/{id}                     -> update
//   DELETE /v1/roles/{id}                     -> delete
//   GET    /v1/permissions                    -> list permission slugs
//   POST   /v1/roles/{id}/permissions         -> assign permission
//   DELETE /v1/roles/{id}/permissions/{pid}   -> remove permission
//
// The mock branch is self-contained (no changes to mockBackend.js).
import { config } from '../config.js';
import { apiRequest } from './http.js';

const delay = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), config.mockLatency));

const PERMISSION_SLUGS = [
  'manage_users',
  'manage_products',
  'view_products',
  'manage_sales',
  'manage_inventory',
  'manage_customers',
  'manage_orders',
  'view_reports',
  'manage_settings',
  'manage_roles',
];

const seedRoles = [
  {
    id: 1,
    name: 'Admin',
    slug: 'admin',
    description: 'Full access to every area of the system.',
    permissions: ['manage_users', 'manage_roles', 'manage_settings', 'view_reports'],
  },
  {
    id: 2,
    name: 'Sales',
    slug: 'sales',
    description: 'Handles sales and customer interactions.',
    permissions: ['manage_sales', 'manage_customers', 'manage_orders', 'view_products'],
  },
  {
    id: 3,
    name: 'Inventory',
    slug: 'inventory',
    description: 'Manages stock and product catalog.',
    permissions: ['manage_inventory', 'manage_products', 'view_products'],
  },
  {
    id: 4,
    name: 'Accountant',
    slug: 'accountant',
    description: 'Reviews reports and financial settings.',
    permissions: ['view_reports', 'manage_settings'],
  },
];

let roles = structuredClone(seedRoles);
let nextId = seedRoles.length + 1;

async function getRolesMock() {
  return delay(roles);
}

async function createRoleMock(payload) {
  const newRole = {
    id: nextId++,
    name: payload.name,
    slug: payload.slug || String(payload.name).toLowerCase().replace(/\s+/g, '_'),
    description: payload.description || '',
    permissions: payload.permissions || [],
  };
  roles = [newRole, ...roles];
  return delay(newRole);
}

async function getRoleMock(id) {
  return delay(roles.find((r) => r.id === Number(id)) || null);
}

async function updateRoleMock(id, payload) {
  roles = roles.map((r) =>
    r.id === Number(id)
      ? {
          ...r,
          name: payload.name ?? r.name,
          slug: payload.slug ?? r.slug,
          description: payload.description ?? r.description,
          permissions: payload.permissions ?? r.permissions,
          id: r.id,
        }
      : r
  );
  return delay(roles.find((r) => r.id === Number(id)));
}

async function deleteRoleMock(id) {
  roles = roles.filter((r) => r.id !== Number(id));
  return delay(true);
}

async function getPermissionsMock() {
  return delay(PERMISSION_SLUGS.map((slug) => ({ slug, label: slug.replace(/_/g, ' ') })));
}

async function assignPermissionMock(roleId, permissionId) {
  roles = roles.map((r) => {
    if (r.id !== Number(roleId)) return r;
    const perms = r.permissions || [];
    if (!perms.includes(permissionId)) {
      return { ...r, permissions: [...perms, permissionId] };
    }
    return r;
  });
  return delay(roles.find((r) => r.id === Number(roleId)));
}

async function removePermissionMock(roleId, permissionId) {
  roles = roles.map((r) =>
    r.id === Number(roleId)
      ? { ...r, permissions: (r.permissions || []).filter((p) => p !== permissionId) }
      : r
  );
  return delay(roles.find((r) => r.id === Number(roleId)));
}

export const getRoles = () => (config.useMock ? getRolesMock() : apiRequest('/v1/roles'));

export const createRole = (payload) =>
  config.useMock ? createRoleMock(payload) : apiRequest('/v1/roles', { method: 'POST', body: payload });

export const getRole = (id) =>
  config.useMock ? getRoleMock(id) : apiRequest(`/v1/roles/${id}`);

export const updateRole = (id, payload) =>
  config.useMock
    ? updateRoleMock(id, payload)
    : apiRequest(`/v1/roles/${id}`, { method: 'PUT', body: payload });

export const deleteRole = (id) =>
  config.useMock ? deleteRoleMock(id) : apiRequest(`/v1/roles/${id}`, { method: 'DELETE' });

export const getPermissions = () =>
  config.useMock ? getPermissionsMock() : apiRequest('/v1/permissions');

export const assignPermission = (roleId, permissionId) =>
  config.useMock
    ? assignPermissionMock(roleId, permissionId)
    : apiRequest(`/v1/roles/${roleId}/permissions`, { method: 'POST', body: { permission: permissionId } });

export const removePermission = (roleId, permissionId) =>
  config.useMock
    ? removePermissionMock(roleId, permissionId)
    : apiRequest(`/v1/roles/${roleId}/permissions/${permissionId}`, { method: 'DELETE' });

export { PERMISSION_SLUGS };
