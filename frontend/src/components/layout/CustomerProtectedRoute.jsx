import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Loading from '../common/Loading.jsx';

// Guards customer-only storefront routes. Unauthenticated visitors are sent to
// the customer login. Authenticated users who are not customers are redirected
// to their own workspace home (admins/managers/staff should not see the
// customer account area).
export default function CustomerProtectedRoute({ children }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) return <Loading label="Loading…" />;
  if (!isAuthenticated) return <Navigate to="/store/login" replace state={{ from: location }} />;
  if (user?.role?.slug && user.role.slug !== 'customer') {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}
