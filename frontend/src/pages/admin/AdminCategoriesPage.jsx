import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Toast,
} from '../../components/common';
import {
  createAdminCategoryApi,
  fetchAdminCategoriesApi,
  updateAdminCategoryApi,
} from '../../services/platformApi';

const PER_PAGE = 10;

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmToggle, setConfirmToggle] = useState(null);
  const [name, setName] = useState('');
  const [type, setType] = useState('Genre');
  const [toast, setToast] = useState(null);

  const loadCategories = useCallback(async () => {
    const res = await fetchAdminCategoriesApi();
    if (res.ok && res.data?.categories) {
      setCategories(res.data.categories);
    } else if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Load Failed',
        message: res.error || 'Unable to load categories.',
      });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCategories();
  }, [loadCategories]);

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const openAdd = () => {
    setEditing(null);
    setName('');
    setType('Genre');
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setName(cat.name);
    setType(cat.type);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setToast({
        type: 'error',
        title: 'Name Required',
        message: 'Category name cannot be empty.',
      });
      return;
    }
    const duplicate = categories.some(
      (c) =>
        c.name.toLowerCase() === trimmed.toLowerCase() &&
        c.id !== editing?.id
    );
    if (duplicate) {
      setToast({
        type: 'error',
        title: 'Duplicate Category',
        message: `"${trimmed}" already exists.`,
      });
      return;
    }

    const res = editing
      ? await updateAdminCategoryApi(editing.id, { name: trimmed, type })
      : await createAdminCategoryApi({ name: trimmed, type });
    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Save Failed',
        message: res.error || 'Unable to save category.',
      });
      return;
    }

    await loadCategories();
    setModalOpen(false);
    setToast({
      type: 'success',
      title: 'Category Saved',
      message: `${trimmed} has been saved.`,
    });
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'type', label: 'Type' },
    {
      key: 'active',
      label: 'Status',
      render: (val) => (
        <Badge status={val ? 'Approved' : 'Suspended'}>
          {val ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'id',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
            Edit
          </Button>
          <Button
            size="sm"
            variant={row.active ? 'danger' : 'primary'}
            onClick={() => setConfirmToggle(row)}
          >
            {row.active ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories & Master Data"
        description="Manage genres, event types, cities, and languages."
        actions={
          <Button variant="primary" size="sm" leftIcon={Plus} onClick={openAdd}>
            Add Category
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

      <SearchInput
        value={query}
        onChange={(v) => {
          setQuery(v);
          setPage(1);
        }}
        placeholder="Search categories..."
        className="max-w-xs"
      />

      {(() => {
        const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
        const safePage = Math.min(page, totalPages);
        const paginated = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
        return (
          <>
            <DataTable columns={columns} data={paginated} />
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={PER_PAGE}
              onPageChange={setPage}
            />
          </>
        );
      })()}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Add Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Category Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Select
            label="Type"
            options={[
              { value: 'Genre', label: 'Genre' },
              { value: 'Event Type', label: 'Event Type' },
              { value: 'City', label: 'City' },
              { value: 'Language', label: 'Language' },
            ]}
            value={type}
            onChange={setType}
            searchable={false}
          />
          <div className="flex justify-end gap-2">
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
        isOpen={Boolean(confirmToggle)}
        onClose={() => setConfirmToggle(null)}
        onConfirm={async () => {
          const res = await updateAdminCategoryApi(confirmToggle.id, {
            active: !confirmToggle.active,
          });
          setConfirmToggle(null);
          if (!res.ok) {
            setToast({
              type: 'error',
              title: 'Update Failed',
              message: res.error || 'Unable to toggle category.',
            });
            return;
          }
          await loadCategories();
          setToast({
            type: 'info',
            title: 'Category Updated',
            message: 'Category status changed.',
          });
        }}
        title={`${confirmToggle?.active ? 'Deactivate' : 'Activate'} Category?`}
        description={
          confirmToggle
            ? confirmToggle.active
              ? `Warning: Deactivating "${confirmToggle.name}" may affect singer discovery filters. Confirm deactivation?`
              : `Confirm activating "${confirmToggle.name}"?`
            : ''
        }
        confirmLabel="Confirm"
      />
    </div>
  );
}
