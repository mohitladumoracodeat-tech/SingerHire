import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  ConfirmDialog,
  Input,
  PageHeader,
  Toast,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import {
  changePasswordApi,
  deactivateUserAccountApi,
  fetchUserProfileApi,
  updateUserProfileApi,
} from '../../services/platformApi';

export default function UserSettingsPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [profileBase, setProfileBase] = useState(null);
  const [settings, setSettings] = useState({
    emailNotifications: true,
    smsNotifications: true,
    marketingOptIn: false,
  });
  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [toast, setToast] = useState(null);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetchUserProfileApi();
      if (!active) return;
      if (res.ok && res.data?.profile) {
        const p = res.data.profile;
        setProfileBase(p);
        setSettings({
          emailNotifications: p.emailNotifications !== false,
          smsNotifications: p.smsNotifications !== false,
          marketingOptIn: Boolean(p.marketingOptIn),
        });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwords.current || passwords.next.length < 6) {
      setToast({
        type: 'error',
        title: 'Invalid Password',
        message: 'Current password and a new password (min 6 characters) are required.',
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
    const res = await changePasswordApi(passwords.current, passwords.next);
    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Update Failed',
        message: res.error || 'Could not update password.',
      });
      return;
    }
    setPasswords({ current: '', next: '', confirm: '' });
    setToast({
      type: 'success',
      title: 'Password Updated',
      message: 'Your password has been updated.',
    });
  };

  const toggleSetting = async (key) => {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    const res = await updateUserProfileApi({
      ...(profileBase || {}),
      ...next,
    });
    if (!res.ok) {
      setSettings(settings);
      setToast({
        type: 'error',
        title: 'Save Failed',
        message: res.error || 'Unable to save notification settings.',
      });
      return;
    }
    setToast({
      type: 'info',
      title: 'Preferences Saved',
      message: 'Notification settings saved to your account.',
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

      <Card title="Change Password">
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
          Deactivating your account will sign you out and disable access.
        </p>
        <Button variant="danger" onClick={() => setDeactivateOpen(true)}>
          Deactivate Account
        </Button>
      </Card>

      <ConfirmDialog
        isOpen={deactivateOpen}
        onClose={() => setDeactivateOpen(false)}
        onConfirm={async () => {
          const res = await deactivateUserAccountApi();
          setDeactivateOpen(false);
          if (!res.ok) {
            setToast({
              type: 'error',
              title: 'Deactivation Failed',
              message: res.error || 'Could not deactivate account.',
            });
            return;
          }
          await logout();
          navigate('/login', { replace: true });
        }}
        title="Deactivate Account?"
        description="Are you sure you want to deactivate your account?"
        confirmLabel="Yes, Deactivate"
      />
    </div>
  );
}
