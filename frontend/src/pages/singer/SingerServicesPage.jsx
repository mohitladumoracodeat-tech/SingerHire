import { useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Toast,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import {
  getSingerServices,
  saveSingerServices,
} from '../../utils/singerData';

const CATEGORIES = [
  'Wedding',
  'Corporate',
  'Private Party',
  'Festival',
  'Religious Event',
  'Other',
].map((c) => ({ value: c, label: c }));

export default function SingerServicesPage() {
  const { user } = useAuth();
  const [services, setServices] = useState(() => getSingerServices(user?.id));
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [toast, setToast] = useState(null);

  const [form, setForm] = useState({
    title: '',
    category: 'Wedding',
    description: '',
    duration: '2 hours',
    format: 'Solo',
    price: '',
    unit: 'Per Event',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      title: '',
      category: 'Wedding',
      description: '',
      duration: '2 hours',
      format: 'Solo',
      price: '',
      unit: 'Per Event',
    });
    setModalOpen(true);
  };

  const openEdit = (srv) => {
    setEditing(srv);
    setForm({ ...srv, price: String(srv.price) });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.price) {
      setToast({
        type: 'error',
        title: 'Missing Fields',
        message: 'Service title and starting price are required.',
      });
      return;
    }

    const payload = { ...form, price: Number(form.price) };
    const next = editing
      ? services.map((s) => (s.id === editing.id ? { ...s, ...payload } : s))
      : [...services, { id: `srv-${Date.now()}`, ...payload }];

    setServices(next);
    saveSingerServices(user.id, next);
    setModalOpen(false);
    setToast({
      type: 'success',
      title: 'Service Saved',
      message: 'Your service offering has been updated.',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Services & Pricing"
        description="Define your event packages and indicative starting fees."
        actions={
          <Button variant="primary" size="sm" leftIcon={Plus} onClick={openAdd}>
            Add Service
          </Button>
        }
      />

      <Toast
        type="info"
        title="Pricing Note"
        message="Final pricing is agreed directly through the hiring process."
      />

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {services.length === 0 ? (
        <EmptyState
          title="No services added yet"
          description="Add your first service package so clients know what you offer."
          actionLabel="Add Service"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {services.map((srv) => (
            <Card
              key={srv.id}
              title={srv.title}
              subtitle={`${srv.category} • ${srv.format} • ${srv.duration}`}
              headerAction={
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(srv)}
                    className="p-1.5 rounded-lg hover:bg-elevated text-text-muted hover:text-text-main transition-colors cursor-pointer"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteId(srv.id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-danger transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              }
            >
              <p className="text-sm text-text-muted">{srv.description}</p>
              <p className="mt-4 font-display text-xl font-bold text-secondary tabular-nums">
                ₹{Number(srv.price).toLocaleString('en-IN')}{' '}
                <span className="font-sans text-xs font-normal text-text-muted">
                  / {srv.unit}
                </span>
              </p>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Service' : 'Add Service'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Service Title *"
            placeholder="Wedding Sangeet Live"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Event Category"
              options={CATEGORIES}
              value={form.category}
              onChange={(v) => setForm({ ...form, category: v })}
              searchable={false}
            />
            <Select
              label="Format"
              options={[
                { value: 'Solo', label: 'Solo' },
                { value: 'Band', label: 'Band' },
              ]}
              value={form.format}
              onChange={(v) => setForm({ ...form, format: v })}
              searchable={false}
            />
            <Input
              label="Starting Price (₹) *"
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
            <Input
              label="Duration"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
            />
          </div>
          <Input
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Service
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          const next = services.filter((s) => s.id !== deleteId);
          setServices(next);
          saveSingerServices(user.id, next);
          setDeleteId(null);
        }}
        title="Delete Service?"
        description="Are you sure you want to remove this service package?"
        confirmLabel="Delete"
      />
    </div>
  );
}
