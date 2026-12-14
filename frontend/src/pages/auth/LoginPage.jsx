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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your email/mobile and password.');
      return;
    }

    setLoading(true);
    const res = await login(identifier, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate(getDashboardPathByRole(res.user.role), { replace: true });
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
