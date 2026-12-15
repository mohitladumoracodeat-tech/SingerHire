import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Headphones,
  Mic,
  MicVocal,
  Music,
  Radio,
  ShieldCheck,
  Sparkles,
  UserRound,
  Volume2,
  X,
} from 'lucide-react';

const WAVEFORM_HEIGHTS = [
  45, 78, 60, 95, 70, 40, 88, 100, 65, 50, 85, 92, 55, 75, 90, 48, 82, 68, 94, 58,
];

export default function AuthSplitLayout({
  activeTab = 'login', // 'login' | 'register'
  topAction = null,
  topEndAction = null,
  roleModalOpen: controlledRoleModalOpen,
  onRoleModalChange,
  selectedRole = null, // 'user' | 'singer' | null
  onSelectRole,
  children,
}) {
  const navigate = useNavigate();
  const [internalRoleModalOpen, setInternalRoleModalOpen] = useState(false);
  const [selectedRoleCard, setSelectedRoleCard] = useState(selectedRole);

  const isRoleModalOpen =
    typeof controlledRoleModalOpen === 'boolean'
      ? controlledRoleModalOpen
      : internalRoleModalOpen;

  const setRoleModalOpen = (next) => {
    if (onRoleModalChange) {
      onRoleModalChange(next);
    } else {
      setInternalRoleModalOpen(next);
    }
  };

  const isRegisterTabActive = activeTab === 'register' || isRoleModalOpen;

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, []);

  const handleSelectLoginTab = () => {
    setRoleModalOpen(false);
    navigate('/login');
  };

  const handleSelectRegisterTab = () => {
    setSelectedRoleCard(selectedRole);
    setRoleModalOpen(true);
  };

  const handleChooseRole = (role) => {
    setSelectedRoleCard(role);
    setTimeout(() => {
      setRoleModalOpen(false);
      if (onSelectRole) {
        onSelectRole(role);
        return;
      }
      if (role === 'user') {
        navigate('/register?role=user');
      } else {
        navigate('/register/singer');
      }
    }, 150);
  };

  return (
    <div className="h-screen h-dvh max-h-screen max-h-dvh w-full overflow-hidden bg-[#F8FAFC] text-[#0F172A] flex flex-col lg:flex-row font-sans selection:bg-blue-100 selection:text-[#2563EB]">
      <style>{`
        @keyframes floatSlow {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(3deg); }
        }
        @keyframes floatDelayed {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-8px) rotate(-3deg); }
        }
        @keyframes pulseBar {
          0%, 100% { transform: scaleY(0.45); }
          50% { transform: scaleY(1); }
        }
        @keyframes modalFadeScale {
          0% { opacity: 0; transform: scale(0.95) translateY(8px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes stepFadeIn {
          0% { opacity: 0; transform: translateX(8px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        .animate-float-slow {
          animation: floatSlow 6s ease-in-out infinite;
        }
        .animate-float-delayed {
          animation: floatDelayed 7s ease-in-out 1.5s infinite;
        }
        .animate-modal-enter {
          animation: modalFadeScale 0.24s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-step-enter {
          animation: stepFadeIn 0.25s ease-out forwards;
        }
      `}</style>

      {/* LEFT SIDE — BRANDING / VISUAL HERO SECTION */}
      <aside className="relative w-full lg:w-[40%] xl:w-[42%] bg-gradient-to-br from-[#1E40AF] via-[#2563EB] to-[#7C3AED] text-white flex flex-col justify-between p-3.5 sm:p-5 lg:p-7 xl:p-9 overflow-hidden shrink-0">
        {/* Decorative ambient glow orbs */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-6 -right-20 w-80 h-80 rounded-full bg-purple-400/20 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.85) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Top Brand Logo Header */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            to="/"
            aria-label="Go to SingerHire home page"
            className="flex items-center gap-2.5 rounded-xl transition-opacity hover:opacity-90"
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#2563EB] flex items-center justify-center shadow-lg shadow-blue-950/20">
              <MicVocal className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-lg sm:text-xl font-bold tracking-tight block leading-none">
                SingerHire
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-blue-100/80 font-medium">
                Live Talent Studio
              </span>
            </div>
          </Link>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/12 backdrop-blur-md border border-white/20 text-white/95">
            <Radio className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
            Verified Vocal Marketplace
          </span>
        </div>

        {/* Center Hero Copy & Glassmorphic Music Stage Illustration */}
        <div className="relative z-10 my-2 lg:my-auto py-1">
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-medium text-blue-50 mb-3.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Curated Voices for Every Stage &amp; Occasion</span>
          </div>

          <h1 className="text-xl sm:text-3xl xl:text-[2.5rem] font-extrabold tracking-tight leading-[1.13] mb-2 sm:mb-3 text-white">
            Your Stage. Your Sound.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-100 via-white to-purple-200">
              Your Opportunity.
            </span>
          </h1>

          <p className="hidden sm:block text-blue-100/90 text-sm xl:text-base leading-relaxed max-w-lg mb-5 xl:mb-6">
            Discover incredible voices or turn your musical talent into amazing opportunities.
          </p>

          {/* Desktop Decorative Music & Equalizer Glass Card */}
          <div className="hidden lg:block relative max-w-md">
            {/* Floating Music Note Badge 1 */}
            <div className="animate-float-slow absolute -top-4 -right-4 z-20 bg-white/15 backdrop-blur-xl border border-white/25 rounded-2xl p-2.5 shadow-xl">
              <Music className="w-4 h-4 text-white" />
            </div>

            {/* Floating Headphones Badge 2 */}
            <div className="animate-float-delayed absolute -bottom-3.5 -left-3.5 z-20 bg-white/15 backdrop-blur-xl border border-white/25 rounded-xl px-3 py-1.5 shadow-xl flex items-center gap-2">
              <Headphones className="w-3.5 h-3.5 text-purple-200" />
              <span className="text-[11px] font-semibold text-white">Studio Quality Bookings</span>
            </div>

            {/* Main Glassmorphic Stage Card */}
            <div className="bg-white/12 backdrop-blur-xl border border-white/25 rounded-2xl p-4 xl:p-5 shadow-2xl shadow-indigo-950/30">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-white/25 to-white/10 border border-white/30 flex items-center justify-center">
                    <Volume2 className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Featured Vocal Showcase</p>
                    <p className="text-xs text-blue-100/80">
                      Live Acoustic &bull; Jazz &bull; Pop &bull; Classical
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                  Live
                </span>
              </div>

              {/* Animated Waveform Bars */}
              <div className="bg-slate-950/20 rounded-xl p-3 border border-white/10">
                <div className="flex items-end justify-between gap-1.5 h-9 px-1">
                  {WAVEFORM_HEIGHTS.map((height, idx) => (
                    <span
                      key={idx}
                      className="flex-1 rounded-full bg-gradient-to-t from-blue-200/70 to-white"
                      style={{
                        height: `${height}%`,
                        animation: `pulseBar ${1.1 + (idx % 5) * 0.22}s ease-in-out ${
                          idx * 0.08
                        }s infinite`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Trust Indicators */}
        <div className="relative z-10 pt-2.5 sm:pt-3 border-t border-white/15 flex flex-wrap items-center gap-2 sm:gap-3">
          {[
            { label: 'Discover Talent', icon: Sparkles },
            { label: 'Connect', icon: Radio },
            { label: 'Hire', icon: ShieldCheck },
          ].map((item) => {
            const IconComponent = item.icon;
            return (
              <div
                key={item.label}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] sm:text-xs font-medium text-white"
              >
                <IconComponent className="w-3.5 h-3.5 text-blue-200" />
                <span>{item.label}</span>
              </div>
            );
          })}
        </div>
      </aside>

      {/* RIGHT SIDE — AUTHENTICATION WORKSPACE */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center p-2.5 sm:p-4 lg:p-5 xl:p-6 bg-[#F8FAFC] relative overflow-hidden">
        <div className="w-full max-w-3xl max-h-full flex flex-col transition-all duration-300">
          {/* Main Clean White Authentication Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-3xl shadow-xl shadow-slate-200/60 p-4 sm:p-5 lg:p-6 max-h-full flex flex-col overflow-hidden">
            {/* Top Segmented Pill Toggle: [ Login ] [ Register ] */}
            <div className="relative flex justify-center mb-3 sm:mb-4 shrink-0">
              {topAction && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2">
                  {topAction}
                </div>
              )}
              {topEndAction && (
                <div className="absolute right-0 top-1/2 -translate-y-1/2">
                  {topEndAction}
                </div>
              )}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="relative grid grid-cols-2 w-full max-w-[260px] p-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0]"
              >
                {/* Smooth Animated Sliding Pill Indicator */}
                <div
                  aria-hidden="true"
                  className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-white shadow-sm border border-slate-200/80 transition-all duration-300 ease-out ${
                    isRegisterTabActive ? 'left-[calc(50%+2px)]' : 'left-1'
                  }`}
                />

                <button
                  type="button"
                  role="tab"
                  aria-selected={!isRegisterTabActive}
                  onClick={handleSelectLoginTab}
                  className={`relative z-10 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-colors duration-200 cursor-pointer ${
                    !isRegisterTabActive
                      ? 'text-[#2563EB]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Login
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={isRegisterTabActive}
                  onClick={handleSelectRegisterTab}
                  className={`relative z-10 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-colors duration-200 cursor-pointer ${
                    isRegisterTabActive
                      ? 'text-[#7C3AED]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Register
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pr-0.5">
              {typeof children === 'function'
                ? children({ openRoleModal: handleSelectRegisterTab })
                : children}
            </div>
          </div>
        </div>
      </main>

      {/* REGISTER ROLE SELECTION POPUP MODAL */}
      {isRoleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm overflow-y-auto"
        >
          <div className="relative w-full max-w-2xl bg-white border border-[#E2E8F0] rounded-3xl shadow-2xl shadow-slate-900/20 p-5 sm:p-7 animate-modal-enter">
            {/* Top Modal Controls: Back & Close */}
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                onClick={() => {
                  setRoleModalOpen(false);
                  if (activeTab === 'login') setSelectedRoleCard(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Login
              </button>

              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] flex items-center justify-center text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Heading */}
            <div className="text-center max-w-md mx-auto mb-6">
              <h2
                id="role-modal-title"
                className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A]"
              >
                How would you like to join SingerHire?
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1.5">
                Choose your account type to get started.
              </p>
            </div>

            {/* Two Large Selectable Role Cards Side-by-Side on Desktop, Stacked on Mobile */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* CARD 1 — USER (Blue Accent) */}
              <div
                onClick={() => handleChooseRole('user')}
                className={`group relative rounded-2xl p-5 border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-500/10 ${
                  selectedRoleCard === 'user'
                    ? 'border-[#2563EB] bg-blue-50/40 shadow-lg shadow-blue-500/10'
                    : 'border-[#E2E8F0] bg-white hover:border-[#2563EB]/60'
                }`}
              >
                <div>
                  <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform">
                    <UserRound className="w-6 h-6" />
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-[#0F172A] mb-1.5">
                    Join as a User
                  </h3>
                  <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed mb-4">
                    Discover talented singers and hire the perfect voice for your event.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleChooseRole('user');
                  }}
                  className="w-full h-10 rounded-xl font-semibold text-sm text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-all flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  <span>Continue as User</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* CARD 2 — SINGER (Purple Accent) */}
              <div
                onClick={() => handleChooseRole('singer')}
                className={`group relative rounded-2xl p-5 border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl hover:shadow-purple-500/10 ${
                  selectedRoleCard === 'singer'
                    ? 'border-[#7C3AED] bg-purple-50/40 shadow-lg shadow-purple-500/10'
                    : 'border-[#E2E8F0] bg-white hover:border-[#7C3AED]/60'
                }`}
              >
                <div>
                  <div className="w-11 h-11 rounded-2xl bg-purple-50 text-[#7C3AED] border border-purple-100 flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform">
                    <Mic className="w-6 h-6" />
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-[#0F172A] mb-1.5">
                    Join as a Singer
                  </h3>
                  <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed mb-4">
                    Showcase your talent, build your profile, and receive exciting opportunities.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleChooseRole('singer');
                  }}
                  className="w-full h-10 rounded-xl font-semibold text-sm text-white bg-[#7C3AED] hover:bg-[#6D28D9] transition-all flex items-center justify-center gap-2 shadow-md shadow-purple-600/20 cursor-pointer"
                >
                  <span>Continue as Singer</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
