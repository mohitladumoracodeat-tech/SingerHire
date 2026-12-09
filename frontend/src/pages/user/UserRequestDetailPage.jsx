import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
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
  cancelUserRequest,
  getUserRequestById,
} from '../../utils/hiringRequests';

export default function UserRequestDetailPage() {
  const { requestId } = useParams();
  const { user } = useAuth();
  const [request, setRequest] = useState(() =>
    getUserRequestById(user?.id, requestId)
  );
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  if (!request) {
    return (
      <EmptyState
        title="Request not found"
        description="This hiring request does not exist or belongs to another account."
        actionLabel="Back to Requests"
        onAction={() => (window.location.href = '/user/requests')}
      />
    );
  }

  const canCancel =
    request.status === 'Pending' || request.status === 'Accepted';

  const handleConfirmCancel = (e) => {
    e.preventDefault();
    const updated = cancelUserRequest(
      user.id,
      request.id,
      reason.trim() || 'Cancelled by user'
    );
    setRequest(updated);
    setCancelOpen(false);
    setToastMsg('Hiring request has been cancelled.');
  };

  const timelineSteps = [
    {
      title: 'Request Submitted',
      timestamp: request.submittedAt,
      status: 'done',
    },
    {
      title:
        request.status === 'Pending'
          ? 'Awaiting Singer Response'
          : `Status: ${request.status}`,
      status: request.status === 'Pending' ? 'current' : 'done',
    },
  ];

  return (
    <div className="max-w-4xl space-y-6">
      <Link
        to="/user/requests"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-text-main"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Hiring Requests
      </Link>

      <PageHeader
        title={`Request ${request.reference}`}
        description={`Submitted on ${request.submittedAt}`}
        actions={<Badge status={request.status} />}
      />

      {toastMsg && (
        <Toast
          type="info"
          title="Status Updated"
          message={toastMsg}
          onClose={() => setToastMsg('')}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card title="Event & Singer Details" className="md:col-span-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-text-muted">Singer</p>
              <p className="font-semibold text-text-main">{request.singerName}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Event Type</p>
              <p className="font-medium text-text-main">{request.eventType}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Date &amp; Time</p>
              <p className="font-medium text-text-main">
                {request.eventDate} • {request.startTime}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Venue</p>
              <p className="font-medium text-text-main">
                {request.venueName}, {request.city}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Budget Range</p>
              <p className="font-medium text-text-main">{request.budgetRange}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Contact</p>
              <p className="font-medium text-text-main">{request.contactDetails}</p>
            </div>
          </div>
          {request.specialRequirements && (
            <div className="mt-4 pt-4 border-t border-border text-sm">
              <p className="text-xs text-text-muted">Special Requirements</p>
              <p className="text-text-main mt-0.5">{request.specialRequirements}</p>
            </div>
          )}
          {request.cancellationReason && (
            <div className="mt-4 pt-4 border-t border-border text-sm">
              <p className="text-xs text-danger">Cancellation Reason</p>
              <p className="text-text-main mt-0.5">{request.cancellationReason}</p>
            </div>
          )}
        </Card>

        <Card title="Status Timeline">
          <StatusTimeline steps={timelineSteps} />
          {canCancel && (
            <Button
              variant="danger"
              size="sm"
              className="w-full mt-6"
              onClick={() => setCancelOpen(true)}
            >
              Cancel Request
            </Button>
          )}
        </Card>
      </div>

      <Modal
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel Hiring Request"
        description="Please provide a brief reason for cancelling this request."
      >
        <form onSubmit={handleConfirmCancel} className="space-y-4">
          <Input
            label="Cancellation Reason"
            placeholder="Event date postponed..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Keep Request
            </Button>
            <Button type="submit" variant="danger">
              Confirm Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
