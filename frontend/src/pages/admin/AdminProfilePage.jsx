import { useState } from 'react';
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
import { getAdminProfile, saveAdminProfile } from '../../utils/adminData';

export default function AdminProfilePage() {
  const { user, logout, updateSessionUser } = useAuth();
  const [form, setForm] = useState(() => getAdminProfile(user));
  const [isEditing, setIsEditing] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [toast, setToast] = useState(null);

  const handleProfileSave = (e) => {
    e.preventDefault();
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

    saveAdminProfile(user.id, form);
    updateSessionUser({
      name: form.name,
      email: form.email,
      mobile: form.mobile,
    });
    setIsEditing(false);
    setToast({
      type: 'success',
      title: 'Admin Profile Saved',
      message: 'Your administrator profile and photo have been saved.',
    });
  };

  const handlePassword = (e) => {
    e.preventDefault();
    if (passwords.next.length < 6 || passwords.next !== passwords.confirm) {
      setToast({
        type: 'error',
        title: 'Invalid Password',
        message: 'Passwords must match and be at least 6 characters.',
      });
      return;
    }
    setPasswords({ current: '', next: '', confirm: '' });
    setToast({
      type: 'success',
      title: 'Password Updated (Demo)',
      message: 'Admin demo password updated.',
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
                value={form?.mobile || ''}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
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
              <Button type="submit" variant="primary">
                Save Profile
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setForm(getAdminProfile(user));
                  setIsEditing(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card title="Change Password (Demo)">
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
            <Button type="submit" variant="primary">
              Update Password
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
