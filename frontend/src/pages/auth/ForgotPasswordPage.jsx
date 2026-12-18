import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import AuthSplitLayout, {
  SoundWaveDivider,
} from '../../components/auth/AuthSplitLayout';
import { apiRequest } from '../../services/apiClient';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: request OTP, 2: verify OTP, 3: set password
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [serverError, setServerError] = useState('');
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [remainingAttempts, setRemainingAttempts] = useState(5);
  const [otpInvalidated, setOtpInvalidated] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (step !== 2 || otpSecondsLeft <= 0) return;
    const t = setInterval(() => {
      setOtpSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [step, otpSecondsLeft]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (loading || resendCooldown > 0) return;
    setFieldError('');
    setServerError('');

    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setFieldError('Please enter a valid registered email address.');
      return;
    }

    setLoading(true);
    const res = await apiRequest('/auth/forgot-password/request-otp', {
      method: 'POST',
      body: JSON.stringify({ email: trimmed }),
    });
    setLoading(false);

    if (!res.ok) {
      if (typeof res.data?.remainingSeconds === 'number' && res.data.remainingSeconds > 0) {
        setResendCooldown(res.data.remainingSeconds);
      }
      setServerError(res.error || 'Unable to send verification code.');
      return;
    }

    setEmail(trimmed);
    setOtp('');
    setOtpSecondsLeft(300);
    setResendCooldown(60);
    setRemainingAttempts(5);
    setOtpInvalidated(false);
    setStep(2);
  };

  const handleResendOtp = async () => {
    if (loading || resendCooldown > 0) return;
    setServerError('');
    setLoading(true);
    const res = await apiRequest('/auth/forgot-password/request-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    setLoading(false);
    if (!res.ok) {
      if (typeof res.data?.remainingSeconds === 'number' && res.data.remainingSeconds > 0) {
        setResendCooldown(res.data.remainingSeconds);
      }
      setServerError(res.error || 'Unable to resend verification code.');
      return;
    }
    setOtp('');
    setOtpSecondsLeft(300);
    setResendCooldown(60);
    setRemainingAttempts(5);
    setOtpInvalidated(false);
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (loading || otpInvalidated || otpSecondsLeft <= 0) return;
    setFieldError('');
    setServerError('');

    const code = otp.trim();
    if (!/^\d{6}$/.test(code)) {
      setFieldError('Enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    const res = await apiRequest('/auth/forgot-password/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp: code }),
    });
    setLoading(false);

    if (!res.ok || !res.data?.resetToken) {
      if (typeof res.data?.remainingAttempts === 'number') {
        setRemainingAttempts(res.data.remainingAttempts);
      }
      if (res.data?.code === 'OTP_INVALIDATED' || res.data?.remainingAttempts === 0) {
        setOtpInvalidated(true);
      }
      if (res.data?.code === 'OTP_EXPIRED') {
        setOtpSecondsLeft(0);
      }
      setServerError(res.error || 'Verification code is invalid or expired.');
      return;
    }

    setResetToken(res.data.resetToken);
    setStep(3);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (loading) return;
    setFieldError('');
    setServerError('');

    if (newPassword.length < 6) {
      setFieldError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFieldError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const res = await apiRequest('/auth/forgot-password/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, resetToken, newPassword }),
    });
    setLoading(false);

    if (!res.ok) {
      setServerError(res.error || 'Failed to update password.');
      return;
    }

    navigate('/login', {
      replace: true,
      state: {
        notice:
          res.data?.message ||
          'Password updated successfully. Please sign in with your new password.',
      },
    });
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
              Password Recovery • 0{step}/03
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A]">
            {step === 1
              ? 'Reset Your Password'
              : step === 2
                ? 'Verify Email OTP'
                : 'Set New Password'}
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            {step === 1
              ? 'Enter your registered email address to receive a 6-digit verification code.'
              : step === 2
                ? 'Enter the 6-digit verification code sent to your email.'
                : 'Choose a strong new password for your SingerHire account.'}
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

        {step === 1 && (
          <form onSubmit={handleRequestOtp} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1"
              >
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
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
              disabled={loading || resendCooldown > 0}
              className="w-full h-11 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] shadow-lg shadow-blue-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending Verification Code...</span>
                </>
              ) : resendCooldown > 0 ? (
                <span>Please wait {resendCooldown}s</span>
              ) : (
                <>
                  <span>Send OTP</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
            <div
              role="status"
              className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-800 space-y-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium">
                <span>
                  {otpSecondsLeft > 0
                    ? `OTP expires in 5 minutes (${String(Math.floor(otpSecondsLeft / 60)).padStart(2, '0')}:${String(otpSecondsLeft % 60).padStart(2, '0')})`
                    : 'OTP expired. Please request a new OTP.'}
                </span>
                <span className={remainingAttempts <= 1 ? 'text-rose-700 font-semibold' : ''}>
                  {otpInvalidated
                    ? 'OTP invalidated. Request a new OTP.'
                    : `${remainingAttempts} ${remainingAttempts === 1 ? 'attempt' : 'attempts'} remaining`}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="forgot-otp"
                className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1"
              >
                6-Digit Verification Code
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="forgot-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (fieldError) setFieldError('');
                    if (serverError) setServerError('');
                  }}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F8FAFC] focus:bg-white border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-4 focus:ring-blue-500/10 font-mono text-sm tracking-[0.25em] text-[#0F172A] transition-all focus:outline-none"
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
              disabled={loading || otpInvalidated || otpSecondsLeft <= 0}
              className="w-full h-11 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] shadow-lg shadow-blue-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <>
                  <span>Verify OTP</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-xs text-[#64748B] pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="hover:text-[#0F172A] cursor-pointer"
              >
                Change Email
              </button>
              <button
                type="button"
                disabled={loading || resendCooldown > 0}
                onClick={handleResendOtp}
                className="font-semibold text-[#2563EB] hover:text-[#7C3AED] disabled:opacity-50 cursor-pointer"
              >
                {resendCooldown > 0 ? `Resend OTP (${resendCooldown}s)` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleResetPassword} noValidate className="space-y-3.5">
            <div>
              <label
                htmlFor="forgot-new-password"
                className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1"
              >
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="forgot-new-password"
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (fieldError) setFieldError('');
                    if (serverError) setServerError('');
                  }}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F8FAFC] focus:bg-white border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-4 focus:ring-blue-500/10 text-sm text-[#0F172A] transition-all focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="forgot-confirm-password"
                className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="forgot-confirm-password"
                  type="password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldError) setFieldError('');
                    if (serverError) setServerError('');
                  }}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F8FAFC] focus:bg-white border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-4 focus:ring-blue-500/10 text-sm text-[#0F172A] transition-all focus:outline-none"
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
              disabled={loading || otpInvalidated || otpSecondsLeft <= 0}
              className="w-full h-11 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] shadow-lg shadow-blue-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <span>Update Password</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </AuthSplitLayout>
  );
}
