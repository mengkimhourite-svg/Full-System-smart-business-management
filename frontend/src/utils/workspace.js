import { useLocation } from 'react-router-dom';

// Returns the active internal workspace prefix ('/manager', '/staff', or '')
// based on the current URL. The customer storefront ('/store') uses a
// different layout and is intentionally ignored here.
export function useWorkspaceBase() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/manager')) return '/manager';
  if (pathname.startsWith('/staff')) return '/staff';
  return '';
}
