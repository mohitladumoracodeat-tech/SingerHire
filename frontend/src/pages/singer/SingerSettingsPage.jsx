import { useState } from 'react';
import { Button, Card, Input, PageHeader, Toast } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { getSingerSettings, saveSingerSettings } from '../../utils/singerData';

export default function SingerSettingsPage() {
  const { user, logout } = useAuth();
  const [settings, setSettings] = useState(() => getSingerSettings(user?.id));
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [toast, setToast] = useState(null);

  const toggle = (key) => {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    saveSingerSettings(user.id, next);
    setToast({
      type: 'info',
      title: 'Preferences Saved',
      message: 'Notification preferences updated.',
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
      message: 'Your demo password has been updated.',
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
              checked={settings.enquiryAlerts}
              onChange={() => toggle('enquiryAlerts')}
              className="h-4 w-4 rounded border-border text-primary"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Booking reminders</span>
            <input
              type="checkbox"
              checked={settings.bookingReminders}
              onChange={() => toggle('bookingReminders')}
              className="h-4 w-4 rounded border-border text-primary"
            />
          </label>
        </div>
      </Card>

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
