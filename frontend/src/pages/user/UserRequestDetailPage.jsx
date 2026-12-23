import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DemoQrPaymentModal,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  PaymentStatusBadge,
  StatusTimeline,
  Toast,
  formatPaymentMethod,
} from '../../components/common';
import {
  cancelMyHiringRequestApi,
  fetchHiringRequestByIdApi,
} from '../../services/hiringRequestApi';
import { fetchMyReviewsApi } from '../../services/platformApi';

export default function UserRequestDetailPage() {
  const { requestId } = useParams();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [res, revRes] = await Promise.all([
        fetchHiringRequestByIdApi(requestId),
        fetchMyReviewsApi(),
      ]);
      if (!active) return;
      if (!res.ok) {
        setLoadError(res.error || 'This hiring request does not exist or belongs to another account.');
        setRequest(null);
      } else {
        setRequest(res.request);
        setLoadError('');
        if (revRes.ok && Array.isArray(revRes.data?.reviews)) {
          setHasReviewed(
            revRes.data.reviews.some(
              (r) => String(r.hiring_request_id || r.hiringRequestId) === String(res.request.id)
            )
          );
        }
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [requestId]);

  if (loading) {
    return (
      <div className="max-w-4xl rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
        Loading hiring request details...
      </div>
    );
  }

  if (!request) {
    return (
      <EmptyState
        title="Request not found"
        description={
          loadError ||
          'This hiring request does not exist or belongs to another account.'
        }
        actionLabel="Back to Requests"
        onAction={() => navigate('/user/requests')}
      />
    );
  }

  const canCancel =
    request.status === 'Pending' || request.status === 'Accepted';

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const res = await cancelMyHiringRequestApi(
      request.id,
      reason.trim() || 'Cancelled by user'
    );
    setSubmitting(false);

    if (!res.ok) {
      setToastMsg(res.error || 'Failed to cancel hiring request.');
      return;
    }

    setRequest(res.request);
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
          {request.payment && (
            <div className="mt-4 pt-4 border-t border-border text-sm space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                Payment Details
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-text-muted">Method</p>
                  <p className="font-medium text-text-main">
                    {formatPaymentMethod(request.payment.paymentMethod)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Amount</p>
                  <p className="font-semibold text-text-main">
                    ₹{Number(request.payment.amount || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Payment Status</p>
                  <div className="mt-0.5">
                    <PaymentStatusBadge payment={request.payment} />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Transaction Ref</p>
                  <p className="font-mono text-xs text-text-main">
                    {request.payment.transactionReference || '—'}
                  </p>
                </div>
              </div>
              {request.payment.paymentMethod === 'online_demo' &&
                request.payment.paymentStatus === 'pending' &&
                !['Cancelled', 'Rejected'].includes(request.status) && (
                  <div className="pt-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setDemoModalOpen(true)}
                    >
                      Pay Now (Demo QR)
                    </Button>
                  </div>
                )}
            </div>
          )}
        </Card>

        <Card title="Status Timeline">
          <StatusTimeline steps={timelineSteps} />
          {request.status === 'Completed' && (
            <div className="mt-6">
              {hasReviewed ? (
                <div className="flex items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  Reviewed
                </div>
              ) : (
                <Link
                  to={`/singers/${request.singerKey || request.singerId || request.singer_user_id}#write-a-review`}
                  className="block"
                >
                  <Button variant="primary" size="sm" className="w-full">
                    Write a Review
                  </Button>
                </Link>
              )}
            </div>
          )}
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

      <DemoQrPaymentModal
        isOpen={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        booking={request}
        payment={request.payment}
        onPaymentSuccess={(updatedPayment) => {
          setRequest((prev) =>
            prev ? { ...prev, payment: updatedPayment } : prev
          );
          setToastMsg('Demo payment completed (Paid (Demo)).');
        }}
      />
    </div>
  );
}
