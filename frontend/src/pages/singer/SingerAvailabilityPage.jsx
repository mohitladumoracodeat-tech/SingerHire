import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Toast,
} from '../../components/common';
import {
  fetchSingerAvailabilityApi,
  saveSingerAvailabilityDateApi,
} from '../../services/platformApi';

export default function SingerAvailabilityPage() {
  const [bookedDates, setBookedDates] = useState(new Set());
  const [pendingDates, setPendingDates] = useState(new Set());
  const [bookings, setBookings] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date(2026, 11, 1));
  const [availability, setAvailability] = useState({});
  const [selectedDay, setSelectedDay] = useState(null);
  const [draftStatus, setDraftStatus] = useState('Available');
  const [draftNote, setDraftNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetchSingerAvailabilityApi();
      if (!active || !res.ok || !res.data) return;
      const availMap = {};
      (res.data.dates || []).forEach((d) => {
        availMap[d.eventDate] = {
          status: d.status === 'Blocked' ? 'Unavailable' : 'Available',
          note: d.note || '',
        };
      });
      const bList = res.data.bookings || [];
      setAvailability(availMap);
      setBookings(bList);
      setBookedDates(
        new Set(bList.filter((b) => b.status === 'Accepted').map((b) => b.eventDate))
      );
      setPendingDates(
        new Set(bList.filter((b) => b.status === 'Pending').map((b) => b.eventDate))
      );
    })();
    return () => {
      active = false;
    };
  }, []);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = currentDate.toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const formatKey = (day) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(
      2,
      '0'
    )}`;

  const selectDay = (day) => {
    const key = formatKey(day);
    setSelectedDay(key);
    setDraftStatus(availability[key]?.status || 'Available');
    setDraftNote(availability[key]?.note || '');
  };

  const isSelectedBooked = selectedDay ? bookedDates.has(selectedDay) : false;
  const savedStatus = selectedDay
    ? availability[selectedDay]?.status || 'Available'
    : 'Available';
  const savedNote = selectedDay ? availability[selectedDay]?.note || '' : '';
  const hasChanges =
    Boolean(selectedDay) &&
    !isSelectedBooked &&
    (draftStatus !== savedStatus || draftNote !== savedNote);

  const handleStageStatus = (status) => {
    if (!selectedDay) return;
    if (isSelectedBooked) {
      setToast({
        type: 'error',
        title: 'Date Booked',
        message: 'Booked dates cannot be marked Available or Unavailable.',
      });
      return;
    }
    setDraftStatus(status);
  };

  const handleSaveDay = async () => {
    if (!selectedDay || !hasChanges || saving) return;
    setSaving(true);
    const apiStatus = draftStatus === 'Unavailable' ? 'Blocked' : 'Available';
    const res = await saveSingerAvailabilityDateApi(
      selectedDay,
      apiStatus,
      draftNote
    );
    setSaving(false);

    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Save Failed',
        message: res.error || 'Unable to update availability.',
      });
      return;
    }

    setAvailability((prev) => ({
      ...prev,
      [selectedDay]: { status: draftStatus, note: draftNote },
    }));
    setToast({
      type: 'success',
      title: 'Availability Saved',
      message: `${selectedDay} saved as ${draftStatus}.`,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Availability Calendar"
        description="Select a date, adjust status or note, and click Save."
      />

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-text-main">
              {monthLabel}
            </h3>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const key = formatKey(day);
              const isBooked = bookedDates.has(key);
              const isSelected = selectedDay === key;
              const state = isBooked
                ? 'Booked'
                : isSelected
                  ? draftStatus
                  : availability[key]?.status || 'Available';

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => selectDay(day)}
                  className={`h-12 rounded-xl border text-xs font-medium flex flex-col items-center justify-center transition-colors cursor-pointer ${
                    isSelected ? 'ring-2 ring-primary' : ''
                  } ${
                    state === 'Booked'
                      ? 'bg-blue-50 border-blue-200 text-primary'
                      : state === 'Unavailable'
                        ? 'bg-red-50 border-red-200 text-danger'
                        : 'bg-emerald-50/60 border-emerald-200 text-success'
                  }`}
                >
                  <span>{day}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-4 text-xs text-text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-success" /> Available
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-danger" /> Unavailable
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Confirmed Booking ({bookedDates.size})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-warning" /> Pending Request ({pendingDates.size})
            </span>
          </div>
          {bookings.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border space-y-2">
              <p className="text-xs font-semibold text-text-main">
                Upcoming Booking &amp; Enquiry Dates
              </p>
              <div className="space-y-1.5">
                {bookings.slice(0, 6).map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between text-xs rounded-xl bg-background px-3 py-2 border border-border"
                  >
                    <span className="text-text-main font-medium">
                      {b.eventDate} &bull; {b.eventType} ({b.venueName}, {b.city})
                    </span>
                    <Badge status={b.status}>{b.status}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card title="Selected Date">
          {!selectedDay ? (
            <p className="text-sm text-text-muted">
              Click any date on the calendar to view or update its status.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-text-main">
                  {selectedDay}
                </p>
                <Badge
                  status={
                    isSelectedBooked
                      ? 'Accepted'
                      : draftStatus === 'Unavailable'
                        ? 'Rejected'
                        : 'Approved'
                  }
                >
                  {isSelectedBooked ? 'Booked' : draftStatus}
                </Badge>
              </div>
              <Input
                label="Short Note"
                placeholder="Travel day, evening slot free..."
                disabled={isSelectedBooked}
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
              />
              <div className="flex gap-2">
                <Button
                  variant={draftStatus === 'Available' ? 'primary' : 'outline'}
                  size="sm"
                  className="flex-1"
                  disabled={isSelectedBooked}
                  onClick={() => handleStageStatus('Available')}
                >
                  Mark Available
                </Button>
                <Button
                  variant={draftStatus === 'Unavailable' ? 'danger' : 'outline'}
                  size="sm"
                  className="flex-1"
                  disabled={isSelectedBooked}
                  onClick={() => handleStageStatus('Unavailable')}
                >
                  Unavailable
                </Button>
              </div>
              {hasChanges && (
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full"
                  loading={saving}
                  onClick={handleSaveDay}
                >
                  Save Changes
                </Button>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
