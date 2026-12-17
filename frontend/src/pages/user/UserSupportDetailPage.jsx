import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Badge, Button, EmptyState, Input, Toast } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import {
  fetchSupportTicketDetailApi,
  replySupportTicketApi,
} from '../../services/platformApi';

export default function UserSupportDetailPage() {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const res = await fetchSupportTicketDetailApi(ticketId);
      if (!active) return;
      if (!res.ok || !res.data?.ticket) {
        setError(
          res.error ||
            'This support request does not exist or belongs to another account.'
        );
        setTicket(null);
      } else {
        setTicket(res.data.ticket);
        setMessages(res.data.messages || []);
        setError('');
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [ticketId]);

  const handleReply = async (e) => {
    e.preventDefault();
    if (sending || !replyText.trim()) return;
    setSending(true);
    const res = await replySupportTicketApi(ticket.id, replyText.trim());
    setSending(false);
    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Reply Failed',
        message: res.error || 'Could not send reply.',
      });
      return;
    }
    setMessages((prev) => [
      ...prev,
      {
        id: res.data?.messageId || Date.now(),
        sender_name: user?.name || 'You',
        sender_role: user?.role || 'user',
        message: replyText.trim(),
        created_at: new Date().toISOString(),
      },
    ]);
    setReplyText('');
  };

  if (loading) {
    return (
      <div className="max-w-3xl rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
        Loading support ticket...
      </div>
    );
  }

  if (!ticket) {
    return (
      <EmptyState
        title="Support ticket not found"
        description={
          error ||
          'This support request does not exist or belongs to another account.'
        }
        actionLabel="Back to Help & Support"
        onAction={() => navigate('/user/support')}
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

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <div className="rounded-[20px] border border-border bg-surface p-6 shadow-xs flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-text-main">
            {ticket.subject}
          </h1>
          <p className="font-mono text-xs text-text-muted mt-1">
            {ticket.reference} &bull; {ticket.category} &bull;{' '}
            {String(ticket.created_at || '').slice(0, 10)}
          </p>
        </div>
        <Badge status={ticket.status === 'Resolved' ? 'Approved' : 'Pending'}>
          {ticket.status || 'Open'}
        </Badge>
      </div>

      <div className="rounded-[20px] border border-border bg-surface p-6 shadow-xs space-y-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-2xl border p-4 ${
              m.sender_role === 'admin'
                ? 'border-primary/20 bg-primary-container'
                : 'border-border bg-background'
            }`}
          >
            <p
              className={`text-xs font-semibold ${
                m.sender_role === 'admin' ? 'text-primary' : 'text-text-main'
              }`}
            >
              {m.sender_role === 'admin'
                ? 'SingerHire Support Team'
                : m.sender_name || user?.name || 'You'}{' '}
              &bull; {String(m.created_at || '').slice(0, 10)}
            </p>
            <p className="text-sm text-text-main mt-1.5 leading-relaxed">
              {m.message}
            </p>
          </div>
        ))}

        <form onSubmit={handleReply} className="pt-2 flex gap-2">
          <Input
            placeholder="Write a follow-up message..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" variant="primary" disabled={sending}>
            {sending ? 'Sending...' : 'Reply'}
          </Button>
        </form>
      </div>
    </div>
  );
}
