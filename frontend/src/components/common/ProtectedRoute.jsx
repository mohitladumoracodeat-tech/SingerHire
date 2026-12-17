import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { PageLoader } from './Loader';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPathByRole } from '../../utils/auth';
import { getSingerProfileData } from '../../utils/singerData';

export function ProtectedRoute({
  allowedRoles = [],
  requireApprovedSinger = false,
}) {
  const { isAuthenticated, authLoading, user } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return <PageLoader label="Verifying session..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.accountStatus && user.accountStatus !== 'Active') {
    return <Navigate to="/access-denied" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/access-denied" replace />;
  }

  if (requireApprovedSinger && user.role === 'singer') {
    const profile = getSingerProfileData(user);
    const singerStatus = user.status || profile?.status || 'Pending Review';
    if (singerStatus !== 'Approved') {
      return <Navigate to="/singer/pending-approval" replace />;
    }
  }

  return <Outlet />;
}

export function GuestOnlyRoute({ children }) {
  const { isAuthenticated, authLoading, user } = useAuth();

  if (authLoading) {
    return <PageLoader label="Verifying session..." />;
  }

  if (isAuthenticated && user?.role) {
    if (user.role === 'singer') {
      const profile = getSingerProfileData(user);
      const singerStatus = user.status || profile?.status || 'Pending Review';
      if (singerStatus !== 'Approved') {
        return <Navigate to="/singer/pending-approval" replace />;
      }
    }
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return children || <Outlet />;
}
