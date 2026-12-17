import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit2,
  PlayCircle,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ImageUploadField,
  Input,
  Modal,
  PageHeader,
  Select,
  Toast,
} from '../../components/common';
import {
  addSingerPortfolioApi,
  deleteSingerPortfolioApi,
  fetchSingerPortfolioApi,
  updateSingerPortfolioApi,
} from '../../services/platformApi';

const TABS = ['Audio', 'Video', 'Images', 'Performances'];

function mapPortfolioRow(r) {
  return {
    id: r.id,
    type: r.media_type || 'Video',
    title: r.title,
    description: r.description || '',
    url: r.media_url || '',
    imageUrl: r.image_url || '',
    featured: Boolean(r.is_featured),
    displayOrder: r.display_order || 0,
  };
}

export default function SingerPortfolioPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('Video');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [toast, setToast] = useState(null);

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    const res = await fetchSingerPortfolioApi();
    if (res.ok && res.data?.items) {
      setItems(res.data.items.map(mapPortfolioRow));
    } else if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Load Failed',
        message: res.error || 'Unable to load portfolio items.',
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadPortfolio();
  }, [loadPortfolio]);

  const [form, setForm] = useState({
    type: 'Video',
    title: '',
    description: '',
    url: '',
    imageUrl: '',
    imageName: '',
  });

  const filtered = items.filter((i) => i.type === activeTab);

  const openAdd = () => {
    setEditingItem(null);
    setForm({
      type: activeTab,
      title: '',
      description: '',
      url: '',
      imageUrl: '',
      imageName: '',
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      type: item.type,
      title: item.title,
      description: item.description || '',
      url: item.url || '',
      imageUrl: item.imageUrl || '',
      imageName: item.imageName || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.title.trim()) {
      setToast({
        type: 'error',
        title: 'Title Required',
        message: 'Please enter a title for this portfolio item.',
      });
      return;
    }
    if (form.url && !/^https?:\/\/.+/.test(form.url.trim())) {
      setToast({
        type: 'error',
        title: 'Invalid URL',
        message: 'URL must start with http:// or https://',
      });
      return;
    }

    const payload = {
      title: form.title.trim(),
      mediaType: form.type,
      category: form.type,
      mediaUrl: form.url.trim(),
      imageUrl: form.imageUrl,
      description: form.description.trim(),
    };

    setSubmitting(true);
    const res = editingItem
      ? await updateSingerPortfolioApi(editingItem.id, payload)
      : await addSingerPortfolioApi(payload);
    setSubmitting(false);

    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Save Failed',
        message: res.error || 'Unable to save portfolio item.',
      });
      return;
    }

    await loadPortfolio();
    setModalOpen(false);
    setToast({
      type: 'success',
      title: 'Portfolio Updated',
      message: 'Your portfolio item has been saved.',
    });
  };

  const toggleFeatured = async (id) => {
    const target = items.find((i) => i.id === id);
    if (!target) return;
    const nextFeatured = !target.featured;
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, featured: nextFeatured } : i))
    );
    const res = await updateSingerPortfolioApi(id, { isFeatured: nextFeatured });
    if (!res.ok) {
      await loadPortfolio();
      setToast({
        type: 'error',
        title: 'Update Failed',
        message: res.error || 'Unable to update featured status.',
      });
    }
  };

  const moveItem = async (id, dir) => {
    const idx = items.findIndex((i) => i.id === id);
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    setItems(next);
    await Promise.all([
      updateSingerPortfolioApi(next[idx].id, { displayOrder: idx }),
      updateSingerPortfolioApi(next[target].id, { displayOrder: target }),
    ]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio Management"
        description="Showcase your best audio, video, and live performance clips."
        actions={
          <Button variant="secondary" size="sm" leftIcon={Plus} onClick={openAdd}>
            Add Item
          </Button>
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

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab
                ? 'bg-secondary text-white shadow-xs'
                : 'border border-border bg-surface text-text-secondary hover:bg-elevated'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={`No ${activeTab} items yet`}
          description={`Add your first ${activeTab.toLowerCase()} clip to showcase your talent.`}
          actionLabel={`Add ${activeTab}`}
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <Card key={item.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-14 w-14 rounded-xl object-cover border border-border shrink-0"
                    />
                  ) : (
                    <PlayCircle className="h-9 w-9 text-primary shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-main truncate">
                      {item.title}
                    </p>
                    {item.description && (
                      <p className="text-xs text-text-muted mt-0.5">
                        {item.description}
                      </p>
                    )}
                    {item.url && (
                      <p className="text-xs text-primary truncate mt-1">
                        {item.url}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleFeatured(item.id)}
                    aria-label="Toggle featured"
                    className="p-1.5 rounded-lg hover:bg-elevated transition-colors cursor-pointer"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        item.featured
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-text-muted'
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(item.id, -1)}
                    aria-label="Move up"
                    className="p-1.5 rounded-lg hover:bg-elevated text-text-muted hover:text-text-main transition-colors cursor-pointer"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(item.id, 1)}
                    aria-label="Move down"
                    className="p-1.5 rounded-lg hover:bg-elevated text-text-muted hover:text-text-main transition-colors cursor-pointer"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label="Edit"
                    className="p-1.5 rounded-lg hover:bg-elevated text-text-muted hover:text-text-main transition-colors cursor-pointer"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteId(item.id)}
                    aria-label="Delete"
                    className="p-1.5 rounded-lg hover:bg-red-50 text-danger transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Portfolio Item' : 'Add Portfolio Item'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Select
            label="Media Type"
            options={TABS.map((t) => ({ value: t, label: t }))}
            value={form.type}
            onChange={(v) => setForm({ ...form, type: v })}
            searchable={false}
          />
          <Input
            label="Title *"
            placeholder="Sangeet Live Medley"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <Input
            label="Description"
            placeholder="Short description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <ImageUploadField
            label={form.type === 'Images' ? 'Upload Image' : 'Thumbnail Image (Optional)'}
            value={form.imageUrl || ''}
            fileName={form.imageName || ''}
            aspectClass="h-24 w-32"
            onChange={({ dataUrl, fileName }) =>
              setForm((prev) => ({
                ...prev,
                imageUrl: dataUrl,
                imageName: fileName,
              }))
            }
          />
          <Input
            label="Media URL"
            placeholder="https://example.com/clip"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={async () => {
          const res = await deleteSingerPortfolioApi(deleteId);
          setDeleteId(null);
          if (!res.ok) {
            setToast({
              type: 'error',
              title: 'Delete Failed',
              message: res.error || 'Unable to delete portfolio item.',
            });
            return;
          }
          await loadPortfolio();
          setToast({
            type: 'info',
            title: 'Item Deleted',
            message: 'Portfolio item removed.',
          });
        }}
        title="Delete Portfolio Item?"
        description="Are you sure you want to remove this item from your portfolio?"
        confirmLabel="Delete"
      />
    </div>
  );
}
