import { useEffect, useState } from 'react';
import { Button, Card, Input, PageHeader, Toast } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import {
  changePasswordApi,
  fetchSingerSettingsApi,
  updateSingerSettingsApi,
} from '../../services/platformApi';

export default function SingerSettingsPage() {
  const { logout } = useAuth();
  const [settings, setSettings] = useState({
    enquiryAlerts: true,
    bookingReminders: true,
  });
  const [loading, setLoading] = useState(true);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const res = await fetchSingerSettingsApi();
      if (!active) return;
      if (res.ok && res.data?.settings) {
        setSettings({
          enquiryAlerts: Boolean(res.data.settings.enquiryAlerts ?? true),
          bookingReminders: Boolean(res.data.settings.bookingReminders ?? true),
        });
      } else if (!res.ok) {
        setToast({
          type: 'error',
          title: 'Load Failed',
          message: res.error || 'Unable to load singer settings.',
        });
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggle = async (key) => {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    const res = await updateSingerSettingsApi(next);
    if (res.ok) {
      setToast({
        type: 'info',
        title: 'Preferences Saved',
        message: 'Notification preferences updated.',
      });
    } else {
      setSettings(settings);
      setToast({
        type: 'error',
        title: 'Update Failed',
        message: res.error || 'Unable to save notification preferences.',
      });
    }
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
      message: 'Your password has been updated.',
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Singer Settings"
        description="Manage your account security and notification preferences."
      />

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <Card title="Notification Preferences">
        <div className="space-y-3 text-sm">
          <label className="flex items-center justify-between cursor-pointer">
            <span>New enquiry alerts</span>
            <input
              type="checkbox"
              disabled={loading}
              checked={settings.enquiryAlerts}
              onChange={() => toggle('enquiryAlerts')}
              className="h-4 w-4 rounded border-border text-primary"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Booking reminders</span>
            <input
              type="checkbox"
              disabled={loading}
              checked={settings.bookingReminders}
              onChange={() => toggle('bookingReminders')}
              className="h-4 w-4 rounded border-border text-primary"
            />
          </label>
        </div>
      </Card>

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
