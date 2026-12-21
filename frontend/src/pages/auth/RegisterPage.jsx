import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Mic,
  Phone,
  User,
  UserRound,
} from 'lucide-react';
import AuthSplitLayout, { SoundWaveDivider } from '../../components/auth/AuthSplitLayout';
import { evaluatePasswordStrength } from '../../utils/passwordStrength';
import { useAuth } from '../../context/AuthContext';

export default function RegisterPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isUserRole = searchParams.get('role') === 'user';
  const [roleModalOpen, setRoleModalOpen] = useState(!isUserRole);

  const [form, setForm] = useState({
    name: '',
    city: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    consent: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const { registerUser } = useAuth();
  const navigate = useNavigate();

  const handleSelectRole = (chosenRole) => {
    if (chosenRole === 'user') {
      setRoleModalOpen(false);
      setSearchParams({ role: 'user' }, { replace: true });
      setErrors({});
      setServerError('');
    } else {
      navigate('/register/singer');
    }
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Full name is required.';
    if (!form.city.trim()) next.city = 'City is required.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Enter a valid email address.';
    }
    const normalizedMobile = form.mobile.replace(/\D/g, '');
    if (!/^\d{10}$/.test(normalizedMobile)) {
      next.mobile = 'Enter a valid 10-digit mobile number.';
    }
    if (!form.password || form.password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    if (form.password !== form.confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!form.consent) {
      next.consent = 'Please accept the Terms & Conditions to continue.';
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
    const res = await registerUser({
      ...form,
      mobile: form.mobile.replace(/\D/g, ''),
    });
    setLoading(false);

    if (!res.ok) {
      setServerError(res.error || 'Registration failed.');
      return;
    }
    navigate('/login', {
      replace: true,
      state: {
        notice: 'Account created successfully! Please sign in with your credentials.',
      },
    });
  };

  const passwordStrength = evaluatePasswordStrength(form.password);

  return (
    <AuthSplitLayout
      activeTab="register"
      registrationCard
      topAction={
        isUserRole ? (
          <button
            type="button"
            onClick={() => setRoleModalOpen(true)}
            className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-semibold text-[#64748B] hover:text-[#0F172A] px-2 sm:px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Change Role
          </button>
        ) : null
      }
      topEndAction={
        isUserRole ? (
          <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-full font-mono text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.08em] sm:tracking-[0.12em] bg-blue-50 text-[#2563EB] border border-blue-100 whitespace-nowrap shrink-0">
            <Headphones className="w-3.5 h-3.5" />
            User Account
          </span>
        ) : null
      }
      roleModalOpen={roleModalOpen}
      onRoleModalChange={setRoleModalOpen}
      selectedRole={isUserRole ? 'user' : null}
      onSelectRole={handleSelectRole}
    >
      {!isUserRole ? (
        <div className="animate-step-enter text-center py-4 space-y-4">
          <h2 className="text-xl font-bold text-[#0F172A]">
            Join SingerHire
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Choose your account type to get started.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
            <button
              type="button"
              onClick={() => handleSelectRole('user')}
              className="rounded-2xl p-4 border-2 border-[#E2E8F0] hover:border-[#2563EB] bg-white hover:bg-blue-50/30 transition-all cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center mb-2.5">
                <UserRound className="w-5 h-5" />
              </div>
              <p className="font-bold text-sm text-[#0F172A]">Join as a User</p>
              <p className="text-xs text-[#64748B] mt-1">
                Discover &amp; hire talented singers.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleSelectRole('singer')}
              className="rounded-2xl p-4 border-2 border-[#E2E8F0] hover:border-[#7C3AED] bg-white hover:bg-purple-50/30 transition-all cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#7C3AED] flex items-center justify-center mb-2.5">
                <Mic className="w-5 h-5" />
              </div>
              <p className="font-bold text-sm text-[#0F172A]">Join as a Singer</p>
              <p className="text-xs text-[#64748B] mt-1">
                Showcase talent &amp; get bookings.
              </p>
            </button>
          </div>
        </div>
      ) : (
        <div className="animate-step-enter h-full flex flex-col">
          <div className="mb-2">
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F172A]">
              Create your listener &amp; host account
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Join SingerHire to discover, shortlist, and book verified vocalists.
            </p>
            <SoundWaveDivider />
          </div>

          {serverError && (
            <div
              role="alert"
              className="mb-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{serverError}</span>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex-1 min-h-0 flex flex-col justify-between"
          >
            {/* Full Name & City */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="user-fullname"
                  className="block text-xs font-medium text-[#0F172A] mb-1"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="user-fullname"
                    type="text"
                    placeholder="Priya Patel"
                    value={form.name}
                    onChange={(e) => {
                      setForm({ ...form, name: e.target.value });
                      if (errors.name) setErrors({ ...errors, name: undefined });
                    }}
                    className={`w-full h-11 pl-10 pr-3 rounded-xl bg-[#F8FAFC] focus:bg-white border text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 ${
                      errors.name
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                        : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-blue-500/10'
                    }`}
                  />
                </div>
                {errors.name && (
                  <p className="text-[11px] text-rose-600 mt-0.5">{errors.name}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="user-city"
                  className="block text-xs font-medium text-[#0F172A] mb-1"
                >
                  City
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="user-city"
                    type="text"
                    placeholder="Mumbai"
                    value={form.city}
                    onChange={(e) => {
                      setForm({ ...form, city: e.target.value });
                      if (errors.city) setErrors({ ...errors, city: undefined });
                    }}
                    className={`w-full h-11 pl-10 pr-3 rounded-xl bg-[#F8FAFC] focus:bg-white border text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 ${
                      errors.city
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                        : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-blue-500/10'
                    }`}
                  />
                </div>
                {errors.city && (
                  <p className="text-[11px] text-rose-600 mt-0.5">{errors.city}</p>
                )}
              </div>
            </div>

            {/* Email & Mobile */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="user-email"
                  className="block text-xs font-medium text-[#0F172A] mb-1"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="user-email"
                    type="email"
                    placeholder="priya@example.com"
                    value={form.email}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value });
                      if (errors.email) setErrors({ ...errors, email: undefined });
                    }}
                    className={`w-full h-11 pl-10 pr-3 rounded-xl bg-[#F8FAFC] focus:bg-white border text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 ${
                      errors.email
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                        : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-blue-500/10'
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="text-[11px] text-rose-600 mt-0.5">{errors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="user-mobile"
                  className="block text-xs font-medium text-[#0F172A] mb-1"
                >
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="user-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="9876543210"
                    value={form.mobile}
                    onChange={(e) => {
                      setForm({ ...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) });
                      if (errors.mobile) setErrors({ ...errors, mobile: undefined });
                    }}
                    className={`w-full h-11 pl-10 pr-3 rounded-xl bg-[#F8FAFC] focus:bg-white border text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 ${
                      errors.mobile
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                        : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-blue-500/10'
                    }`}
                  />
                </div>
                {errors.mobile && (
                  <p className="text-[11px] text-rose-600 mt-0.5">{errors.mobile}</p>
                )}
              </div>
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="user-password"
                  className="block text-xs font-medium text-[#0F172A] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="user-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min. 6 chars"
                    value={form.password}
                    onChange={(e) => {
                      setForm({ ...form, password: e.target.value });
                      if (errors.password) setErrors({ ...errors, password: undefined });
                    }}
                    className={`w-full h-11 pl-10 pr-10 rounded-xl bg-[#F8FAFC] focus:bg-white border text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 ${
                      errors.password
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                        : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-blue-500/10'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-[11px] text-rose-600 mt-0.5">{errors.password}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="user-confirm-password"
                  className="block text-xs font-medium text-[#0F172A] mb-1"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="user-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={(e) => {
                      setForm({ ...form, confirmPassword: e.target.value });
                      if (errors.confirmPassword) {
                        setErrors({ ...errors, confirmPassword: undefined });
                      }
                    }}
                    className={`w-full h-11 pl-10 pr-10 rounded-xl bg-[#F8FAFC] focus:bg-white border text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 ${
                      errors.confirmPassword
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                        : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-blue-500/10'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-[11px] text-rose-600 mt-0.5">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            {/* Password Strength Indicator */}
            {form.password && (
              <div className="flex items-center gap-2">
                <div className="flex-1 flex gap-1">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                        passwordStrength.score >= level ? passwordStrength.color : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <span className={`text-[11px] font-semibold ${passwordStrength.textColor}`}>
                  {passwordStrength.label}
                </span>
              </div>
            )}

            {/* Terms & Conditions */}
            <div>
              <label className="flex items-start gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) => {
                    setForm({ ...form, consent: e.target.checked });
                    if (errors.consent) setErrors({ ...errors, consent: undefined });
                  }}
                  className="w-4 h-4 mt-0.5 rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span className="text-xs text-[#64748B] leading-snug">
                  I agree to SingerHire&apos;s{' '}
                  <Link to="/terms" className="text-[#2563EB] font-medium hover:underline">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-[#2563EB] font-medium hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {errors.consent && (
                <p className="text-[11px] text-rose-600 mt-0.5">{errors.consent}</p>
              )}
            </div>

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#3B82F6] hover:from-[#1D4ED8] hover:to-[#2563EB] shadow-lg shadow-blue-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create User Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </AuthSplitLayout>
  );
}
