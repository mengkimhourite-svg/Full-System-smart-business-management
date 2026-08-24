import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Loading from '../common/Loading.jsx';

export default function ProtectedRoute({ children, roles, permissions }) {
  const { isAuthenticated, loading, hasRole, hasPermission } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loading label="Authenticating…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Accept either a single slug or an array of slugs. Spreading a plain string
  // would split it into individual characters and make every check fail, so
  // normalize to an array first.
  const requiredRoles = roles ? (Array.isArray(roles) ? roles : [roles]) : [];
  const requiredPerms = permissions
    ? Array.isArray(permissions)
      ? permissions
      : [permissions]
    : [];

  // Optional server-aligned authorization. Backend policies remain the final
  // authority; these checks only keep unauthorized users out of the UI.
  if (requiredRoles.length > 0 && !hasRole(...requiredRoles)) {
    return <Navigate to="/access-denied" replace />;
  }

  if (requiredPerms.length > 0 && !hasPermission(...requiredPerms)) {
    return <Navigate to="/access-denied" replace />;
  }

  return children;
}
