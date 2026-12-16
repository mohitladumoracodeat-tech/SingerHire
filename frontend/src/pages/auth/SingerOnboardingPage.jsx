import { Fragment, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  IndianRupee,
  Link as LinkIcon,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Mic,
  Music,
  Phone,
  Sliders,
  User,
} from 'lucide-react';
import AuthSplitLayout, { SoundWaveDivider } from '../../components/auth/AuthSplitLayout';
import { evaluatePasswordStrength } from '../../utils/passwordStrength';
import { Badge } from '../../components/common';
import { useAuth } from '../../context/AuthContext';

const GENRE_OPTIONS = [
  'Playback',
  'Bollywood',
  'Sufi',
  'Ghazal',
  'Classical',
  'Folk',
  'Devotional',
  'Indie Pop',
  'Live Band',
  'Pop',
  'Jazz',
  'Acoustic',
  'Rock',
  'Soul',
];

const PERFORMANCE_TYPES = ['Solo', 'Duo', 'Band'];

const EVENT_TYPE_OPTIONS = [
  'Wedding',
  'Corporate',
  'Concert',
  'Private Party',
  'Cultural',
];

const AVAILABILITY_DAYS = [
  'Weekdays',
  'Friday Nights',
  'Saturdays',
  'Sundays',
  'Private Bookings Anytime',
];

const SINGER_STEPS = [
  { id: 1, title: 'Account' },
  { id: 2, title: 'Vocals' },
  { id: 3, title: 'Location' },
  { id: 4, title: 'Pricing' },
  { id: 5, title: 'Portfolio' },
  { id: 6, title: 'Review' },
];

