// Maps a user's role slug to the workspace home route so login can land the
// user in the correct area. Kept in one place so the Sidebar, admin login,
// and customer login all agree on where "home" is for each role.

export const ROLE_HOME = {
  'super-admin': '/dashboard',
  admin: '/dashboard',
  manager: '/manager',
  accountant: '/dashboard',
  cashier: '/staff',
  staff: '/staff',
  customer: '/store',
};

export function homePathFor(roleSlug) {
  return ROLE_HOME[roleSlug] || '/dashboard';
}

/**
 * Safely extract the role slug from a user object.
 *
 * The backend returns `user.role` as an object like:
 *   { id: 1, name: 'Admin', slug: 'admin', permissions: [...] }
 *
 * But some codepaths or stale localStorage may store it as a plain string
 * like `"admin"`. This function handles every possible shape without crashing.
 *
 * Supported shapes:
 *   - { role: { slug: 'admin' } }           → 'admin'
 *   - { role: { name: 'Admin' } }           → 'admin' (falls back to name)
 *   - { role: 'admin' }                     → 'admin'
 *   - { role: ['admin'] }                   → 'admin' (first element)
 *   - { role: 1 }                           → ''      (number, can't use)
 *   - { role: null }                        → ''
 *   - { }                                   → ''
 */
export function getUserRoleSlug(user) {
  if (!user || typeof user !== 'object') return '';

  const role = user.role;

  // role is null / undefined
  if (role == null) return '';

  // role is a string — treat it as the slug directly
  if (typeof role === 'string') return role.trim().toLowerCase();

  // role is a number — not a valid slug
  if (typeof role === 'number') return '';

  // role is an array — take the first element and recurse
  if (Array.isArray(role)) {
    const first = role[0];
    if (first == null) return '';
    if (typeof first === 'string') return first.trim().toLowerCase();
    if (typeof first === 'object' && first !== null) {
      return first.slug || first.name || '';
    }
    return '';
  }

  // role is an object — the expected shape from the backend
  if (typeof role === 'object') {
    // Prefer slug, fall back to name (lowercased)
    if (role.slug && typeof role.slug === 'string') return role.slug;
    if (role.name && typeof role.name === 'string') return role.name.toLowerCase();
    return '';
  }

  return '';
}

/**
 * Safely extract the role display name from a user object.
 * Returns a human-readable label like "Admin", "Manager", etc.
 */
export function getUserRoleName(user) {
  if (!user || typeof user !== 'object') return '';

  const role = user.role;
  if (role == null) return '';
  if (typeof role === 'string') return role;
  if (typeof role === 'number') return '';
  if (Array.isArray(role)) {
    const first = role[0];
    if (first == null) return '';
    if (typeof first === 'string') return first;
    if (typeof first === 'object') return first.name || first.slug || '';
    return '';
  }
  if (typeof role === 'object') {
    return role.name || role.slug || '';
  }
  return '';
}

/**
 * Check if a user has any of the given role slugs.
 * Safe against all role data shapes.
 *
 * Usage:
 *   hasUserRole(user, 'admin', 'super-admin')  → true/false
 */
export function hasUserRole(user, ...slugs) {
  const userSlug = getUserRoleSlug(user);
  if (!userSlug) return false;
  return slugs.includes(userSlug);
}
