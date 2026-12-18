import { useState } from 'react';
import { CheckCircle2, QrCode, ShieldAlert } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { PaymentStatusBadge } from './PaymentStatusBadge';
import { simulateDemoPaymentApi } from '../../services/hiringRequestApi';

export function DemoQrPaymentModal({
  isOpen,
  onClose,
  booking,
  payment,
  onPaymentSuccess,
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [localPayment, setLocalPayment] = useState(null);

  const activePayment = localPayment || payment || booking?.payment;
  const isPaid = activePayment?.paymentStatus === 'paid';
  const amount = Number(activePayment?.amount || 0);

  const handleSimulate = async () => {
    if (!booking?.id || submitting || isPaid) return;
    setError('');
    setSubmitting(true);
    const res = await simulateDemoPaymentApi(booking.id);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Failed to simulate demo payment.');
      return;
    }

    setLocalPayment(res.payment);
    if (onPaymentSuccess) {
      onPaymentSuccess(res.payment);
    }
  };

  const handleClose = () => {
    setError('');
    setLocalPayment(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Demo QR Payment Simulation"
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
          <span>DEMO PAYMENT – NO REAL MONEY TRANSFERRED</span>
        </div>

        <div className="rounded-xl border border-border bg-background p-4 text-sm space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-muted">Booking ID / Ref:</span>
            <span className="font-mono font-semibold text-text-main">
              {booking?.reference || `#${booking?.id || '—'}`}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-muted">Singer:</span>
            <span className="font-medium text-text-main">
              {booking?.singerName || 'Singer'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-muted">Event:</span>
            <span className="text-text-main">
              {booking?.eventType} • {booking?.eventDate}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-muted">Amount:</span>
            <span className="text-base font-bold text-text-main">
              ₹{amount.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-border">
            <span className="text-text-muted">Payment Status:</span>
            <PaymentStatusBadge payment={activePayment} />
          </div>
        </div>

        {isPaid ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-2">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="text-base font-bold text-emerald-900">
              Payment Successful
            </p>
            <p className="text-xs text-emerald-800">
              Status updated to <strong>Paid (Demo)</strong>. Note: Booking confirmation still depends on the singer accepting your request.
            </p>
            {activePayment?.transactionReference && (
              <p className="text-xs font-mono text-emerald-700">
                Ref: {activePayment.transactionReference}
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-white p-5 space-y-3">
            <div className="relative flex h-40 w-40 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-3">
              {/* Decorative non-scannable dummy QR illustration for demo mode only */}
              <svg
                viewBox="0 0 100 100"
                className="h-full w-full text-slate-800"
                aria-label="Demo QR Illustration"
              >
                <rect x="6" y="6" width="24" height="24" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
                <rect x="13" y="13" width="10" height="10" fill="currentColor" />
                <rect x="70" y="6" width="24" height="24" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
                <rect x="77" y="13" width="10" height="10" fill="currentColor" />
                <rect x="6" y="70" width="24" height="24" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
                <rect x="13" y="77" width="10" height="10" fill="currentColor" />
                <rect x="38" y="10" width="8" height="8" fill="currentColor" />
                <rect x="52" y="14" width="8" height="8" fill="currentColor" />
                <rect x="38" y="28" width="14" height="8" fill="currentColor" />
                <rect x="10" y="40" width="10" height="10" fill="currentColor" />
                <rect x="26" y="44" width="8" height="14" fill="currentColor" />
                <rect x="42" y="42" width="16" height="16" rx="2" fill="currentColor" />
                <rect x="66" y="38" width="10" height="10" fill="currentColor" />
                <rect x="82" y="44" width="10" height="14" fill="currentColor" />
                <rect x="40" y="66" width="10" height="10" fill="currentColor" />
                <rect x="58" y="64" width="12" height="12" fill="currentColor" />
                <rect x="76" y="72" width="14" height="14" fill="currentColor" />
                <rect x="44" y="84" width="12" height="10" fill="currentColor" />
              </svg>
              <span className="absolute -bottom-2.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 border border-amber-300">
                Demo Only
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-text-muted">
              <QrCode className="h-3.5 w-3.5" />
              <span>Simulated QR — Do not scan with real UPI apps</span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={handleClose}>
            Close
          </Button>
          {!isPaid && (
            <Button
              variant="primary"
              disabled={submitting}
              onClick={handleSimulate}
            >
              {submitting ? 'Simulating...' : 'Simulate Successful Payment'}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