export default function SingerOnboardingPage() {
  const [step, setStep] = useState(1);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    // Step 1: Account
    fullName: '',
    stageName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    // Step 2: Vocals
    performanceType: 'Solo',
    experienceYears: '3',
    genres: ['Playback', 'Bollywood'],
    languagesText: 'Hindi, English',
    // Step 3: Location
    city: '',
    stateRegion: '',
    willingToTravel: 'Within 100 km',
    availability: ['Friday Nights', 'Saturdays'],
    // Step 4: Pricing
    startingPrice: '25000',
    pricingUnit: 'Per Event',
    eventTypes: ['Wedding', 'Corporate'],
    hasSoundEquipment: true,
    serviceDescription: '',
    // Step 5: Portfolio
    bio: '',
    demoTitle: '',
    socialLink: '',
    spotifyOrSoundcloudUrl: '',
    // Step 6: Review
    consent: false,
  });

  const { registerSinger } = useAuth();
  const navigate = useNavigate();

  const validateStep = (targetStep) => {
    const next = {};
    if (targetStep === 1) {
      if (!form.fullName.trim()) next.fullName = 'Full legal name is required.';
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
    } else if (targetStep === 2) {
      if (form.genres.length === 0) {
        next.genres = 'Select at least one musical genre.';
      }
      const parsedLangs = form.languagesText
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean);
      if (parsedLangs.length === 0) {
        next.languagesText = 'Enter at least one performance language.';
      }
    } else if (targetStep === 3) {
      if (!form.city.trim()) next.city = 'City is required.';
      if (!form.stateRegion.trim()) next.stateRegion = 'State or region is required.';
      if (form.availability.length === 0) {
        next.availability = 'Select at least one availability window.';
      }
    } else if (targetStep === 4) {
      if (!form.startingPrice || Number(form.startingPrice) <= 0) {
        next.startingPrice = 'Please enter a valid starting rate.';
      }
      if (form.eventTypes.length === 0) {
        next.eventTypes = 'Select at least one event type.';
      }
    } else if (targetStep === 5) {
      if (!form.bio.trim() || form.bio.trim().length < 20) {
        next.bio = 'Write a brief artist bio (at least 20 characters).';
      }
    } else if (targetStep === 6) {
      if (!form.consent) {
        next.consent = 'Please confirm the SingerHire Artist Agreement & Terms.';
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNext = () => {
    setServerError('');
    if (validateStep(step)) {
      setStep((prev) => Math.min(6, prev + 1));
    }
  };

  const handleBack = () => {
    setErrors({});
    setServerError('');
    if (step === 1) {
      setRoleModalOpen(true);
    } else {
      setStep((prev) => Math.max(1, prev - 1));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !validateStep(6)) return;

    setServerError('');
    const parsedLanguages = form.languagesText
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean);

    const payload = {
      fullName: form.fullName,
      stageName: form.stageName.trim() || form.fullName.trim(),
      email: form.email,
      mobile: form.mobile.replace(/\D/g, ''),
      password: form.password,
      city: form.city,
      primaryGenre: form.genres[0] || 'Playback',
      additionalGenres: form.genres.slice(1),
      languages: parsedLanguages,
      performanceType: form.performanceType,
      experienceYears: Number(form.experienceYears || 0) || 0,
      bio: form.bio,
      location: `${form.stateRegion.trim()} (${form.willingToTravel})`,
      socialLink: form.socialLink.trim() || form.spotifyOrSoundcloudUrl.trim(),
      eventTypes: form.eventTypes,
      startingPrice: Number(form.startingPrice || 0) || 0,
      pricingUnit: form.pricingUnit,
      serviceDescription: [
        form.serviceDescription.trim(),
        form.hasSoundEquipment ? 'Includes Portable PA & Microphone Setup' : '',
        form.demoTitle.trim() ? `Featured Demo: ${form.demoTitle.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | '),
    };

    setLoading(true);
    const res = await registerSinger(payload);
    setLoading(false);

    if (!res.ok) {
      setServerError(res.error || 'Singer registration failed.');
      return;
    }

    navigate('/singer/dashboard', { replace: true });
  };

  const toggleListValue = (field, value) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      const updated = exists
        ? prev[field].filter((item) => item !== value)
        : [...prev[field], value];
      return { ...prev, [field]: updated };
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSelectRole = (chosenRole) => {
    if (chosenRole === 'user') {
      navigate('/register?role=user');
    } else {
      setRoleModalOpen(false);
    }
  };

  const passwordStrength = evaluatePasswordStrength(form.password);
  const parsedLanguages = form.languagesText
    .split(',')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <AuthSplitLayout
      activeTab="register"
      registrationCard
      topAction={
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-semibold text-[#64748B] hover:text-[#0F172A] px-2 sm:px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {step === 1 ? 'Change Role' : 'Previous Step'}
        </button>
      }
      topEndAction={
        <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-full font-mono text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.08em] sm:tracking-[0.12em] bg-purple-50 text-[#7C3AED] border border-purple-100 whitespace-nowrap shrink-0">
          <Mic className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          Singer Studio • 0{step}/06
        </span>
      }
      roleModalOpen={roleModalOpen}
      onRoleModalChange={setRoleModalOpen}
      selectedRole="singer"
      onSelectRole={handleSelectRole}
    >
      <div className="animate-step-enter">
        {/* 6-Step Visual Progress Stepper */}
        <div className="mb-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-2 sm:p-2.5">
          <div className="flex items-center justify-between relative">
            {SINGER_STEPS.map((s, index) => {
              const isCompleted = step > s.id;
              const isCurrent = step === s.id;

              return (
                <Fragment key={s.id}>
                  <div className="flex flex-col items-center relative z-10">
                    <div
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                        isCompleted
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : isCurrent
                            ? 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white shadow-md shadow-purple-500/25 ring-4 ring-purple-100'
                            : 'bg-white text-[#64748B] border border-[#E2E8F0]'
                      }`}
                    >
                      {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.id}
                    </div>
                    <span
                      className={`hidden sm:block font-mono text-[10px] font-semibold mt-1 ${
                        isCurrent
                          ? 'text-[#7C3AED]'
                          : isCompleted
                            ? 'text-[#0F172A]'
                            : 'text-[#64748B]'
                      }`}
                    >
                      {s.title}
                    </span>
                  </div>

                  {index < SINGER_STEPS.length - 1 && (
                    <div className="flex-1 h-[2px] mx-1 sm:mx-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          step > s.id
                            ? 'w-full bg-gradient-to-r from-emerald-500 to-[#7C3AED]'
                            : 'w-0'
                        }`}
                      />
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>
        </div>

        <SoundWaveDivider />

        {serverError && (
          <div
            role="alert"
            className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* STEP 1: ACCOUNT */}
          {step === 1 && (
            <div className="animate-step-enter space-y-3">
              <div className="mb-2">
                <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                  Artist Account Basics
                </h2>
                <p className="text-xs text-[#64748B]">
                  Set up your SingerHire artist credentials to manage bookings.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Full Legal Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Rohan Verma"
                      value={form.fullName}
                      onChange={(e) => {
                        setForm({ ...form, fullName: e.target.value });
                        if (errors.fullName) setErrors({ ...errors, fullName: undefined });
                      }}
                      className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                    />
                  </div>
                  {errors.fullName && (
                    <p className="text-[11px] text-rose-600 mt-0.5">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Stage / Artist Name
                  </label>
                  <div className="relative">
                    <Mic className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Rohan V (Optional)"
                      value={form.stageName}
                      onChange={(e) => setForm({ ...form, stageName: e.target.value })}
                      className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      placeholder="rohan@music.com"
                      value={form.email}
                      onChange={(e) => {
                        setForm({ ...form, email: e.target.value });
                        if (errors.email) setErrors({ ...errors, email: undefined });
                      }}
                      className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                    />
                  </div>
                  {errors.email && (
                    <p className="text-[11px] text-rose-600 mt-0.5">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Mobile Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      placeholder="9876543210"
                      value={form.mobile}
                      onChange={(e) => {
                        setForm({ ...form, mobile: e.target.value });
                        if (errors.mobile) setErrors({ ...errors, mobile: undefined });
                      }}
                      className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                    />
                  </div>
                  {errors.mobile && (
                    <p className="text-[11px] text-rose-600 mt-0.5">{errors.mobile}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Min. 6 characters"
                      value={form.password}
                      onChange={(e) => {
                        setForm({ ...form, password: e.target.value });
                        if (errors.password) setErrors({ ...errors, password: undefined });
                      }}
                      className="w-full h-10 pl-10 pr-10 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {form.password && (
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 flex gap-1">
                        {[1, 2, 3, 4].map((lvl) => (
                          <span
                            key={lvl}
                            className={`h-1 flex-1 rounded-full ${
                              passwordStrength.score >= lvl
                                ? passwordStrength.color
                                : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <span className={`text-[10px] font-semibold ${passwordStrength.textColor}`}>
                        {passwordStrength.label}
                      </span>
                    </div>
                  )}
                  {errors.password && (
                    <p className="text-[11px] text-rose-600 mt-0.5">{errors.password}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Repeat password"
                      value={form.confirmPassword}
                      onChange={(e) => {
                        setForm({ ...form, confirmPassword: e.target.value });
                        if (errors.confirmPassword) {
                          setErrors({ ...errors, confirmPassword: undefined });
                        }
                      }}
                      className="w-full h-10 pl-10 pr-10 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((p) => !p)}
                      aria-label={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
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
            </div>
          )}

          {/* STEP 2: VOCALS */}
          {step === 2 && (
            <div className="animate-step-enter space-y-3.5">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                  Vocal Profile &amp; Genres
                </h2>
                <p className="text-xs text-[#64748B]">
                  Help event organizers find your signature sound and musical range.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Performance Type
                  </label>
                  <select
                    value={form.performanceType}
                    onChange={(e) => setForm({ ...form, performanceType: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                  >
                    {PERFORMANCE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Years of Live Experience
                  </label>
                  <div className="relative">
                    <Award className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={form.experienceYears}
                      onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                      className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-[#0F172A]">
                    Select Your Genres * (First selected is primary)
                  </label>
                  <span className="text-[11px] text-[#64748B]">
                    {form.genres.length} selected
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {GENRE_OPTIONS.map((genre) => {
                    const active = form.genres.includes(genre);
                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => toggleListValue('genres', genre)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1 ${
                          active
                            ? 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white border-transparent shadow-sm'
                            : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:border-[#7C3AED]/50 hover:bg-purple-50/40'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        <span>{genre}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.genres && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.genres}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  Performance Languages * (comma-separated)
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="e.g., Hindi, English, Punjabi, Urdu"
                    value={form.languagesText}
                    onChange={(e) => {
                      setForm({ ...form, languagesText: e.target.value });
                      if (errors.languagesText) {
                        setErrors({ ...errors, languagesText: undefined });
                      }
                    }}
                    className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                  />
                </div>
                {errors.languagesText && (
                  <p className="text-[11px] text-rose-600 mt-0.5">{errors.languagesText}</p>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: LOCATION */}
          {step === 3 && (
            <div className="animate-step-enter space-y-3">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                  Location &amp; Availability
                </h2>
                <p className="text-xs text-[#64748B]">
                  Let clients know where you&apos;re based and when you&apos;re ready to perform.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    City *
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Mumbai / Delhi"
                      value={form.city}
                      onChange={(e) => {
                        setForm({ ...form, city: e.target.value });
                        if (errors.city) setErrors({ ...errors, city: undefined });
                      }}
                      className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                    />
                  </div>
                  {errors.city && (
                    <p className="text-[11px] text-rose-600 mt-0.5">{errors.city}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    State / Region *
                  </label>
                  <input
                    type="text"
                    placeholder="Maharashtra / NCR"
                    value={form.stateRegion}
                    onChange={(e) => {
                      setForm({ ...form, stateRegion: e.target.value });
                      if (errors.stateRegion) setErrors({ ...errors, stateRegion: undefined });
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                  />
                  {errors.stateRegion && (
                    <p className="text-[11px] text-rose-600 mt-0.5">{errors.stateRegion}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Travel Willingness
                  </label>
                  <select
                    value={form.willingToTravel}
                    onChange={(e) => setForm({ ...form, willingToTravel: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                  >
                    <option value="Local City Only">Local City Only</option>
                    <option value="Within 100 km">Within 100 km / Regional</option>
                    <option value="Nationwide Tours">Nationwide (Travel Covered)</option>
                    <option value="International Bookings">International Bookings</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1.5">
                  Preferred Booking Days *
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABILITY_DAYS.map((slot) => {
                    const selected = form.availability.includes(slot);
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleListValue('availability', slot)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                          selected
                            ? 'bg-blue-50 text-[#2563EB] border-[#2563EB]'
                            : 'bg-white text-[#64748B] border-[#E2E8F0] hover:border-slate-300'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{slot}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.availability && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.availability}</p>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: PRICING */}
          {step === 4 && (
            <div className="animate-step-enter space-y-3">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                  Performance Pricing &amp; Gear
                </h2>
                <p className="text-xs text-[#64748B]">
                  Set transparent starting rates so organizers can book you confidently.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Starting Rate (₹) *
                  </label>
                  <div className="relative">
                    <IndianRupee className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min="1"
                      placeholder="25000"
                      value={form.startingPrice}
                      onChange={(e) => {
                        setForm({ ...form, startingPrice: e.target.value });
                        if (errors.startingPrice) {
                          setErrors({ ...errors, startingPrice: undefined });
                        }
                      }}
                      className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                    />
                  </div>
                  {errors.startingPrice && (
                    <p className="text-[11px] text-rose-600 mt-0.5">{errors.startingPrice}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Billing Structure
                  </label>
                  <select
                    value={form.pricingUnit}
                    onChange={(e) => setForm({ ...form, pricingUnit: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                  >
                    <option value="Per Event">Per Event</option>
                    <option value="Per Hour">Per Hour</option>
                    <option value="Per Day">Per Day</option>
                    <option value="Half-Day Gala / Wedding">Half-Day Gala / Wedding</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1.5">
                  Event Types *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {EVENT_TYPE_OPTIONS.map((evt) => {
                    const active = form.eventTypes.includes(evt);
                    return (
                      <button
                        key={evt}
                        type="button"
                        onClick={() => toggleListValue('eventTypes', evt)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1 ${
                          active
                            ? 'bg-purple-50 text-[#7C3AED] border-[#7C3AED]'
                            : 'bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0] hover:border-slate-300'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        <span>{evt}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.eventTypes && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.eventTypes}</p>
                )}
              </div>

              <div
                onClick={() =>
                  setForm({ ...form, hasSoundEquipment: !form.hasSoundEquipment })
                }
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                  form.hasSoundEquipment
                    ? 'bg-purple-50/60 border-[#7C3AED]/40'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      form.hasSoundEquipment
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-white text-[#64748B] border border-[#E2E8F0]'
                    }`}
                  >
                    <Sliders className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-[#0F172A]">
                      Own Portable PA &amp; Microphone Setup
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      Toggle on if you bring your own acoustic/vocal sound gear.
                    </p>
                  </div>
                </div>
                <div
                  className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                    form.hasSoundEquipment ? 'bg-[#7C3AED]' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                      form.hasSoundEquipment ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  Custom Package Highlights (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g., Includes custom song requests, acoustic guitarist accompaniment option, and wireless mic setup."
                  value={form.serviceDescription}
                  onChange={(e) => setForm({ ...form, serviceDescription: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10 resize-none"
                />
              </div>
            </div>
          )}

          {/* STEP 5: PORTFOLIO */}
          {step === 5 && (
            <div className="animate-step-enter space-y-2.5">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                  Portfolio &amp; Media Showcase
                </h2>
                <p className="text-xs text-[#64748B]">
                  Share your story and links to your best live performances or studio demos.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  Artist Bio / Stage Story *
                </label>
                <textarea
                  rows={2}
                  placeholder="Tell event planners about your vocal style, past venues, and what makes your live show unforgettable..."
                  value={form.bio}
                  onChange={(e) => {
                    setForm({ ...form, bio: e.target.value });
                    if (errors.bio) setErrors({ ...errors, bio: undefined });
                  }}
                  className="w-full p-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10 resize-none"
                />
                {errors.bio && <p className="text-[11px] text-rose-600 mt-0.5">{errors.bio}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  Featured Performance Title
                </label>
                <input
                  type="text"
                  placeholder="e.g., Live Acoustic Cover Set — Rooftop Sessions"
                  value={form.demoTitle}
                  onChange={(e) => setForm({ ...form, demoTitle: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    YouTube / Social Reel URL
                  </label>
                  <div className="relative">
                    <LinkIcon className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      placeholder="https://youtube.com/..."
                      value={form.socialLink}
                      onChange={(e) => setForm({ ...form, socialLink: e.target.value })}
                      className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Spotify / SoundCloud Link
                  </label>
                  <div className="relative">
                    <Music className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      placeholder="https://open.spotify.com/..."
                      value={form.spotifyOrSoundcloudUrl}
                      onChange={(e) =>
                        setForm({ ...form, spotifyOrSoundcloudUrl: e.target.value })
                      }
                      className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#7C3AED] focus:ring-4 focus:ring-purple-500/10"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: REVIEW */}
          {step === 6 && (
            <div className="animate-step-enter space-y-3.5">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                  Review Your Singer Profile
                </h2>
                <p className="text-xs text-[#64748B]">
                  Confirm your artist details before submitting for SingerHire verification.
                </p>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
                      {form.stageName.trim() || form.fullName}
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      {form.performanceType} &bull; {form.experienceYears} yrs experience
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge status="Pending">Pending Review</Badge>
                    <span className="text-xs font-bold text-[#7C3AED]">
                      ₹{form.startingPrice} / {form.pricingUnit}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Contact</span>
                    <span className="font-semibold text-[#0F172A]">
                      {form.email} &bull; {form.mobile}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Location &amp; Travel</span>
                    <span className="font-semibold text-[#0F172A]">
                      {form.city}, {form.stateRegion} ({form.willingToTravel})
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Languages</span>
                    <span className="font-semibold text-[#0F172A]">
                      {parsedLanguages.join(', ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Sound Gear</span>
                    <span className="font-semibold text-[#0F172A]">
                      {form.hasSoundEquipment
                        ? 'Includes Portable PA & Mic'
                        : 'Venue Sound Required'}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-[#64748B] block mb-1">Genres</span>
                  <div className="flex flex-wrap gap-1.5">
                    {form.genres.map((g, i) => (
                      <span
                        key={g}
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-white border border-[#E2E8F0] text-[#0F172A]"
                      >
                        {g}
                        {i === 0 ? ' (Primary)' : ''}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="flex items-start gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(e) => {
                      setForm({ ...form, consent: e.target.checked });
                      if (errors.consent) setErrors({ ...errors, consent: undefined });
                    }}
                    className="w-4 h-4 mt-0.5 rounded border-[#E2E8F0] text-[#7C3AED] focus:ring-[#7C3AED]"
                  />
                  <span className="text-xs text-[#64748B] leading-snug">
                    I confirm that all profile details are accurate and agree to the{' '}
                    <Link to="/terms" className="text-[#7C3AED] font-medium hover:underline">
                      SingerHire Artist Terms &amp; Policy
                    </Link>
                    .
                  </span>
                </label>
                {errors.consent && (
                  <p className="text-[11px] text-rose-600 mt-0.5">{errors.consent}</p>
                )}
              </div>
            </div>
          )}

          {/* Singer Onboarding Navigation Footer Buttons */}
          <div className="flex items-center justify-between gap-2 sm:gap-3 mt-4 pt-3.5 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={handleBack}
              className="h-10 px-3 sm:px-4 rounded-xl font-semibold text-xs sm:text-sm text-[#0F172A] bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            {step < 6 ? (
              <button
                key="singer-next-btn"
                type="button"
                onClick={handleNext}
                className="h-10 px-4 sm:px-5 rounded-xl font-semibold text-xs sm:text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:opacity-95 shadow-md shadow-purple-600/20 active:scale-[0.99] transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                key="singer-submit-btn"
                type="button"
                disabled={loading}
                onClick={handleSubmit}
                className="h-10 px-3.5 sm:px-5 rounded-xl font-semibold text-xs sm:text-sm text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:opacity-95 shadow-lg shadow-purple-600/25 active:scale-[0.99] transition-all flex items-center gap-1.5 whitespace-nowrap disabled:opacity-70 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting Profile...</span>
                  </>
                ) : (
                  <>
                    <span className="sm:hidden">Submit Profile</span>
                    <span className="hidden sm:inline">Complete Singer Registration</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </AuthSplitLayout>
  );
}
