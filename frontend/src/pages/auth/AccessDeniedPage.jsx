import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPathByRole } from '../../utils/auth';

export default function AccessDeniedPage() {
  const { user } = useAuth();
  const target = user ? getDashboardPathByRole(user.role) : '/';

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-danger mb-6">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="text-3xl font-bold text-text-main">Access Denied</h1>
      <p className="mt-2 max-w-md text-sm text-text-muted">
        You do not have permission to view this page with your current role.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link to={target}>
          <Button variant="primary">Go to My Dashboard</Button>
        </Link>
        <Link to="/">
          <Button variant="outline">Back to Home</Button>
        </Link>
      </div>
    </div>
  );
}
