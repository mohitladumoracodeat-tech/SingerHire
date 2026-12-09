import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, Mic2 } from 'lucide-react';
import { Button, Card, Input, Toast } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPathByRole } from '../../utils/auth';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your email/mobile and password.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const res = login(identifier, password);
      setLoading(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      navigate(getDashboardPathByRole(res.user.role), { replace: true });
    }, 400);
  };

  const fillDemo = (email) => {
    setIdentifier(email);
    setPassword('password123');
    setError('');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white mb-4">
            <Mic2 className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-text-main">Welcome Back</h1>
          <p className="mt-1 text-sm text-text-muted">
            Sign in to your SingerHire account
          </p>
        </div>

        <Toast
          type="info"
          title="Demo Authentication"
          message="Frontend-only demo mode. Click a quick-fill role below or use password: password123"
        />

        {error && (
          <Toast
            type="error"
            title="Login Failed"
            message={error}
            onClose={() => setError('')}
          />
        )}

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="login-identifier"
              label="Email or Mobile Number"
              placeholder="user@singerhire.com"
              leftIcon={Mail}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
            <Input
              id="login-password"
              type="password"
              label="Password"
              placeholder="Enter your password"
              leftIcon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary"
                />
                Remember me
              </label>
              <Link
                to="/forgot-password"
                className="font-medium text-primary hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              loading={loading}
            >
              Sign In
            </Button>
          </form>

          <div className="mt-5 pt-4 border-t border-border">
            <p className="text-xs font-medium text-text-muted mb-2">
              Quick-fill Demo Accounts:
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => fillDemo('user@singerhire.com')}
              >
                User
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => fillDemo('singer@singerhire.com')}
              >
                Singer
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => fillDemo('admin@singerhire.com')}
              >
                Admin
              </Button>
            </div>
          </div>
        </Card>

        <p className="text-center text-sm text-text-muted">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
