import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Headphones,
  Mic,
  Music,
  X,
} from 'lucide-react';

const EQUALIZER_BARS = [
  { height: 'h-6', color: 'bg-[#2563EB]', delay: '0.1s' },
  { height: 'h-10', color: 'bg-[#2563EB]', delay: '0.3s' },
  { height: 'h-8', color: 'bg-[#7C3AED]', delay: '0.5s' },
  { height: 'h-11', color: 'bg-[#A78BFA]', delay: '0.2s' },
  { height: 'h-5', color: 'bg-[#2563EB]', delay: '0.6s' },
  { height: 'h-9', color: 'bg-[#7C3AED]', delay: '0.4s' },
  { height: 'h-12', color: 'bg-[#A78BFA]', delay: '0.15s' },
  { height: 'h-7', color: 'bg-[#2563EB]', delay: '0.55s' },
  { height: 'h-10', color: 'bg-[#7C3AED]', delay: '0.25s' },
  { height: 'h-6', color: 'bg-[#A78BFA]', delay: '0.7s' },
  { height: 'h-11', color: 'bg-[#2563EB]', delay: '0.35s' },
  { height: 'h-8', color: 'bg-[#7C3AED]', delay: '0.45s' },
  { height: 'h-9', color: 'bg-[#A78BFA]', delay: '0.05s' },
  { height: 'h-5', color: 'bg-[#2563EB]', delay: '0.65s' },
  { height: 'h-10', color: 'bg-[#7C3AED]', delay: '0.2s' },
  { height: 'h-7', color: 'bg-[#A78BFA]', delay: '0.5s' },
  { height: 'h-12', color: 'bg-[#2563EB]', delay: '0.3s' },
  { height: 'h-8', color: 'bg-[#7C3AED]', delay: '0.1s' },
  { height: 'h-6', color: 'bg-[#A78BFA]', delay: '0.4s' },
  { height: 'h-9', color: 'bg-[#2563EB]', delay: '0.6s' },
];

export function SoundWaveDivider() {
  return (
    <div className="w-full h-3 flex items-center gap-2 my-3" aria-hidden="true">
      <div className="h-px flex-1 bg-[#E2E8F0]" />
      <svg className="w-16 h-3 text-[#2563EB]/45 shrink-0" viewBox="0 0 64 12" fill="none">
        <path d="M0,6 Q8,0 16,6 T32,6 T48,6 T64,6" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <div className="h-px flex-1 bg-[#E2E8F0]" />
    </div>
  );
}

