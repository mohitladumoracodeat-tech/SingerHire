import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Mic2, User } from 'lucide-react';
import { Button, Card, Input, Toast } from '../../components/common';
import { useAuth } from '../../context/AuthContext';

export default function RegisterPage() {
  const [role, setRole] = useState(null); // null | 'user'
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    city: '',
    password: '',
    confirmPassword: '',
    consent: false,
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const { registerUser } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Full name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Valid email is required.';
    }
    if (!/^\d{10}$/.test(form.mobile.trim())) {
      next.mobile = 'Enter a valid 10-digit mobile number.';
    }
    if (!form.city.trim()) next.city = 'City is required.';
    if (form.password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    if (form.password !== form.confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!form.consent) {
      next.consent = 'You must accept the Terms & Privacy Policy.';
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setServerError('');
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    const res = await registerUser(form);
    setLoading(false);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    navigate('/user/dashboard', { replace: true });
  };

  if (!role) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-2xl space-y-8">
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-text-main">
              Join SingerHire
            </h1>
            <p className="mt-1.5 text-sm text-text-muted">
              Choose how you want to use the platform
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Card hoverable className="flex flex-col justify-between">
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
                  <User className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-semibold text-text-main">
                  I want to Hire a Singer
                </h2>
                <p className="mt-1.5 text-sm text-text-muted">
                  Discover verified vocalists, save favourites, and send hiring
                  requests for your events.
                </p>
              </div>
              <Button
                variant="primary"
                className="mt-6 w-full"
                rightIcon={ArrowRight}
                onClick={() => setRole('user')}
              >
                Register as User
              </Button>
            </Card>

            <Card hoverable className="flex flex-col justify-between">
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary/10 text-secondary mb-4">
                  <Mic2 className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-semibold text-text-main">
                  I am a Singer
                </h2>
                <p className="mt-1.5 text-sm text-text-muted">
                  Create your artist profile, showcase your portfolio, and
                  receive event enquiries.
                </p>
              </div>
              <Button
                variant="secondary"
                className="mt-6 w-full"
                rightIcon={ArrowRight}
                onClick={() => navigate('/register/singer')}
              >
                Start Singer Onboarding
              </Button>
            </Card>
          </div>

          <p className="text-center text-sm text-text-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Login
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text-main">
              Create User Account
            </h1>
            <p className="text-sm text-text-muted">
              Register to hire verified singers
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setRole(null)}>
            Change Role
          </Button>
        </div>

        {serverError && (
          <Toast
            type="error"
            title="Registration Error"
            message={serverError}
            onClose={() => setServerError('')}
          />
        )}

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name"
              placeholder="Priya Patel"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              error={errors.name}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Email Address"
                type="email"
                placeholder="priya@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={errors.email}
              />
              <Input
                label="Mobile Number"
                placeholder="9876543210"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                error={errors.mobile}
              />
            </div>
            <Input
              label="City"
              placeholder="Mumbai"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              error={errors.city}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Password"
                type="password"
                placeholder="Min 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                error={errors.password}
              />
              <Input
                label="Confirm Password"
                type="password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm({ ...form, confirmPassword: e.target.value })
                }
                error={errors.confirmPassword}
              />
            </div>

            <div>
              <label className="flex items-start gap-2.5 text-xs text-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) =>
                    setForm({ ...form, consent: e.target.checked })
                  }
                  className="mt-0.5 rounded border-border text-primary"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/terms" className="text-primary hover:underline">
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-primary hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {errors.consent && (
                <p className="mt-1 text-xs font-medium text-danger">
                  {errors.consent}
                </p>
              )}
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={loading}>
              Create Account
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
