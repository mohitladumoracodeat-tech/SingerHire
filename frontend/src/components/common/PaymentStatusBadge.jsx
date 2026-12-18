import { Badge } from './Badge';

export function formatPaymentMethod(method) {
  if (method === 'online_demo') return 'Online Payment (Demo)';
  if (method === 'offline') return 'Offline Payment';
  return method || 'Offline Payment';
}

export function getPaymentStatusLabel(payment) {
  if (!payment) return 'Pending';
  const status = String(payment.paymentStatus || 'pending').toLowerCase();
  if (status === 'paid') {
    if (payment.paymentMethod === 'online_demo' || payment.isTest) {
      return 'Paid (Demo)';
    }
    return 'Paid';
  }
  if (status === 'failed') return 'Failed';
  if (status === 'cancelled') return 'Cancelled';
  return 'Pending';
}

export function PaymentStatusBadge({ payment, className = '' }) {
  const label = getPaymentStatusLabel(payment);
  let variant = 'warning';
  if (label === 'Paid') variant = 'success';
  else if (label === 'Paid (Demo)') variant = 'primary';
  else if (label === 'Failed' || label === 'Cancelled') variant = 'danger';

  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}
