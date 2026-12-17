import { useEffect, useState } from 'react';
import { Button, Card, Input, PageHeader, Toast } from '../../components/common';
import {
  fetchAdminSettingApi,
  saveAdminSettingApi,
} from '../../services/platformApi';

const DEFAULT_PLATFORM_SETTINGS = {
  platformName: 'SingerHire',
  supportEmail: 'hello@singerhire.com',
  instagram: 'https://instagram.com/singerhire',
  youtube: 'https://youtube.com/@singerhire',
};

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(DEFAULT_PLATFORM_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetchAdminSettingApi('platform');
      if (!active) return;
      if (res.ok && res.data?.value) {
        setSettings((prev) => ({ ...prev, ...res.data.value }));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const res = await saveAdminSettingApi('platform', settings);
    setSaving(false);
    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Save Failed',
        message: res.error || 'Unable to save platform settings.',
      });
      return;
    }
    setToast({
      type: 'success',
      title: 'Settings Saved',
      message: 'Platform settings saved to MySQL.',
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Platform Settings"
        description="Configure global platform name, support email, and social links."
      />

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <Card title="General Settings">
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Platform Name"
            value={settings.platformName}
            onChange={(e) =>
              setSettings({ ...settings, platformName: e.target.value })
            }
          />
          <Input
            label="Support Email"
            value={settings.supportEmail}
            onChange={(e) =>
              setSettings({ ...settings, supportEmail: e.target.value })
            }
          />
          <Input
            label="Instagram URL"
            value={settings.instagram}
            onChange={(e) =>
              setSettings({ ...settings, instagram: e.target.value })
            }
          />
          <Input
            label="YouTube URL"
            value={settings.youtube}
            onChange={(e) =>
              setSettings({ ...settings, youtube: e.target.value })
            }
          />
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
