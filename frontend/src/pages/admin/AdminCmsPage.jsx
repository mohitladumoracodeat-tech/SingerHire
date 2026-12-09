import { useState } from 'react';
import { Button, Card, Input, Modal, PageHeader, Toast } from '../../components/common';
import { getCmsData, saveCmsData } from '../../utils/adminData';

export default function AdminCmsPage() {
  const [cms, setCms] = useState(getCmsData);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const handleSave = (e) => {
    e.preventDefault();
    if (!cms.heroHeadline.trim() || !cms.contactEmail.trim()) {
      setToast({
        type: 'error',
        title: 'Required Fields',
        message: 'Hero headline and contact email are required.',
      });
      return;
    }
    saveCmsData(cms);
    setToast({
      type: 'success',
      title: 'CMS Updated',
      message: 'Public website content has been saved to localStorage.',
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="CMS Management"
        description="Manage homepage copy, about text, and public contact details."
      />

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