export default function AuthSplitLayout({
  activeTab = 'login', // 'login' | 'register'
  registrationCard = false,
  hideModeToggle = false,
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
    }, 140);
  };

  return (
    <div className="relative min-h-screen min-h-dvh lg:h-screen lg:h-dvh lg:max-h-screen lg:max-h-dvh w-full overflow-x-hidden overflow-y-auto lg:overflow-hidden bg-gradient-to-br from-[#080B18] via-[#111426] to-[#080B18] text-white flex flex-col lg:flex-row font-sans selection:bg-[#2563EB]/30 selection:text-white">
      <style>{`
        @keyframes waveFlowSlow {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes waveFlowMid {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }
        @keyframes eqPulse {
          0%, 100% { transform: scaleY(0.35); opacity: 0.55; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes floatNote {
          0%, 100% { transform: translateY(0px); opacity: 0.35; }
          50% { transform: translateY(-12px); opacity: 0.78; }
        }
        @keyframes ringPulse {
          0%, 100% { transform: scale(0.96); opacity: 0.25; }
          50% { transform: scale(1.04); opacity: 0.5; }
        }
        @keyframes modalFadeScale {
          0% { opacity: 0; transform: scale(0.96) translateY(8px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes stepFadeIn {
          0% { opacity: 0; transform: translateX(8px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        .animate-wave-slow { animation: waveFlowSlow 18s linear infinite; }
        .animate-wave-mid { animation: waveFlowMid 12s linear infinite; }
        .animate-eq { transform-origin: bottom; animation: eqPulse 1.4s ease-in-out infinite; }
        .animate-float { animation: floatNote 6s ease-in-out infinite; }
        .animate-ring { transform-box: fill-box; transform-origin: center; animation: ringPulse 7s ease-in-out infinite; }
        .animate-modal-enter { animation: modalFadeScale 0.22s cubic-bezier(0.2, 0, 0, 1) forwards; }
        .animate-step-enter { animation: stepFadeIn 0.22s ease-out forwards; }
        @media (prefers-reduced-motion: reduce) {
          .animate-wave-slow, .animate-wave-mid, .animate-eq, .animate-float, .animate-ring, .animate-modal-enter, .animate-step-enter {
            animation: none !important;
          }
        }
      `}</style>

      {/* FULL-SCREEN STUDIO LIGHTING & LAYERED AUDIO WAVEFORM BACKGROUND */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Soft Studio Light Glows */}
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-[#2563EB]/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-[32rem] h-[32rem] rounded-full bg-[#7C3AED]/20 blur-3xl" />
        <div className="absolute top-1/4 -right-24 w-80 h-80 rounded-full bg-[#A78BFA]/15 blur-3xl" />

        {/* Abstract Circular Sound Visualization Rings */}
        <svg
          className="hidden md:block absolute -left-20 top-1/2 -translate-y-1/2 w-[540px] h-[540px] opacity-30"
          viewBox="0 0 400 400"
          fill="none"
        >
          <circle
            className="animate-ring"
            cx="200"
            cy="200"
            r="90"
            stroke="#2563EB"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <circle
            className="animate-ring"
            style={{ animationDelay: '1.5s' }}
            cx="200"
            cy="200"
            r="135"
            stroke="#7C3AED"
            strokeWidth="1"
          />
          <circle
            className="animate-ring"
            style={{ animationDelay: '3s' }}
            cx="200"
            cy="200"
            r="180"
            stroke="#A78BFA"
            strokeWidth="0.75"
            strokeDasharray="2 8"
          />
        </svg>

        {/* Layer 1: Large Soft Background Waveform Ribbon */}
        <svg
          className="absolute bottom-0 left-0 w-[200%] h-64 sm:h-72 opacity-25 animate-wave-slow"
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="authBgWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.5" />
              <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.5" />
            </linearGradient>
          </defs>
          <path
            d="M0,192 C180,110 360,270 540,192 C720,110 900,270 1080,192 C1260,110 1350,240 1440,192 L1440,320 L0,320 Z"
            fill="url(#authBgWaveGrad)"
          />
        </svg>

        {/* Layer 2: Medium Glowing Waveform Ribbon */}
        <svg
          className="absolute bottom-10 left-0 w-[200%] h-40 sm:h-48 opacity-45 animate-wave-mid"
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="authMidWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="50%" stopColor="#A78BFA" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          <path
            d="M0,100 C160,30 320,170 480,100 C640,30 800,170 960,100 C1120,30 1280,170 1440,100"
            stroke="url(#authMidWaveGrad)"
            strokeWidth="2.5"
          />
          <path
            d="M0,120 C180,55 340,185 520,120 C700,55 860,185 1040,120 C1220,55 1340,165 1440,120"
            stroke="#A78BFA"
            strokeOpacity="0.4"
            strokeWidth="1.25"
          />
        </svg>

        {/* Layer 3: Foreground Fine Frequency Line */}
        <svg
          className="hidden sm:block absolute top-1/3 left-0 w-full h-24 opacity-25"
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M0,50 Q180,10 360,50 T720,50 T1080,50 T1440,50"
            stroke="#A78BFA"
            strokeWidth="1"
          />
        </svg>

        {/* Floating Subtle Music Notes & Sound Particles */}
        <Music
          className="hidden lg:block w-5 h-5 absolute top-24 left-1/3 text-[#A78BFA] animate-float"
          style={{ animationDelay: '0s' }}
        />
        <AudioLines
          className="hidden lg:block w-6 h-6 absolute bottom-44 left-1/4 text-[#2563EB] animate-float"
          style={{ animationDelay: '2s' }}
        />
      </div>

      {/* LEFT SIDE — MUSIC EXPERIENCE STORYTELLING */}
      <aside className="relative z-10 w-full lg:w-1/2 flex flex-col justify-between px-4 pt-4 pb-2 sm:px-6 sm:pt-5 sm:pb-3 lg:p-8 xl:p-11 shrink-0">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#7C3AED] flex items-center justify-center shadow-lg shadow-[#2563EB]/30">
              <Mic className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-display text-lg sm:text-xl font-bold tracking-tight block leading-none text-white">
                SingerHire
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A78BFA]">
                Enter the World of Music
              </span>
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111426] border border-[#A78BFA]/25 font-mono text-[11px] text-[#E0E1F5]">
            <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
            STUDIO ACCESS
          </span>
        </div>

        {/* Center Hero Copy & Animated Equalizer Visualizer */}
        <div className="mt-2.5 mb-1 lg:my-auto py-0.5 lg:py-1 space-y-3 lg:space-y-4">
          <div className="space-y-1.5 lg:space-y-2.5 max-w-xl">
            <h1 className="font-display text-lg sm:text-2xl lg:text-3xl xl:text-[2.75rem] font-bold tracking-tight leading-[1.15] text-white">
              Your Voice. Your Stage.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#60A5FA] via-[#A78BFA] to-[#C4B5FD]">
                Your Journey.
              </span>
            </h1>
            <p className="hidden md:block text-xs lg:text-sm xl:text-base text-[#CBD5E1] leading-relaxed max-w-lg">
              Discover live performance opportunities, connect directly with event
              organizers and studios, and showcase your vocal craft to the world.
            </p>
          </div>

          {/* Animated Equalizer & Live Acoustic Signal Card */}
          <div className="hidden lg:flex flex-col gap-2.5 p-4 rounded-2xl bg-[#111426]/80 backdrop-blur-md border border-[#A78BFA]/20 max-w-lg shadow-xl">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-[#A78BFA] uppercase tracking-wider">
                Live Acoustic Signal &bull; 44.1 kHz
              </span>
              <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                03:42
              </span>
            </div>
            <div className="flex items-end gap-1.5 h-12 pt-1" aria-hidden="true">
              {EQUALIZER_BARS.map((bar, idx) => (
                <span
                  key={idx}
                  className={`flex-1 ${bar.height} rounded-full ${bar.color} animate-eq`}
                  style={{ animationDelay: bar.delay }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Music Trust Indicators */}
        <div className="hidden lg:grid grid-cols-3 gap-4 pt-3 border-t border-white/10 max-w-lg">
          <div>
            <p className="font-display text-lg xl:text-xl font-bold text-white tabular-nums">
              18,400+
            </p>
            <p className="text-xs text-[#94A3B8]">Verified Vocalists</p>
          </div>
          <div>
            <p className="font-display text-lg xl:text-xl font-bold text-white tabular-nums">
              2,150+
            </p>
            <p className="text-xs text-[#94A3B8]">Stages &amp; Studios</p>
          </div>
          <div>
            <p className="font-display text-lg xl:text-xl font-bold text-[#A78BFA] tabular-nums">
              98.4%
            </p>
            <p className="text-xs text-[#94A3B8]">Audition Match Rate</p>
          </div>
        </div>
      </aside>

      {/* RIGHT SIDE — CRISP ELEVATED AUTHENTICATION SURFACE */}
      <main className="relative z-10 flex-1 lg:w-1/2 lg:min-h-0 flex flex-col items-center justify-start lg:justify-center px-3 pt-2 pb-5 sm:px-6 sm:pt-3 sm:pb-6 lg:p-6 xl:p-8 lg:overflow-hidden">
        <div
          className={`w-full max-w-xl lg:max-h-full flex flex-col transition-all duration-300 ${
            registrationCard ? 'lg:max-w-2xl lg:h-[540px]' : ''
          }`}
        >
          <div
            className={`bg-white text-[#080B18] border border-white/20 rounded-2xl sm:rounded-3xl shadow-2xl shadow-[#080B18]/50 p-3.5 sm:p-6 lg:max-h-full flex flex-col lg:overflow-hidden ${
              registrationCard ? 'lg:h-full' : ''
            }`}
          >
            {/* Top Navigation / Mode Switcher */}
            {(!hideModeToggle || topAction || topEndAction) && (
              <div className="flex flex-col sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 mb-3 shrink-0">
                {(topAction || topEndAction) ? (
                  <div className="w-full flex items-center justify-between gap-2 sm:contents">
                    <div className="sm:justify-self-start min-w-0">
                      {topAction || null}
                    </div>
                    <div className="sm:justify-self-end sm:order-3 min-w-0">
                      {topEndAction || null}
                    </div>
                  </div>
                ) : null}

                {!hideModeToggle && (
                  <div
                    role="tablist"
                    aria-label="Authentication mode"
                    className={`relative grid grid-cols-2 w-full max-w-[230px] sm:w-[210px] p-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] sm:order-2 sm:justify-self-center ${
                      !(topAction || topEndAction) ? 'sm:col-start-2' : ''
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-white shadow-sm border border-slate-200/80 transition-all duration-300 ease-out ${
                        isRegisterTabActive ? 'right-1' : 'left-1'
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
                          : 'text-[#64748B] hover:text-[#080B18]'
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
                          : 'text-[#64748B] hover:text-[#080B18]'
                      }`}
                    >
                      Register
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 lg:min-h-0 lg:overflow-y-auto overflow-x-hidden pr-0.5">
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
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center py-6 px-3 sm:p-4 bg-[#080B18]/70 backdrop-blur-md overflow-y-auto"
        >
          <div className="relative w-full max-w-2xl my-auto bg-white text-[#080B18] border border-[#E2E8F0] rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-8 animate-modal-enter">
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                onClick={() => {
                  setRoleModalOpen(false);
                  if (activeTab === 'login') setSelectedRoleCard(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#080B18] px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Login
              </button>

              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-semibold text-[#434655]">
                <AudioLines className="w-3.5 h-3.5 text-[#7C3AED]" />
                Choose Your Stage Role
              </span>

              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] flex items-center justify-center text-[#64748B] hover:text-[#080B18] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center max-w-md mx-auto mb-6">
              <h2
                id="role-modal-title"
                className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#080B18]"
              >
                How would you like to join SingerHire?
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1.5">
                Select whether you are booking vocalists for events or performing on stage.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* CARD 1 — USER */}
              <div
                onClick={() => handleChooseRole('user')}
                className={`group rounded-2xl p-5 border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-lg ${
                  selectedRoleCard === 'user'
                    ? 'border-[#2563EB] bg-[#EFF6FF]/60'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#2563EB]/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                      <Headphones className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[11px] font-semibold">
                      Event Host / Client
                    </span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#080B18] mb-1.5">
                    Join as a User
                  </h3>
                  <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed mb-4">
                    Discover talented singers, listen to live reels, and hire the perfect voice for your event.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleChooseRole('user');
                  }}
                  className="w-full h-10 rounded-xl font-semibold text-sm text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue as User</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* CARD 2 — SINGER */}
              <div
                onClick={() => handleChooseRole('singer')}
                className={`group rounded-2xl p-5 border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-lg ${
                  selectedRoleCard === 'singer'
                    ? 'border-[#7C3AED] bg-[#F5F3FF]/60'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#7C3AED]/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[#F5F3FF] text-[#7C3AED] flex items-center justify-center">
                      <Mic className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F5F3FF] text-[#7C3AED] text-[11px] font-semibold">
                      Vocalist / Artist
                    </span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#080B18] mb-1.5">
                    Join as a Singer
                  </h3>
                  <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed mb-4">
                    Showcase your vocal portfolio, set your packages, and receive direct booking enquiries.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleChooseRole('singer');
                  }}
                  className="w-full h-10 rounded-xl font-semibold text-sm text-white bg-[#7C3AED] hover:bg-[#6D28D9] transition-colors flex items-center justify-center gap-2 cursor-pointer"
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
