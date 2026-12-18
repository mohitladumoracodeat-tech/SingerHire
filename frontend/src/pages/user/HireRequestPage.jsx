import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import {
  Button,
  Card,
  DemoQrPaymentModal,
  EmptyState,
  Input,
  PageHeader,
  PaymentStatusBadge,
  Select,
  Toast,
  formatPaymentMethod,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { fetchPublicSingersApi } from '../../services/platformApi';
import { normalizePublicSinger } from '../../utils/singerMapper';
import { createHiringRequestApi } from '../../services/hiringRequestApi';

const TODAY = new Date().toISOString().slice(0, 10);

export default function HireRequestPage() {
  const { singerId } = useParams();
  const { user } = useAuth();
  const [singers, setSingers] = useState([]);
  const [loadingSingers, setLoadingSingers] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedSingerId, setSelectedSingerId] = useState(singerId || '');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingSingers(true);
      const res = await fetchPublicSingersApi();
      if (!active) return;
      if (res.ok && res.data?.singers) {
        const list = res.data.singers.map(normalizePublicSinger);
        setSingers(list);
        if (!singerId && list.length > 0) {
          setSelectedSingerId((prev) => prev || list[0].id);
        }
        setLoadError('');
      } else {
        setLoadError(res.error || 'Failed to load singers.');
      }
      setLoadingSingers(false);
    })();
    return () => {
      active = false;
    };
  }, [singerId]);

  const singer = singers.find((s) => String(s.id) === String(singerId || selectedSingerId));

  const [step, setStep] = useState('form'); // form | review | done
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdReq, setCreatedReq] = useState(null);
  const [showDemoModal, setShowDemoModal] = useState(false);

  const [form, setForm] = useState({
    eventType: 'Wedding',
    eventDate: '',
    startTime: '19:00',
    duration: '2 hours',
    venueName: '',
    city: '',
    venueAddress: '',
    expectedAudience: '',
    budgetRange: '₹25,000 - ₹50,000',
    requiredLanguage: 'Hindi',
    specialRequirements: '',
    contactDetails: `${user?.name || ''} • ${user?.mobile || ''}`,
    paymentMethod: 'offline',
  });

  if (loadingSingers) {
    return (
      <div className="max-w-3xl py-12 text-center text-sm text-text-muted">
        Loading singer details...
      </div>
    );
  }

  if (loadError) {
    return (
      <EmptyState
        title="Unable to load singers"
        description={loadError}
        actionLabel="Explore Singers"
        onAction={() => (window.location.href = '/explore-singers')}
      />
    );
  }

  if (!singer) {
    return (
      <EmptyState
        title="Singer not found"
        description="Please select a valid singer to send a hiring request."
        actionLabel="Explore Singers"
        onAction={() => (window.location.href = '/explore-singers')}
      />
    );
  }

  const today = TODAY;

  const handleReview = (e) => {
    e.preventDefault();
    setError('');
    if (
      !form.eventDate ||
      !form.venueName.trim() ||
      !form.city.trim() ||
      !form.contactDetails.trim()
    ) {
      setError('Please fill all required event and venue fields.');
      return;
    }
    if (form.eventDate < today) {
      setError('Event date cannot be in the past.');
      return;
    }
    setStep('review');
  };

  const handleConfirmSubmit = async () => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    const res = await createHiringRequestApi({
      singerId: singer.id,
      singerName: singer.name,
      singerCity: singer.city,
      ...form,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Failed to submit hiring request.');
      return;
    }

    setCreatedReq(res.request);
    setStep('done');
    if (res.request?.payment?.paymentMethod === 'online_demo') {
      setShowDemoModal(true);
    }
  };

  if (step === 'done' && createdReq) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <div className="text-center space-y-4 py-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-success">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold text-text-main">
              Hiring Request Submitted!
            </h1>
            <p className="text-sm text-text-muted">
              Reference:{' '}
              <span className="font-semibold text-text-main">
                {createdReq.reference}
              </span>
            </p>
            <div className="rounded-xl border border-border bg-background p-4 text-left text-sm space-y-1.5">
              <p>
                <span className="text-text-muted">Singer:</span>{' '}
                <span className="font-medium text-text-main">{singer.name}</span>
              </p>
              <p>
                <span className="text-text-muted">Event:</span>{' '}
                {createdReq.eventType} on {createdReq.eventDate} at{' '}
                {createdReq.venueName}, {createdReq.city}
              </p>
              {createdReq.payment && (
                <>
                  <p>
                    <span className="text-text-muted">Payment Method:</span>{' '}
                    <span className="font-medium text-text-main">
                      {formatPaymentMethod(createdReq.payment.paymentMethod)}
                    </span>
                  </p>
                  <p>
                    <span className="text-text-muted">Amount:</span>{' '}
                    <span className="font-semibold text-text-main">
                      ₹{Number(createdReq.payment.amount || 0).toLocaleString('en-IN')}
                    </span>
                  </p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <span className="text-text-muted">Payment Status:</span>
                    <PaymentStatusBadge payment={createdReq.payment} />
                  </div>
                </>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {createdReq.payment?.paymentMethod === 'online_demo' &&
                createdReq.payment?.paymentStatus !== 'paid' && (
                  <Button
                    variant="primary"
                    onClick={() => setShowDemoModal(true)}
                  >
                    Pay Now (Demo QR)
                  </Button>
                )}
              <Link to={`/user/requests/${createdReq.id}`}>
                <Button
                  variant={
                    createdReq.payment?.paymentMethod === 'online_demo' &&
                    createdReq.payment?.paymentStatus !== 'paid'
                      ? 'outline'
                      : 'primary'
                  }
                >
                  View Request
                </Button>
              </Link>
              <Link to="/explore-singers">
                <Button variant="outline">Back to Explore</Button>
              </Link>
            </div>
          </div>
        </Card>

        <DemoQrPaymentModal
          isOpen={showDemoModal}
          onClose={() => setShowDemoModal(false)}
          booking={createdReq}
          payment={createdReq.payment}
          onPaymentSuccess={(updatedPayment) =>
            setCreatedReq((prev) =>
              prev ? { ...prev, payment: updatedPayment } : prev
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title={`Hire ${singer.name}`}
        description={`${singer.city} • ${singer.genres.join(', ')} • Starting ₹${singer.startingFee.toLocaleString('en-IN')}`}
      />

      {!singerId && (
        <Card title="Select Singer">
          <Select
            label="Singer"
            options={singers.map((s) => ({
              value: s.id,
              label: `${s.name} — ${s.city} (₹${s.startingFee.toLocaleString('en-IN')})`,
            }))}
            value={selectedSingerId}
            onChange={setSelectedSingerId}
          />
        </Card>
      )}

      {error && (
        <Toast
          type="error"
          title="Validation Error"
          message={error}
          onClose={() => setError('')}
        />
      )}

      {step === 'form' ? (
        <Card title="Event & Venue Details">
          <form onSubmit={handleReview} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Event Type *"
                options={[
                  { value: 'Wedding', label: 'Wedding' },
                  { value: 'Corporate', label: 'Corporate' },
                  { value: 'Concert', label: 'Concert' },
                  { value: 'Private Party', label: 'Private Party' },
                ]}
                value={form.eventType}
                onChange={(v) => setForm({ ...form, eventType: v })}
                searchable={false}
              />
              <Input
                label="Event Date *"
                type="date"
                min={today}
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
              />
              <Input
                label="Start Time"
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              />
              <Input
                label="Event Duration"
                placeholder="2 hours"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
              />
              <Input
                label="Venue Name *"
                placeholder="Taj Lands End"
                value={form.venueName}
                onChange={(e) => setForm({ ...form, venueName: e.target.value })}
              />
              <Input
                label="City *"
                placeholder="Mumbai"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>

            <Input
              label="Venue Address"
              placeholder="Full venue address"
              value={form.venueAddress}
              onChange={(e) =>
                setForm({ ...form, venueAddress: e.target.value })
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Expected Audience"
                type="number"
                placeholder="150"
                value={form.expectedAudience}
                onChange={(e) =>
                  setForm({ ...form, expectedAudience: e.target.value })
                }
              />
              <Input
                label="Budget Range"
                placeholder="₹25,000 - ₹50,000"
                value={form.budgetRange}
                onChange={(e) =>
                  setForm({ ...form, budgetRange: e.target.value })
                }
              />
              <Input
                label="Required Language"
                placeholder="Hindi, English"
                value={form.requiredLanguage}
                onChange={(e) =>
                  setForm({ ...form, requiredLanguage: e.target.value })
                }
              />
            </div>

            <Input
              label="Special Requirements"
              placeholder="Song preferences, sound setup notes..."
              value={form.specialRequirements}
              onChange={(e) =>
                setForm({ ...form, specialRequirements: e.target.value })
              }
            />

            <Input
              label="Contact Details *"
              value={form.contactDetails}
              onChange={(e) =>
                setForm({ ...form, contactDetails: e.target.value })
              }
            />

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-semibold text-text-main">
                  Payment Method
                </label>
                <span className="text-xs font-medium text-text-muted">
                  Singer Base Rate: ₹{singer.startingFee.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                    form.paymentMethod === 'offline'
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="offline"
                    checked={form.paymentMethod === 'offline'}
                    onChange={() =>
                      setForm({ ...form, paymentMethod: 'offline' })
                    }
                    className="mt-1 accent-primary"
                  />
                  <div>
                    <p className="text-sm font-semibold text-text-main">
                      Offline Payment
                    </p>
                    <p className="text-xs text-text-muted">
                      Pay directly offline; singer confirms payment receipt.
                    </p>
                  </div>
                </label>
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                    form.paymentMethod === 'online_demo'
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="online_demo"
                    checked={form.paymentMethod === 'online_demo'}
                    onChange={() =>
                      setForm({ ...form, paymentMethod: 'online_demo' })
                    }
                    className="mt-1 accent-primary"
                  />
                  <div>
                    <p className="text-sm font-semibold text-text-main">
                      Online Payment (Demo Mode)
                    </p>
                    <p className="text-xs text-text-muted">
                      Simulated QR payment for testing (no real money).
                    </p>
                  </div>
                </label>
              </div>
            </div>

            <Button type="submit" variant="primary">
              Review Request
            </Button>
          </form>
        </Card>
      ) : (
        <Card title="Review Your Hiring Request">
          <div className="space-y-3 text-sm">
            <p>
              <span className="text-text-muted">Singer:</span>{' '}
              <span className="font-semibold text-text-main">{singer.name}</span>
            </p>
            <p>
              <span className="text-text-muted">Event:</span> {form.eventType} on{' '}
              {form.eventDate} at {form.startTime} ({form.duration})
            </p>
            <p>
              <span className="text-text-muted">Venue:</span> {form.venueName},{' '}
              {form.city}
            </p>
            <p>
              <span className="text-text-muted">Budget:</span> {form.budgetRange}
            </p>
            <p>
              <span className="text-text-muted">Contact:</span>{' '}
              {form.contactDetails}
            </p>
            <p>
              <span className="text-text-muted">Payment Method:</span>{' '}
              <span className="font-medium text-text-main">
                {formatPaymentMethod(form.paymentMethod)}
              </span>{' '}
              (₹{singer.startingFee.toLocaleString('en-IN')})
            </p>
          </div>
          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}
          <div className="mt-6 flex gap-3">
            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => setStep('form')}
            >
              Back &amp; Edit
            </Button>
            <Button
              variant="primary"
              disabled={submitting}
              onClick={handleConfirmSubmit}
            >
              {submitting ? 'Submitting...' : 'Submit Hiring Request'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
