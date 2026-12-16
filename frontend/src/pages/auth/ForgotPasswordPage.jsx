import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
} from 'lucide-react';
import AuthSplitLayout, { SoundWaveDivider } from '../../components/auth/AuthSplitLayout';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1); // 1: request, 2: reset, 3: done
  const [identifier, setIdentifier] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleRequest = (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim()) {
      setError('Please enter your registered email or mobile number.');
      return;
    }
    setStep(2);
  };

  const handleReset = (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setStep(3);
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
            {step === 3 ? 'Password Updated' : 'Reset Your Password'}
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            {step === 1
              ? 'Simulated demo recovery — no real email or SMS is dispatched.'
              : step === 2
                ? 'Choose a new password for this demo session.'
                : 'Your simulated demo reset is complete.'}
          </p>
          <SoundWaveDivider />
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {step === 1 && (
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
                  placeholder="you@example.com or 9876543210"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError('');
                  }}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F8FAFC] focus:bg-white border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-4 focus:ring-blue-500/10 text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Continue to Demo Reset</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleReset} noValidate className="space-y-3.5">
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-800">
              <span className="font-semibold">Demo Reset Ready:</span> No real SMS/email was sent for{' '}
              <span className="font-mono font-semibold">{identifier}</span>. Set a new demo password below.
            </div>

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
                    if (error) setError('');
                  }}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F8FAFC] focus:bg-white border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-4 focus:ring-blue-500/10 text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none"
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
                    if (error) setError('');
                  }}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F8FAFC] focus:bg-white border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-4 focus:ring-blue-500/10 text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Update Password</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {step === 3 && (
          <div className="text-center space-y-4 py-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#16A34A] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
              Your simulated demo password reset for <span className="font-semibold text-[#0F172A]">{identifier}</span> is complete. You can return to Sign In with your active account credentials.
            </p>
            <Link
              to="/login"
              className="w-full h-11 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2"
            >
              <span>Back to Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </AuthSplitLayout>
  );
}
