import { useEffect, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import { Edit2, Mail, MapPin, Music, Phone, UserCircle } from 'lucide-react';
import {
  Button,
  Card,
  ConfirmDialog,
  ImageUploadField,
  Input,
  PageHeader,
  Toast,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import {
  fetchUserProfileApi,
  updateUserProfileApi,
} from '../../services/platformApi';

export default function UserProfilePage() {
  const { user, updateSessionUser } = useAuth();
  const [form, setForm] = useState(() => ({
    name: user?.name || '',
    email: user?.email || '',
    mobile: user?.mobile || '',
    city: user?.city || '',
    preferredGenre: 'Bollywood',
    bio: '',
    photoUrl: '',
    photoName: '',
  }));
  const [savedProfile, setSavedProfile] = useState(form);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const res = await fetchUserProfileApi();
      if (!active) return;
      if (res.ok && res.data?.profile) {
        setForm((prev) => {
          const next = { ...prev, ...res.data.profile };
          setSavedProfile(next);
          return next;
        });
      } else {
        setToast({
          type: 'error',
          title: 'Load Failed',
          message: res.error || 'Unable to load profile.',
        });
      }
      setLoading(false);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!form?.name?.trim() || !form?.email?.trim() || !form?.city?.trim()) {
      setToast({
        type: 'error',
        title: 'Missing Required Fields',
        message: 'Full Name, Email Address, and City are required.',
      });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setToast({
        type: 'error',
        title: 'Invalid Email',
        message: 'Please enter a valid email address.',
      });
      return;
    }

    setSaving(true);
    const res = await updateUserProfileApi({
      name: form.name.trim(),
      city: form.city.trim(),
      preferredGenre: form.preferredGenre,
      bio: form.bio,
      photoUrl: form.photoUrl,
    });
    setSaving(false);

    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Save Failed',
        message: res.error || 'Unable to save profile.',
      });
      return;
    }

    setSavedProfile({ ...form });
    updateSessionUser({
      name: form.name.trim(),
      city: form.city.trim(),
    });
    setDirty(false);
    setIsEditing(false);
    setToast({
      type: 'success',
      title: 'Profile Saved',
      message: 'Your profile has been saved to your account.',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Manage your personal information, profile photo, and preferences."
      />

      {dirty && isEditing && (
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

      {!isEditing ? (
        /* VIEW MODE: Circular Profile Image with User Details */
        <Card>
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="h-28 w-28 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-full border border-border bg-elevated flex items-center justify-center mx-auto sm:mx-0">
            {form?.photoUrl ? (
              <img
                src={form.photoUrl}
                alt={form.name || user?.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <UserCircle className="h-16 w-16 text-text-muted" />
            )}
            </div>

            <div className="flex-1 min-w-0 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-center sm:text-left">
                  <h2 className="text-xl font-bold text-text-main">
                  {form?.name || user?.name}
                </h2>
                <p className="text-sm text-text-muted mt-0.5">
                  Event Organizer
                </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={Edit2}
                  onClick={() => setIsEditing(true)}
                  className="mx-auto sm:mx-0"
                >
                  Edit Profile
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border text-sm">
                <div className="flex items-start gap-2.5">
                  <Mail className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-text-muted">Email</p>
                    <p className="font-medium text-text-main truncate">
                      {form?.email || '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-text-muted">Mobile</p>
                    <p className="font-medium text-text-main">
                      {form?.mobile || '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-text-muted">City</p>
                    <p className="font-medium text-text-main">
                      {form?.city || '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Music className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-text-muted">Preferred Genre</p>
                    <p className="font-medium text-text-main">
                      {form?.preferredGenre || '—'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        /* EDIT MODE: Editable Profile Form & Image Upload */
        <Card title="Edit Profile">
          <form onSubmit={handleSubmit} className="space-y-5">
            <ImageUploadField
              label="Upload Profile Image"
              value={form?.photoUrl || ''}
              fileName={form?.photoName || ''}
              onChange={({ dataUrl, fileName }) => {
                setForm((prev) => ({
                  ...prev,
                  photoUrl: dataUrl,
                  photoName: fileName,
                }));
                setDirty(true);
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name *"
                value={form?.name || ''}
                onChange={(e) => updateField('name', e.target.value)}
              />
              <Input
                label="Email Address *"
                type="email"
                value={form?.email || ''}
                onChange={(e) => updateField('email', e.target.value)}
              />
              <Input
                label="Mobile Number"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={form?.mobile || ''}
                onChange={(e) =>
                  updateField('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))
                }
              />
              <Input
                label="City *"
                value={form?.city || ''}
                onChange={(e) => updateField('city', e.target.value)}
              />
            </div>

            <Input
              label="Preferred Music Genre"
              value={form?.preferredGenre || ''}
              onChange={(e) => updateField('preferredGenre', e.target.value)}
            />

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" variant="primary">
                Save Profile
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setForm(savedProfile);
                  setDirty(false);
                  setIsEditing(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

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
