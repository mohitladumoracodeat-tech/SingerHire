import { Navigate, Outlet } from 'react-router-dom';
import { PageLoader } from './Loader';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPathByRole } from '../../utils/auth';

export function ProtectedRoute({ allowedRoles = [] }) {
  const { isAuthenticated, authLoading, user } = useAuth();

  if (authLoading) {
    return <PageLoader label="Verifying session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/access-denied" replace />;
  }

  return <Outlet />;
}

export function GuestOnlyRoute({ children }) {
  const { isAuthenticated, authLoading, user } = useAuth();

  if (authLoading) {
    return <PageLoader label="Verifying session..." />;
  }

  if (isAuthenticated && user?.role) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return children || <Outlet />;
}
