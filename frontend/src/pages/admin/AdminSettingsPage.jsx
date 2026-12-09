import { useState } from 'react';
import { Button, Card, ConfirmDialog, Input, PageHeader, Toast } from '../../components/common';
import {
  getPlatformSettings,
  savePlatformSettings,
} from '../../utils/adminData';
import { singerhireService } from '../../services/singerhireService';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(getPlatformSettings);
  const [resetOpen, setResetOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const handleSave = (e) => {
    e.preventDefault();
    savePlatformSettings(settings);
    setToast({
      type: 'success',
      title: 'Settings Saved',
      message: 'Platform settings updated.',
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
          <Button type="submit" variant="primary">
            Save Settings
          </Button>
        </form>
      </Card>

      <Card title="Demo Data Management">
        <p className="text-sm text-text-muted mb-4">
          Reset all SingerHire demo data (users, requests, reviews, categories,
          and CMS) back to initial seed state. Your current login session will
          be preserved.
        </p>
        <Button variant="danger" onClick={() => setResetOpen(true)}>
          Reset Demo Data
        </Button>
      </Card>

      <ConfirmDialog
        isOpen={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          singerhireService.resetDemoData();
          setSettings(getPlatformSettings());
          setResetOpen(false);
          setToast({
            type: 'success',
            title: 'Demo Data Reset',
            message: 'All SingerHire demo data has been restored to defaults.',
          });
        }}
        title="Reset Demo Data?"
        description="This will restore all SingerHire mock data to initial defaults without logging you out."
        confirmLabel="Yes, Reset"
      />
    </div>
  );
}
