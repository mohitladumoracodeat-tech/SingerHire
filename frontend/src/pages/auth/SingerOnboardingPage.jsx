import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Plus, Trash2, Upload } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Input,
  Select,
  Toast,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';

const STEPS = [
  'Account',
  'Talent',
  'Profile',
  'Services & Pricing',
  'Portfolio',
  'Review & Submit',
];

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
].map((g) => ({ value: g, label: g }));

const LANGUAGE_OPTIONS = [
  'Hindi',
  'English',
  'Punjabi',
  'Urdu',
  'Rajasthani',
  'Marathi',
  'Tamil',
].map((l) => ({ value: l, label: l }));

const EVENT_OPTIONS = [
  'Wedding',
  'Corporate',
  'Concert',
  'Private Party',
  'Cultural',
].map((e) => ({ value: e, label: e }));

export default function SingerOnboardingPage() {
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    stageName: '',
    email: '',
    mobile: '',
    password: '',
    city: '',
    primaryGenre: '',
    additionalGenres: [],
    languages: [],
    performanceType: 'Solo',
    experienceYears: '',
    photoName: '',
    bio: '',
    location: '',
    socialLink: '',
    eventTypes: [],
    startingPrice: '',
    pricingUnit: 'Per Event',
    serviceDescription: '',
    portfolio: [{ id: 1, type: 'Video', title: '', url: '' }],
    consent: false,
  });

  const { registerSinger } = useAuth();
  const navigate = useNavigate();

  const validateStep = () => {
    setError('');
    if (step === 1) {
      if (
        !form.fullName.trim() ||
        !form.email.trim() ||
        !form.mobile.trim() ||
        form.password.length < 6 ||
        !form.city.trim()
      ) {
        setError('Please fill all required account fields (password min 6 chars).');
        return false;
      }
    } else if (step === 2) {
      if (!form.primaryGenre || form.languages.length === 0) {
        setError('Please select your primary genre and at least one language.');
        return false;
      }
    } else if (step === 3) {
      if (!form.bio.trim()) {
        setError('Please add a short bio.');
        return false;
      }
    } else if (step === 4) {
      if (form.eventTypes.length === 0 || !form.startingPrice) {
        setError('Please select event types and enter a starting price.');
        return false;
      }
    } else if (step === 6) {
      if (!form.consent) {
        setError('Please accept the terms & consent before submitting.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep()) return;
    setStep((s) => Math.min(6, s + 1));
  };

  const handleBack = () => {
    setError('');
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !validateStep()) return;
    setLoading(true);
    const res = await registerSinger(form);
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/singer/dashboard', { replace: true });
  };

  const addPortfolioItem = () => {
    setForm((prev) => ({
      ...prev,
      portfolio: [
        ...prev.portfolio,
        { id: Date.now(), type: 'Audio', title: '', url: '' },
      ],
    }));
  };

  const removePortfolioItem = (id) => {
    setForm((prev) => ({
      ...prev,
      portfolio: prev.portfolio.filter((item) => item.id !== id),
    }));
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-text-main">
          Singer Onboarding
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Complete all 6 steps to submit your profile for review.
        </p>
      </div>

      {/* Progress Indicator */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
        {STEPS.map((label, idx) => {
          const num = idx + 1;
          const isDone = num < step;
          const isCurrent = num === step;
          return (
            <div key={label} className="flex items-center gap-2 shrink-0">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                  isDone
                    ? 'bg-success text-white'
                    : isCurrent
                      ? 'bg-primary text-white'
                      : 'bg-elevated text-text-muted'
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : num}
              </div>
              <span
                className={`text-xs font-medium hidden sm:inline ${
                  isCurrent ? 'text-text-main' : 'text-text-muted'
                }`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {error && (
        <Toast
          type="error"
          title="Incomplete Step"
          message={error}
          onClose={() => setError('')}
        />
      )}

      <Card title={`Step ${step} of 6: ${STEPS[step - 1]}`}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name *"
                placeholder="Aarav Mehta"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
              <Input
                label="Stage Name"
                placeholder="Aarav Live"
                value={form.stageName}
                onChange={(e) => setForm({ ...form, stageName: e.target.value })}
              />
              <Input
                label="Email *"
                type="email"
                placeholder="aarav@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <Input
                label="Mobile Number *"
                placeholder="9876543210"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              />
              <Input
                label="Password *"
                type="password"
                placeholder="Min 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <Input
                label="City *"
                placeholder="Mumbai"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Primary Genre *"
                options={GENRE_OPTIONS}
                value={form.primaryGenre}
                onChange={(v) => setForm({ ...form, primaryGenre: v })}
              />
              <Select
                label="Additional Genres"
                options={GENRE_OPTIONS}
                value={form.additionalGenres}
                onChange={(v) => setForm({ ...form, additionalGenres: v })}
                multiple
              />
              <Select
                label="Languages *"
                options={LANGUAGE_OPTIONS}
                value={form.languages}
                onChange={(v) => setForm({ ...form, languages: v })}
                multiple
              />
              <Select
                label="Performance Type"
                options={[
                  { value: 'Solo', label: 'Solo' },
                  { value: 'Duo', label: 'Duo' },
                  { value: 'Live Band', label: 'Live Band' },
                ]}
                value={form.performanceType}
                onChange={(v) => setForm({ ...form, performanceType: v })}
                searchable={false}
              />
              <Input
                label="Years of Experience"
                type="number"
                placeholder="5"
                value={form.experienceYears}
                onChange={(e) =>
                  setForm({ ...form, experienceYears: e.target.value })
                }
              />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-dashed border-border bg-background p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-text-main">
                    Profile Photo (Demo Upload)
                  </p>
                  <p className="text-xs text-text-muted">
                    {form.photoName || 'No file selected'}
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-text-main cursor-pointer hover:bg-elevated transition-colors">
                  <Upload className="h-4 w-4" />
                  Choose Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      setForm({
                        ...form,
                        photoName: e.target.files?.[0]?.name || '',
                      })
                    }
                  />
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-text-main mb-1.5">
                  Short Bio *
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe your vocal style and stage experience..."
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-main focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Location / Neighborhood"
                  placeholder="Andheri West, Mumbai"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
                <Input
                  label="Social Media Link"
                  placeholder="https://instagram.com/yourhandle"
                  value={form.socialLink}
                  onChange={(e) =>
                    setForm({ ...form, socialLink: e.target.value })
                  }
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <Select
                label="Event Types *"
                options={EVENT_OPTIONS}
                value={form.eventTypes}
                onChange={(v) => setForm({ ...form, eventTypes: v })}
                multiple
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Starting Price (₹) *"
                  type="number"
                  placeholder="25000"
                  value={form.startingPrice}
                  onChange={(e) =>
                    setForm({ ...form, startingPrice: e.target.value })
                  }
                />
                <Select
                  label="Pricing Unit"
                  options={[
                    { value: 'Per Event', label: 'Per Event' },
                    { value: 'Per Hour', label: 'Per Hour' },
                  ]}
                  value={form.pricingUnit}
                  onChange={(v) => setForm({ ...form, pricingUnit: v })}
                  searchable={false}
                />
              </div>
              <Input
                label="Service Description"
                placeholder="90-minute live acoustic set with sound check"
                value={form.serviceDescription}
                onChange={(e) =>
                  setForm({ ...form, serviceDescription: e.target.value })
                }
              />
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              {form.portfolio.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-border bg-background p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-text-main">
                      Clip #{idx + 1}
                    </p>
                    {form.portfolio.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePortfolioItem(item.id)}
                        className="text-danger hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Select
                      options={[
                        { value: 'Video', label: 'Video' },
                        { value: 'Audio', label: 'Audio' },
                      ]}
                      value={item.type}
                      onChange={(v) =>
                        setForm((prev) => ({
                          ...prev,
                          portfolio: prev.portfolio.map((p) =>
                            p.id === item.id ? { ...p, type: v } : p
                          ),
                        }))
                      }
                      searchable={false}
                    />
                    <Input
                      placeholder="Clip Title"
                      value={item.title}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          portfolio: prev.portfolio.map((p) =>
                            p.id === item.id ? { ...p, title: e.target.value } : p
                          ),
                        }))
                      }
                    />
                    <Input
                      placeholder="Sample URL (demo)"
                      value={item.url}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          portfolio: prev.portfolio.map((p) =>
                            p.id === item.id ? { ...p, url: e.target.value } : p
                          ),
                        }))
                      }
                    />
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={Plus}
                onClick={addPortfolioItem}
              >
                Add Portfolio Clip
              </Button>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-background p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text-main">
                    {form.stageName || form.fullName}
                  </span>
                  <Badge status="Pending">Pending Review</Badge>
                </div>
                <p className="text-text-muted">
                  {form.email} • {form.mobile} • {form.city}
                </p>
                <p className="text-text-muted">
                  Genre: {form.primaryGenre} | Languages:{' '}
                  {form.languages.join(', ')}
                </p>
                <p className="text-text-muted">
                  Starting Fee: ₹{form.startingPrice} ({form.pricingUnit})
                </p>
              </div>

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
                  I confirm all profile details are accurate and agree to
                  SingerHire&apos;s Terms &amp; Conditions.
                </span>
              </label>
            </div>
          )}

          <div className="pt-4 border-t border-border flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              leftIcon={ArrowLeft}
              disabled={step === 1}
              onClick={handleBack}
            >
              Back
            </Button>

            {step < 6 ? (
              <Button
                type="button"
                variant="primary"
                rightIcon={ArrowRight}
                onClick={handleNext}
              >
                Next Step
              </Button>
            ) : (
              <Button type="submit" variant="primary" loading={loading}>
                Submit Profile
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
