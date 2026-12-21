import { useEffect, useState } from 'react';
import { Briefcase, Edit2, Mail, Phone, ShieldCheck } from 'lucide-react';
import {
  Button,
  Card,
  ImageUploadField,
  Input,
  PageHeader,
  Toast,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import {
  changePasswordApi,
  fetchAdminProfileApi,
  updateAdminProfileApi,
} from '../../services/platformApi';

function createInitialAdminForm(user) {
  return {
    name: user?.name || 'Platform Admin',
    email: user?.email || '',
    mobile: user?.mobile || '',
    department: 'Trust & Safety',
    photoUrl: user?.photoUrl || '',
  };
}

export default function AdminProfilePage() {
  const { user, logout, updateSessionUser } = useAuth();
  const [form, setForm] = useState(() => createInitialAdminForm(user));
  const [savedProfile, setSavedProfile] = useState(() => createInitialAdminForm(user));
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetchAdminProfileApi();
      if (!active) return;
      if (res.ok && res.data?.profile) {
        const next = {
          name: res.data.profile.name || user?.name || '',
          email: res.data.profile.email || user?.email || '',
          mobile: res.data.profile.mobile || '',
          department: res.data.profile.department || 'Trust & Safety',
          photoUrl: res.data.profile.photoUrl || '',
        };
        setForm(next);
        setSavedProfile(next);
      } else if (!res.ok) {
        setToast({
          type: 'error',
          title: 'Load Failed',
          message: res.error || 'Unable to load admin profile.',
        });
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.email, user?.name]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (savingProfile) return;
    if (!form?.name?.trim() || !form?.email?.trim()) {
      setToast({
        type: 'error',
        title: 'Missing Required Fields',
        message: 'Admin Name and Email are required.',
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

    setSavingProfile(true);
    const res = await updateAdminProfileApi({
      name: form.name.trim(),
      email: form.email.trim(),
      mobile: form.mobile.trim(),
      department: form.department.trim(),
      photoUrl: form.photoUrl || '',
    });
    setSavingProfile(false);
    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Save Failed',
        message: res.error || 'Unable to save admin profile.',
      });
      return;
    }

    const updated = {
      name: form.name.trim(),
      email: form.email.trim(),
      mobile: form.mobile.trim(),
      department: form.department.trim(),
      photoUrl: form.photoUrl || '',
    };
    setSavedProfile(updated);
    updateSessionUser({
      name: updated.name,
      email: updated.email,
      mobile: updated.mobile,
      photoUrl: updated.photoUrl,
    });
    setIsEditing(false);
    setToast({
      type: 'success',
      title: 'Admin Profile Saved',
      message: 'Your administrator profile has been saved to MySQL.',
    });
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (savingPassword) return;
    if (!passwords.current) {
      setToast({
        type: 'error',
        title: 'Current Password Required',
        message: 'Please enter your current password.',
      });
      return;
    }
    if (passwords.next.length < 8 || passwords.next !== passwords.confirm) {
      setToast({
        type: 'error',
        title: 'Invalid Password',
        message: 'New passwords must match and be at least 8 characters.',
      });
      return;
    }
    setSavingPassword(true);
    const res = await changePasswordApi(passwords.current, passwords.next);
    setSavingPassword(false);
    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Update Failed',
        message: res.error || 'Unable to update password.',
      });
      return;
    }
    setPasswords({ current: '', next: '', confirm: '' });
    setToast({
      type: 'success',
      title: 'Password Updated',
      message: 'Admin password updated successfully.',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Profile"
        description="Manage your administrator profile, photo, and account security."
        actions={
          !isEditing && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={Edit2}
              onClick={() => setIsEditing(true)}
            >
              Edit Profile
            </Button>
          )
        }
      />

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {!isEditing ? (
        /* VIEW MODE: Full-width Admin Profile Image Card */
        <div className="rounded-2xl border border-border bg-surface shadow-xs overflow-hidden">
          <div className="h-64 sm:h-80 w-full bg-elevated flex items-center justify-center overflow-hidden border-b border-border">
            {form?.photoUrl ? (
              <img
                src={form.photoUrl}
                alt={form.name || user?.name}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-text-muted">
                <ShieldCheck className="h-20 w-20" />
                <p className="text-sm font-medium">No profile image uploaded</p>
              </div>
            )}
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-text-main">
                  {form?.name || user?.name || 'Admin User'}
                </h2>
                <p className="text-sm text-text-muted mt-0.5">
                  Platform Administrator
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                leftIcon={Edit2}
                onClick={() => setIsEditing(true)}
              >
                Edit Profile
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-border text-sm">
              <div className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-text-muted">Email</p>
                  <p className="font-medium text-text-main truncate">
                    {form?.email || user?.email}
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
                <Briefcase className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-text-muted">Department</p>
                  <p className="font-medium text-text-main">
                    {form?.department || 'Platform Operations'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* EDIT MODE */
        <Card title="Edit Admin Profile">
          <form onSubmit={handleProfileSave} className="space-y-5">
            <ImageUploadField
              label="Upload Profile Image"
              value={form?.photoUrl || ''}
              fileName={form?.photoName || ''}
              onChange={({ dataUrl, fileName }) =>
                setForm((prev) => ({
                  ...prev,
                  photoUrl: dataUrl,
                  photoName: fileName,
                }))
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name *"
                value={form?.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <Input
                label="Email Address *"
                type="email"
                value={form?.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <Input
                label="Mobile Number"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={form?.mobile || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    mobile: e.target.value.replace(/\D/g, '').slice(0, 10),
                  })
                }
              />
              <Input
                label="Department"
                value={form?.department || ''}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" variant="primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setForm(savedProfile);
                  setIsEditing(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card title="Change Password">
        <form onSubmit={handlePassword} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            value={passwords.current}
            onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="New Password"
              type="password"
              value={passwords.next}
              onChange={(e) => setPasswords({ ...passwords, next: e.target.value })}
            />
            <Input
              label="Confirm Password"
              type="password"
              value={passwords.confirm}
              onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            <Button type="submit" variant="primary" disabled={savingPassword}>
              {savingPassword ? 'Updating...' : 'Update Password'}
            </Button>
            <Button type="button" variant="danger" onClick={logout}>
              Logout
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
