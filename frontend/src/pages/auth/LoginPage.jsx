import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Disc3,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import AuthSplitLayout, { SoundWaveDivider } from '../../components/auth/AuthSplitLayout';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPathByRole } from '../../utils/auth';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginErrors, setLoginErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const noticeMessage = location.state?.notice || '';

  const resolveSafeRedirect = (role, status) => {
    if (role === 'singer' && status !== 'Approved') {
      return '/singer/pending-approval';
    }
    const defaultPath = getDashboardPathByRole(role);
    const from = location.state?.from;
    const rawPath =
      typeof from === 'string'
        ? from
        : from?.pathname
          ? `${from.pathname}${from.search || ''}`
          : '';
    if (!rawPath || !rawPath.startsWith('/') || rawPath.startsWith('//')) {
      return defaultPath;
    }
    const rolePrefix = `/${role}`;
    if (rawPath === rolePrefix || rawPath.startsWith(`${rolePrefix}/`)) {
      return rawPath;
    }
    return defaultPath;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setServerError('');
    const errors = {};
    const trimmedId = identifier.trim();
    const digitsOnly = trimmedId.replace(/\D/g, '');
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedId);
    const isMobile = /^\d{10}$/.test(digitsOnly) && !/[a-zA-Z@]/.test(trimmedId);

    if (!trimmedId) {
      errors.identifier = 'Please enter your email address or mobile number.';
    } else if (!isEmail && !isMobile) {
      errors.identifier = 'Enter a valid email address or 10-digit mobile number.';
    }
    if (!password) {
      errors.password = 'Please enter your password.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    setLoginErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    const res = await login(trimmedId, password, rememberMe);
    setLoading(false);

    if (!res.ok) {
      setServerError(res.error || 'Login failed.');
      return;
    }

    navigate(resolveSafeRedirect(res.user.role, res.user.status), {
      replace: true,
    });
  };

  return (
    <AuthSplitLayout activeTab="login">
      {({ openRoleModal }) => (
        <div className="animate-step-enter">
          <div className="text-center mb-4">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-100 mb-2">
              <Disc3 className="w-3.5 h-3.5 text-[#2563EB] animate-spin" style={{ animationDuration: '8s' }} />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                Studio Sign In
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A]">
              Welcome back to the stage
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              Sign in to continue your SingerHire journey.
            </p>
            <SoundWaveDivider />
          </div>

          {noticeMessage && !serverError && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-800 flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{noticeMessage}</span>
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            {/* Email or Mobile Number */}
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1"
              >
                Email or Mobile Number
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="you@example.com or 9876543210"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (loginErrors.identifier) {
                      setLoginErrors((prev) => ({ ...prev, identifier: undefined }));
                    }
                    if (serverError) setServerError('');
                  }}
                  className={`w-full h-10 sm:h-11 pl-10 pr-4 rounded-xl bg-[#F8FAFC] focus:bg-white border text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 ${
                    loginErrors.identifier
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-blue-500/10'
                  }`}
                />
              </div>
              {loginErrors.identifier && (
                <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {loginErrors.identifier}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="login-password"
                className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showLoginPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (loginErrors.password) {
                      setLoginErrors((prev) => ({ ...prev, password: undefined }));
                    }
                    if (serverError) setServerError('');
                  }}
                  className={`w-full h-10 sm:h-11 pl-10 pr-11 rounded-xl bg-[#F8FAFC] focus:bg-white border text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 ${
                    loginErrors.password
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-blue-500/10'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] rounded-lg transition-colors cursor-pointer"
                >
                  {showLoginPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {loginErrors.password && (
                <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {loginErrors.password}
                </p>
              )}
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span className="text-xs sm:text-sm text-[#64748B]">Remember Me</span>
              </label>

              <Link
                to="/forgot-password"
                className="text-xs sm:text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] transition-colors"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Primary CTA */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Prompt */}
          <p className="text-center text-xs sm:text-sm text-[#64748B] mt-5 pt-4 border-t border-[#E2E8F0]">
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={openRoleModal}
              className="font-semibold text-[#2563EB] hover:text-[#7C3AED] transition-colors cursor-pointer"
            >
              Create Account
            </button>
          </p>
        </div>
      )}
    </AuthSplitLayout>
  );
}
