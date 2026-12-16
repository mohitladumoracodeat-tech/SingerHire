import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Badge, EmptyState } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { getSupportTicketById } from '../../utils/userProfile';

export default function UserSupportDetailPage() {
  const { ticketId } = useParams();
  const { user } = useAuth();
  const ticket = getSupportTicketById(user?.id, ticketId);

  if (!ticket) {
    return (
      <EmptyState
        title="Support ticket not found"
        description="This support request does not exist or belongs to another account."
        actionLabel="Back to Help & Support"
        onAction={() => (window.location.href = '/user/support')}
      />
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <Link
        to="/user/support"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-text-main"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Help &amp; Support
      </Link>

      <div className="rounded-[20px] border border-border bg-surface p-6 shadow-xs flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-text-main">
            {ticket.subject}
          </h1>
          <p className="font-mono text-xs text-text-muted mt-1">
            {ticket.reference || ticket.id} &bull; {ticket.category} &bull; {ticket.createdAt}
          </p>
        </div>
        <Badge status={ticket.status === 'Resolved' ? 'Approved' : 'Pending'}>
          {ticket.status || 'Open'}
        </Badge>
      </div>

      <div className="rounded-[20px] border border-border bg-surface p-6 shadow-xs space-y-4">
        <div className="rounded-2xl border border-border bg-background p-4">
          <p className="text-xs font-semibold text-text-main">
            {user?.name || 'You'} &bull; {ticket.createdAt}
          </p>
          <p className="text-sm text-text-secondary mt-1.5 leading-relaxed">
            {ticket.message}
          </p>
        </div>

        <div className="rounded-2xl border border-primary/20 bg-primary-container p-4">
          <p className="text-xs font-semibold text-primary">
            SingerHire Support Team
          </p>
          <p className="text-sm text-text-main mt-1.5 leading-relaxed">
            Thank you for reaching out. Your ticket has been logged and our support
            team will follow up regarding &ldquo;{ticket.subject}&rdquo;.
          </p>
        </div>
      </div>
    </div>
  );
}
