import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Toast,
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
            <div className="rounded-xl border border-border bg-background p-4 text-left text-sm space-y-1">
              <p>
                <span className="text-text-muted">Singer:</span>{' '}
                <span className="font-medium text-text-main">{singer.name}</span>
              </p>
              <p>
                <span className="text-text-muted">Event:</span>{' '}
                {createdReq.eventType} on {createdReq.eventDate} at{' '}
                {createdReq.venueName}, {createdReq.city}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to={`/user/requests/${createdReq.id}`}>
                <Button variant="primary">View Request</Button>
              </Link>
              <Link to="/explore-singers">
                <Button variant="outline">Back to Explore</Button>
              </Link>
            </div>
          </div>
        </Card>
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
