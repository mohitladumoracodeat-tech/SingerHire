import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle } from 'lucide-react';
import {
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  Toast,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { saveSupportTicket } from '../../utils/userProfile';

export default function UserSupportPage() {
  const { user } = useAuth();
  const [category, setCategory] = useState('Booking');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [toast, setToast] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      setToast({
        type: 'error',
        title: 'Missing Fields',
        message: 'Please enter both subject and message.',
      });
      return;
    }
    saveSupportTicket(user?.id, { category, subject, message });
    setSubject('');
    setMessage('');
    setToast({
      type: 'success',
      title: 'Support Request Submitted',
      message: 'Your demo support ticket has been saved.',
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Help & Support"
        description="Find answers in our FAQ or submit a support request."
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
