import { useEffect, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import { Edit2, Eye, MapPin, UserCircle } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ImageUploadField,
  Input,
  Modal,
  PageHeader,
  Select,
  Toast,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import {
  fetchSingerProfileApi,
  updateSingerProfileApi,
} from '../../services/platformApi';

function createInitialSingerForm(user) {
  return {
    stageName: user?.stageName || user?.name || '',
    photoUrl: '',
    photoName: '',
    coverUrl: '',
    coverName: '',
    city: user?.city || '',
    bio: '',
    genres: [],
    languages: [],
    experience: '',
    instruments: '',
    performanceStyles: '',
    soloOrBand: 'Solo',
    specialSkills: '',
    socialLink: '',
    musicLink: '',
    videoLink: '',
    status: user?.status || 'Pending Review',
  };
}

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

export default function SingerProfilePage() {
  const { user, updateSessionUser } = useAuth();
  const [form, setForm] = useState(() => createInitialSingerForm(user));
  const [savedForm, setSavedForm] = useState(() => createInitialSingerForm(user));
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingProfile(true);
      const res = await fetchSingerProfileApi();
      if (!active) return;
      if (res.ok && res.data?.profile) {
        const p = res.data.profile;
        const nextForm = {
          ...createInitialSingerForm(user),
          stageName: p.stageName || '',
          photoUrl: p.photoUrl || '',
          coverUrl: p.coverUrl || '',
          city: p.city || '',
          bio: p.bio || '',
          genres: [p.primaryGenre, ...(p.additionalGenres || [])].filter(Boolean),
          languages: p.languages || [],
          experience: p.experienceYears ?? 0,
          instruments: p.instruments || '',
          performanceStyles: p.performanceStyles || '',
          soloOrBand: p.performanceType || 'Solo',
          specialSkills: p.specialSkills || '',
          socialLink: p.socialLink || '',
          musicLink: p.musicLink || '',
          videoLink: p.videoLink || '',
          status: p.status || 'Pending Review',
        };
        setForm(nextForm);
        setSavedForm(nextForm);
      } else if (!res.ok) {
        setToast({
          type: 'error',
          title: 'Load Failed',
          message: res.error || 'Unable to load singer profile.',
        });
      }
      setLoadingProfile(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const blocker = useBlocker(dirty);

  useEffect(() => {
    if (!dirty) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  const updateField = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setDirty(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!form.stageName.trim() || !form.city.trim() || !form.bio.trim()) {
      setToast({
        type: 'error',
        title: 'Missing Fields',
        message: 'Stage name, city, and bio are required.',
      });
      return;
    }

    const genresList = Array.isArray(form.genres) ? form.genres : [];
    const payload = {
      stageName: form.stageName.trim(),
      city: form.city.trim(),
      bio: form.bio.trim(),
      primaryGenre: genresList[0] || 'Bollywood',
      additionalGenres: genresList.slice(1),
      languages: form.languages || ['Hindi'],
      performanceType: form.soloOrBand || 'Solo',
      experienceYears: Number(form.experience || 0) || 0,
      instruments: String(form.instruments || '').trim(),
      performanceStyles: String(form.performanceStyles || '').trim(),
      specialSkills: String(form.specialSkills || '').trim(),
      socialLink: String(form.socialLink || '').trim(),
      musicLink: String(form.musicLink || '').trim(),
      videoLink: String(form.videoLink || '').trim(),
    };
    if (form.photoUrl !== savedForm.photoUrl) {
      payload.photoUrl = form.photoUrl || '';
    }
    if (form.coverUrl !== savedForm.coverUrl) {
      payload.coverUrl = form.coverUrl || '';
    }

    setSaving(true);
    const res = await updateSingerProfileApi(payload);
    setSaving(false);

    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Save Failed',
        message: res.error || 'Unable to save singer profile.',
      });
      return;
    }

    if (res.data?.profile) {
      const p = res.data.profile;
      const synced = {
        ...form,
        stageName: p.stageName || '',
        photoUrl: p.photoUrl || '',
        coverUrl: p.coverUrl || '',
        city: p.city || '',
        bio: p.bio || '',
        genres: [p.primaryGenre, ...(p.additionalGenres || [])].filter(Boolean),
        languages: p.languages || [],
        experience: p.experienceYears ?? 0,
        instruments: p.instruments || '',
        performanceStyles: p.performanceStyles || '',
        soloOrBand: p.performanceType || 'Solo',
        specialSkills: p.specialSkills || '',
        socialLink: p.socialLink || '',
        musicLink: p.musicLink || '',
        videoLink: p.videoLink || '',
        status: p.status || form.status,
      };
      setForm(synced);
      setSavedForm(synced);
    }
    updateSessionUser({ name: form.stageName.trim(), city: form.city.trim() });
    setDirty(false);
    setIsEditing(false);
    setToast({
      type: 'success',
      title: 'Profile Saved',
      message: 'Your singer profile has been saved to MySQL.',
    });
  };

  return (
    <div className="max-w-4xl space-y-6">
      {loadingProfile && (
        <div className="rounded-xl border border-border bg-surface px-4 py-2 text-xs text-text-muted">
          Loading latest saved profile from database...
        </div>
      )}
      <PageHeader
        title="My Singer Profile"
        description="Manage your public artist profile, photos, talent details, and links."
        actions={
          <div className="flex items-center gap-2.5">
            <Badge status={form?.status || 'Approved'} />
            <Button
              variant="outline"
              size="sm"
              leftIcon={Eye}
              onClick={() => setPreviewOpen(true)}
            >
              Preview
            </Button>
            {!isEditing && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={Edit2}
                onClick={() => setIsEditing(true)}
              >
                Edit Profile
              </Button>
            )}
          </div>
        }
      />

      {dirty && (
        <Toast
          type="warning"
          title="Unsaved Changes"
          message="You have unsaved profile changes. Click Save Profile to persist."
        />
      )}

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {/* Profile Image Display Card */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="h-28 w-28 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-2xl border border-border bg-elevated flex items-center justify-center">
            {form.photoUrl ? (
              <img
                src={form.photoUrl}
                alt={form.stageName || 'Singer profile'}
                className="h-full w-full object-cover"
              />
            ) : (
              <UserCircle className="h-14 w-14 text-text-muted" />
            )}
          </div>
          <div className="flex-1 min-w-0 space-y-1.5">
            <h2 className="text-xl font-bold text-text-main truncate">
              {form.stageName || 'Stage Name'}
            </h2>
            <p className="inline-flex items-center gap-1.5 text-sm text-text-muted">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>{form.city || 'City'}</span>
              <span>•</span>
              <span>{form.experience || '0'} yrs experience</span>
            </p>
            <p className="text-sm text-text-secondary line-clamp-2">
              {form.bio}
            </p>
          </div>
        </div>
      </Card>

      <form onSubmit={handleSave} className="space-y-6">
        {isEditing && (
          <Card title="Profile Photos">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ImageUploadField
                label="Profile Photo"
                value={form.photoUrl || ''}
                fileName={form.photoName || ''}
                onChange={({ dataUrl, fileName }) => {
                  setForm((prev) => ({
                    ...prev,
                    photoUrl: dataUrl,
                    photoName: fileName,
                  }));
                  setDirty(true);
                }}
              />
              <ImageUploadField
                label="Cover Photo"
                value={form.coverUrl || ''}
                fileName={form.coverName || ''}
                aspectClass="h-32 w-48"
                onChange={({ dataUrl, fileName }) => {
                  setForm((prev) => ({
                    ...prev,
                    coverUrl: dataUrl,
                    coverName: fileName,
                  }));
                  setDirty(true);
                }}
              />
            </div>
          </Card>
        )}

        <Card title="Profile Information">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Stage Name *"
              disabled={!isEditing}
              value={form.stageName}
              onChange={(e) => updateField('stageName', e.target.value)}
            />
            <Input
              label="City *"
              disabled={!isEditing}
              value={form.city}
              onChange={(e) => updateField('city', e.target.value)}
            />
            <Select
              label="Genres"
              disabled={!isEditing}
              options={GENRE_OPTIONS}
              value={form.genres}
              onChange={(v) => updateField('genres', v)}
              multiple
            />
            <Select
              label="Languages"
              disabled={!isEditing}
              options={LANGUAGE_OPTIONS}
              value={form.languages}
              onChange={(v) => updateField('languages', v)}
              multiple
            />
            <Input
              label="Years of Experience"
              type="number"
              disabled={!isEditing}
              value={form.experience}
              onChange={(e) => updateField('experience', e.target.value)}
            />
          </div>
          <div className="mt-4">
            <label className="block text-sm font-medium text-text-main mb-1.5">
              Bio *
            </label>
            <textarea
              rows={3}
              disabled={!isEditing}
              value={form.bio}
              onChange={(e) => updateField('bio', e.target.value)}
              className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-main focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:bg-slate-100 disabled:text-text-muted disabled:cursor-not-allowed"
            />
          </div>
        </Card>

        <Card title="Talent & Links">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Instruments"
              disabled={!isEditing}
              value={form.instruments}
              onChange={(e) => updateField('instruments', e.target.value)}
            />
            <Input
              label="Performance Styles"
              disabled={!isEditing}
              value={form.performanceStyles}
              onChange={(e) => updateField('performanceStyles', e.target.value)}
            />
            <Select
              label="Performance Format"
              disabled={!isEditing}
              options={[
                { value: 'Solo', label: 'Solo' },
                { value: 'Band', label: 'Band' },
                { value: 'Duo', label: 'Duo' },
                { value: 'Solo & Band', label: 'Solo & Band' },
              ]}
              value={form.soloOrBand || 'Solo'}
              onChange={(v) => updateField('soloOrBand', v)}
              searchable={false}
            />
            <Input
              label="Special Skills"
              disabled={!isEditing}
              value={form.specialSkills || ''}
              onChange={(e) => updateField('specialSkills', e.target.value)}
            />
            <Input
              label="Social Media Link"
              disabled={!isEditing}
              value={form.socialLink}
              onChange={(e) => updateField('socialLink', e.target.value)}
            />
            <Input
              label="External Music Link"
              disabled={!isEditing}
              value={form.musicLink}
              onChange={(e) => updateField('musicLink', e.target.value)}
            />
            <Input
              label="External Video Link"
              disabled={!isEditing}
              value={form.videoLink || ''}
              onChange={(e) => updateField('videoLink', e.target.value)}
            />
          </div>
        </Card>

        {isEditing && (
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary">
              Save Profile
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setForm(savedForm);
                setDirty(false);
                setIsEditing(false);
              }}
            >
              Cancel
            </Button>
          </div>
        )}
      </form>

      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={form.stageName || 'Profile Preview'}
        description={`${form.city} • ${form.experience} yrs experience`}
      >
        <div className="space-y-4 text-sm">
          {form.photoUrl && (
            <img
              src={form.photoUrl}
              alt={form.stageName}
              className="h-44 w-full rounded-xl object-cover"
            />
          )}
          <p className="text-text-muted">{form.bio}</p>
          <p>
            <span className="font-medium text-text-main">Genres:</span>{' '}
            {form.genres.join(', ')}
          </p>
          <p>
            <span className="font-medium text-text-main">Languages:</span>{' '}
            {form.languages.join(', ')}
          </p>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        onConfirm={() => {
          setDirty(false);
          blocker.proceed?.();
        }}
        title="Unsaved Changes"
        description="You have unsaved profile changes. Are you sure you want to leave without saving?"
        confirmLabel="Discard & Leave"
      />
    </div>
  );
}
