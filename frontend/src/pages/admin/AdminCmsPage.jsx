import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Input, Modal, PageHeader, Toast } from '../../components/common';
import {
  fetchAdminSettingApi,
  saveAdminSettingApi,
} from '../../services/platformApi';

const DEFAULT_CMS = {
  heroHeadline: 'Find Your Perfect Voice for Every Occasion',
  heroSubheadline:
    'Discover verified playback singers, Sufi ensembles, classical maestros, and live bands for weddings, concerts, and corporate events.',
  featuredTitle: 'Featured Singers',
  aboutIntro:
    'SingerHire connects event organizers with verified vocalists across India.',
  contactEmail: 'hello@singerhire.com',
  contactPhone: '+91 98765 43210',
  contactAddress: 'Mumbai, Maharashtra, India',
};

export default function AdminCmsPage() {
  const [cms, setCms] = useState(DEFAULT_CMS);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetchAdminSettingApi('cms');
      if (!active) return;
      if (res.ok && res.data?.value) {
        setCms((prev) => ({ ...prev, ...res.data.value }));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!cms.heroHeadline.trim() || !cms.contactEmail.trim()) {
      setToast({
        type: 'error',
        title: 'Required Fields',
        message: 'Hero headline and contact email are required.',
      });
      return;
    }
    setSaving(true);
    const res = await saveAdminSettingApi('cms', cms);
    setSaving(false);
    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Save Failed',
        message: res.error || 'Unable to save CMS content.',
      });
      return;
    }
    setToast({
      type: 'success',
      title: 'CMS Updated',
      message: 'Public website content has been saved to MySQL.',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="CMS & Public Pages"
        description="Manage homepage copy, FAQ knowledge base, and public legal/contact details."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col justify-between gap-3">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-success text-xs font-semibold">
              Published
            </span>
            <h2 className="text-base font-bold text-text-main mt-3">Homepage Content</h2>
            <p className="text-xs text-text-muted mt-1">
              Hero headline, about intro, and public contact details below.
            </p>
          </div>
          <Link to="/" className="text-xs font-semibold text-primary hover:underline">
            View Live Homepage &rarr;
          </Link>
        </div>

        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col justify-between gap-3">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-success text-xs font-semibold">
              Published
            </span>
            <h2 className="text-base font-bold text-text-main mt-3">FAQ Knowledge Base</h2>
            <p className="text-xs text-text-muted mt-1">
              Categorized questions across User, Singer, Hiring, and Account.
            </p>
          </div>
          <Link to="/faq" className="text-xs font-semibold text-primary hover:underline">
            View Public FAQ &rarr;
          </Link>
        </div>

        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col justify-between gap-3">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-primary text-xs font-semibold">
              Legal Docs
            </span>
            <h2 className="text-base font-bold text-text-main mt-3">
              Terms, Privacy &amp; Cancellation
            </h2>
            <p className="text-xs text-text-muted mt-1">
              Public marketplace terms, privacy policy, and refund rules.
            </p>
          </div>
          <Link to="/terms" className="text-xs font-semibold text-primary hover:underline">
            View Legal Pages &rarr;
          </Link>
        </div>
      </div>

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <Card title="Public Content">
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Homepage Hero Headline *"
            value={cms.heroHeadline}
            onChange={(e) => setCms({ ...cms, heroHeadline: e.target.value })}
          />
          <Input
            label="About Page Intro"
            value={cms.aboutIntro}
            onChange={(e) => setCms({ ...cms, aboutIntro: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Contact Email *"
              value={cms.contactEmail}
              onChange={(e) => setCms({ ...cms, contactEmail: e.target.value })}
            />
            <Input
              label="Contact Phone"
              value={cms.contactPhone}
              onChange={(e) => setCms({ ...cms, contactPhone: e.target.value })}
            />
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={() => setPreviewOpen(true)}>
              Preview
            </Button>
            <Button type="submit" variant="primary">
              Save CMS Content
            </Button>
          </div>
        </form>
      </Card>

      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="CMS Content Preview"
      >
        <div className="space-y-3 text-sm">
          <p><span className="font-semibold">Hero Headline:</span> {cms.heroHeadline}</p>
          <p><span className="font-semibold">About Intro:</span> {cms.aboutIntro}</p>
          <p><span className="font-semibold">Contact:</span> {cms.contactEmail} • {cms.contactPhone}</p>
        </div>
      </Modal>
    </div>
  );
}
