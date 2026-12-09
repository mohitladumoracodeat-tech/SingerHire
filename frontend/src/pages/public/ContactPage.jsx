import { useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Button, Card, Input, PageHeader, Toast } from '../../components/common';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Full name is required.';
    if (!form.email.trim()) {
      next.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Please enter a valid email address.';
    }
    if (!form.subject.trim()) next.subject = 'Subject is required.';
    if (!form.message.trim()) next.message = 'Message is required.';
    return next;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      setSubmitted(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <PageHeader
        title="Contact Us"
        description="Have questions about booking a singer or joining our platform? Reach out to us."
      />

      {submitted && (
        <Toast
          type="success"
          title="Message Sent"
          message="Thank you for contacting SingerHire. Our team will get back to you shortly."
          onClose={() => setSubmitted(false)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2" title="Send a Message">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                placeholder="Priya Patel"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                error={errors.name}
              />
              <Input
                label="Email Address"
                type="email"
                placeholder="priya@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={errors.email}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Phone (Optional)"
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <Input
                label="Subject"
                placeholder="Booking enquiry"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                error={errors.subject}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1.5">
                Message
              </label>
              <textarea
                rows={4}
                placeholder="Tell us how we can help..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className={`w-full rounded-xl border bg-surface p-3.5 text-sm text-text-main placeholder:text-text-muted/70 focus:outline-none focus:ring-4 ${
                  errors.message
                    ? 'border-danger focus:border-danger focus:ring-danger/15'
                    : 'border-border focus:border-primary focus:ring-primary/15'
                }`}
              />
              {errors.message && (
                <p className="mt-1.5 text-xs font-medium text-danger">
                  {errors.message}
                </p>
              )}
            </div>
            <Button type="submit" variant="primary">
              Send Message
            </Button>
          </form>
        </Card>

        <Card title="Contact Information">
          <div className="space-y-4 text-sm text-text-muted">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-text-main">Email</p>
                <p>hello@singerhire.com</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-text-main">Phone</p>
                <p>+91 98765 43210</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-text-main">Office</p>
                <p>Mumbai, Maharashtra, India</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
