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
