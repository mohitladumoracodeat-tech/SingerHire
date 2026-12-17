import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
} from 'lucide-react';
import AuthSplitLayout, { SoundWaveDivider } from '../../components/auth/AuthSplitLayout';
import { apiRequest } from '../../services/apiClient';

function isValidIdentifier(rawValue) {
  const trimmed = rawValue.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  const digits = trimmed.replace(/\D/g, '');
  const isMobile = /^\d{10}$/.test(digits) && !/[a-zA-Z@]/.test(trimmed);
  return isEmail || isMobile;
}

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    if (loading) return;

    setFieldError('');
    setServerError('');

    const trimmed = identifier.trim();
    if (!trimmed) {
      setFieldError('Please enter your registered email or mobile number.');
      return;
    }
    if (!isValidIdentifier(trimmed)) {
      setFieldError('Enter a valid email address or 10-digit mobile number.');
      return;
    }

    setLoading(true);
    const res = await apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier: trimmed }),
    });
    setLoading(false);

    if (!res.ok) {
      setServerError(
        res.error || 'Unable to process password reset request right now.'
      );
      return;
    }

    setSuccessMessage(
      res.data?.message ||
        'Password reset instructions have been prepared for your registered account.'
    );
  };

  return (
    <AuthSplitLayout
      hideModeToggle
      topAction={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Login
        </Link>
      }
    >
      <div className="animate-step-enter">
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-100 mb-2">
            <KeyRound className="w-3.5 h-3.5 text-[#2563EB]" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              Password Recovery
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A]">
            {successMessage ? 'Check Your Account' : 'Reset Your Password'}
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            {successMessage
              ? 'Your password recovery request was verified by the server.'
              : 'Enter your registered email or 10-digit mobile number to receive reset instructions.'}
          </p>
          <SoundWaveDivider />
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{serverError}</span>
          </div>
        )}

        {!successMessage ? (
          <form onSubmit={handleRequest} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="forgot-identifier"
                className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1"
              >
                Registered Email or Mobile
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="forgot-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="you@example.com or 9876543210"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (fieldError) setFieldError('');
                    if (serverError) setServerError('');
                  }}
                  className={`w-full h-11 pl-10 pr-4 rounded-xl bg-[#F8FAFC] focus:bg-white border text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 ${
                    fieldError
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-blue-500/10'
                  }`}
                />
              </div>
              {fieldError && (
                <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {fieldError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending Reset Instructions...</span>
                </>
              ) : (
                <>
                  <span>Send Reset Instructions</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <p className="text-center text-xs sm:text-sm text-[#64748B] pt-2 border-t border-[#E2E8F0]">
              Remembered your password?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#2563EB] hover:text-[#7C3AED] transition-colors"
              >
                Back to Sign In
              </Link>
            </p>
          </form>
        ) : (
          <div className="text-center space-y-4 py-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#16A34A] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-800"
            >
              {successMessage}
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Verified account: <span className="font-semibold text-[#0F172A]">{identifier}</span>
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <Link
                to="/login"
                className="flex-1 h-11 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2"
              >
                <span>Back to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSuccessMessage('');
                  setIdentifier('');
                }}
                className="h-11 px-4 rounded-xl font-semibold text-xs sm:text-sm text-[#0F172A] bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] transition-colors cursor-pointer"
              >
                Try Another
              </button>
            </div>
          </div>
        )}
      </div>
    </AuthSplitLayout>
  );
}
