import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  Toast,
} from '../../components/common';
import {
  createSupportTicketApi,
  fetchMySupportTicketsApi,
} from '../../services/platformApi';

export default function UserSupportPage() {
  const [category, setCategory] = useState('Booking');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState([]);
  const [, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const res = await fetchMySupportTicketsApi();
      if (!active) return;
      if (res.ok && res.data?.tickets) {
        setTickets(res.data.tickets);
      } else {
        setToast({
          type: 'error',
          title: 'Load Failed',
          message: res.error || 'Unable to load support tickets.',
        });
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!subject.trim() || !message.trim()) {
      setToast({
        type: 'error',
        title: 'Missing Fields',
        message: 'Please enter both subject and message.',
      });
      return;
    }
    setSubmitting(true);
    const res = await createSupportTicketApi({
      category,
      subject: subject.trim(),
      message: message.trim(),
    });
    setSubmitting(false);

    if (!res.ok || !res.data?.ticket) {
      setToast({
        type: 'error',
        title: 'Submission Failed',
        message: res.error || 'Unable to create support ticket.',
      });
      return;
    }

    setTickets((prev) => [res.data.ticket, ...prev]);
    setSubject('');
    setMessage('');
    setToast({
      type: 'success',
      title: 'Support Request Submitted',
      message: `Ticket ${res.data.ticket.reference} has been saved.`,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Help & Support"
        description="Find answers in our FAQ, submit a support ticket, or track previous requests."
        actions={
          <Link to="/faq">
            <Button variant="outline" size="sm" leftIcon={HelpCircle}>
              View FAQ
            </Button>
          </Link>
        }
      />

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <Card title="Submit a Support Request">
            <form onSubmit={handleSubmit} className="space-y-4">
              <Select
                label="Category"
                options={[
                  { value: 'Booking', label: 'Booking & Requests' },
                  { value: 'Account', label: 'Account & Profile' },
                  { value: 'Other', label: 'Other' },
                ]}
                value={category}
                onChange={setCategory}
                searchable={false}
              />
              <Input
                label="Subject"
                placeholder="Need help with my booking request"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
              <div>
                <label className="block text-sm font-medium text-text-main mb-1.5">
                  Message
                </label>
                <textarea
                  rows={4}
                  placeholder="Describe your issue..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface p-3.5 text-sm text-text-main placeholder:text-text-muted/70 focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
                />
              </div>
              <Button type="submit" variant="primary">
                Send Ticket
              </Button>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-6">
          <Card title="Previous Support Requests">
            {tickets.length === 0 ? (
              <p className="text-sm text-text-muted">
                No support tickets submitted yet. Any ticket you submit will appear here.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {tickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    to={`/user/support/${ticket.id}`}
                    className="py-3.5 flex items-center justify-between gap-3 hover:bg-background px-2 rounded-xl transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-main truncate">
                        {ticket.subject}
                      </p>
                      <p className="font-mono text-xs text-text-muted mt-0.5">
                        {ticket.reference || ticket.id} &bull; {ticket.category} &bull; {ticket.createdAt}
                      </p>
                    </div>
                    <Badge status={ticket.status === 'Resolved' ? 'Approved' : 'Pending'}>
                      {ticket.status || 'Open'}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
