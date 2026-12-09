import { useState } from 'react';
import {
  Button,
  Card,
  ConfirmDialog,
  Input,
  PageHeader,
  Toast,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { getUserSettings, saveUserSettings } from '../../utils/userProfile';

export default function UserSettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState(() => getUserSettings(user?.id));
  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [toast, setToast] = useState(null);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!passwords.current || passwords.next.length < 6) {
      setToast({
        type: 'error',
        title: 'Invalid Password',
        message: 'New password must be at least 6 characters.',
      });
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setToast({
        type: 'error',
        title: 'Mismatch',
        message: 'Passwords do not match.',
      });
      return;
    }
    setPasswords({ current: '', next: '', confirm: '' });
    setToast({
      type: 'success',
      title: 'Password Updated',
      message: 'Demo password updated successfully.',
    });
  };

  const toggleSetting = (key) => {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    saveUserSettings(user?.id, next);
    setToast({
      type: 'info',
      title: 'Preferences Saved',
      message: 'Notification settings updated.',
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Account Settings"
        description="Manage your password, notifications, and account status."
      />

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <Card title="Change Password (Demo)">
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            value={passwords.current}
            onChange={(e) =>
              setPasswords({ ...passwords, current: e.target.value })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="New Password"
              type="password"
              value={passwords.next}
              onChange={(e) =>
                setPasswords({ ...passwords, next: e.target.value })
              }
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={passwords.confirm}
              onChange={(e) =>
                setPasswords({ ...passwords, confirm: e.target.value })
              }
            />
          </div>
          <Button type="submit" variant="primary">
            Update Password
          </Button>
        </form>
      </Card>

      <Card title="Notification Preferences">
        <div className="space-y-3 text-sm">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-text-main">Hiring request status updates</span>
            <input
              type="checkbox"
              checked={settings.requestUpdates}
              onChange={() => toggleSetting('requestUpdates')}
              className="h-4 w-4 rounded border-border text-primary"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-text-main">Platform announcements &amp; offers</span>
            <input
              type="checkbox"
              checked={settings.platformAnnouncements}
              onChange={() => toggleSetting('platformAnnouncements')}
              className="h-4 w-4 rounded border-border text-primary"
            />
          </label>
        </div>
      </Card>

      <Card title="Account Deactivation">
        <p className="text-sm text-text-muted mb-4">
          Temporarily deactivate your demo account. You can reactivate anytime.
        </p>
        <Button variant="danger" onClick={() => setDeactivateOpen(true)}>
          Deactivate Account
        </Button>
      </Card>

      <ConfirmDialog
        isOpen={deactivateOpen}
        onClose={() => setDeactivateOpen(false)}
        onConfirm={() => {
          setDeactivateOpen(false);
          saveUserSettings(user?.id, { ...settings, deactivated: true });
          setToast({
            type: 'warning',
            title: 'Account Deactivated (Demo)',
            message: 'Your account has been marked as deactivated in demo mode.',
          });
        }}
        title="Deactivate Account?"
        description="Are you sure you want to deactivate your account?"
        confirmLabel="Yes, Deactivate"
      />
    </div>
  );
}
