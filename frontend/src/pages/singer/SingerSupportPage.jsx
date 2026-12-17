import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle } from 'lucide-react';
import { Button, Card, Input, PageHeader, Toast } from '../../components/common';
import { createSupportTicketApi } from '../../services/platformApi';

export default function SingerSupportPage() {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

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
      category: 'Singer Support',
      subject: subject.trim(),
      message: message.trim(),
    });
    setSubmitting(false);
    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Submit Failed',
        message: res.error || 'Unable to submit support ticket.',
      });
      return;
    }
    setSubject('');
    setMessage('');
    setToast({
      type: 'success',
      title: 'Support Request Sent',
      message: 'Your support ticket has been submitted.',
    });
  };

  return (
    <div className="max-w-3xl lg:h-[calc(100dvh-8rem)] flex flex-col gap-4">
      <PageHeader
        title="Singer Help & Support"
        description="Get help with your artist profile, portfolio, or bookings."
        className="pb-4 shrink-0"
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
          className="shrink-0"
        />
      )}

      <Card
        title="Submit a Support Request"
        className="flex-1 min-h-0 flex flex-col overflow-y-auto"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Subject"
            placeholder="Profile verification question"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-text-main mb-1.5">
              Message
            </label>
            <textarea
              rows={3}
              placeholder="Describe your issue..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-main focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
            />
          </div>
          <Button type="submit" variant="primary">
            Submit Ticket
          </Button>
        </form>
      </Card>
    </div>
  );
}
