import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  StatusTimeline,
  Toast,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import {
  getSingerRequests,
  resolveSingerProfileId,
  updateRequestBySinger,
} from '../../utils/hiringRequests';

const TABS = ['All', 'Pending', 'Accepted', 'Rejected', 'Completed'];

export default function SingerEnquiriesPage() {
  const { user } = useAuth();
  const profileId = resolveSingerProfileId(user);
  const [requests, setRequests] = useState(() => getSingerRequests(profileId));
  const [activeTab, setActiveTab] = useState('All');
  const [selected, setSelected] = useState(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [toast, setToast] = useState(null);

  const filtered =
    activeTab === 'All'
      ? requests
      : requests.filter((r) => r.status === activeTab);

  const refresh = () => setRequests(getSingerRequests(profileId));

  const handleAccept = (req) => {
    const updated = updateRequestBySinger(profileId, req.id, {
      status: 'Accepted',
    });
    setSelected(updated);
    refresh();
    setToast({
      type: 'success',
      title: 'Request Accepted',
      message: `Booking ${req.reference} has been accepted.`,
    });
  };

  const handleReject = (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) {
      setToast({
        type: 'error',
        title: 'Reason Required',
        message: 'Please provide a rejection reason.',
      });
      return;
    }
    const updated = updateRequestBySinger(profileId, selected.id, {
      status: 'Rejected',
      rejectionReason: rejectReason.trim(),
    });
    setSelected(updated);
    setRejectOpen(false);
    setRejectReason('');
    refresh();
    setToast({
      type: 'info',
      title: 'Request Rejected',
      message: `Booking ${selected.reference} has been rejected.`,
    });
  };

  const handleSaveNote = () => {
    if (!selected) return;
    const updated = updateRequestBySinger(profileId, selected.id, {
      singerNote: internalNote,
    });
    setSelected(updated);
    refresh();
    setToast({
      type: 'success',
      title: 'Note Saved',
      message: 'Internal note saved for your reference.',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enquiries & Bookings"
        description="Review client hiring requests, accept or reject bookings, and manage notes."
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
          title={`No ${activeTab === 'All' ? '' : activeTab.toLowerCase()} enquiries`}
          description="Client hiring requests matching this filter will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-3">
            {filtered.map((req) => (
              <div
                key={req.id}
                onClick={() => {
                  setSelected(req);
                  setInternalNote(req.singerNote || '');
                }}
                className={`rounded-[18px] border p-4 cursor-pointer transition-colors ${
                  selected?.id === req.id
                    ? 'border-secondary bg-secondary-container/60'
                    : 'border-border bg-surface hover:border-secondary/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-text-main">
                    {req.eventType} • {req.city}
                  </p>
                  <Badge status={req.status} />
                </div>
                <p className="text-xs text-text-muted mt-1">
                  {req.eventDate} • {req.reference}
                </p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-2">
            {!selected ? (
              <EmptyState
                title="Select an enquiry"
                description="Click any enquiry on the left to view full details and take action."
              />
            ) : (
              <Card
                title={`${selected.eventType} — ${selected.reference}`}
                subtitle={`Submitted ${selected.submittedAt}`}
                headerAction={<Badge status={selected.status} />}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-text-muted">Client Contact</p>
                    <p className="font-medium text-text-main">
                      {selected.contactDetails}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-text-muted">Date &amp; Time</p>
                    <p className="font-medium text-text-main">
                      {selected.eventDate} • {selected.startTime}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-text-muted">Venue</p>
                    <p className="font-medium text-text-main">
                      {selected.venueName}, {selected.city}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-text-muted">Budget</p>
                    <p className="font-medium text-text-main">
                      {selected.budgetRange}
                    </p>
                  </div>
                </div>

                {selected.status === 'Pending' && (
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleAccept(selected)}
                    >
                      Accept Request
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setRejectOpen(true)}
                    >
                      Reject Request
                    </Button>
                  </div>
                )}

                <div className="mt-6 pt-6 border-t border-border space-y-3">
                  <Input
                    label="Internal Note (Private to you)"
                    placeholder="Add preparation or sound-check notes..."
                    value={internalNote}
                    onChange={(e) => setInternalNote(e.target.value)}
                  />
                  <Button variant="outline" size="sm" onClick={handleSaveNote}>
                    Save Note
                  </Button>
                </div>

                <div className="mt-6 pt-6 border-t border-border">
                  <StatusTimeline
                    steps={[
                      {
                        title: 'Enquiry Received',
                        timestamp: selected.submittedAt,
                        status: 'done',
                      },
                      {
                        title: `Status: ${selected.status}`,
                        status: selected.status === 'Pending' ? 'current' : 'done',
                      },
                    ]}
                  />
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Reject Enquiry"
        description="Please provide a reason for rejecting this booking request."
      >
        <form onSubmit={handleReject} className="space-y-4">
          <Input
            label="Rejection Reason *"
            placeholder="Already booked for another event on this date"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger">
              Confirm Reject
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
