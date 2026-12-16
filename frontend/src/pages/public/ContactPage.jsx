import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { Button, Input, Toast } from '../../components/common';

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
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-container text-primary text-xs font-semibold mb-3">
          Support &amp; Enquiries
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-text-main">
          Contact Us
        </h1>
        <p className="mt-2 text-base text-text-muted max-w-2xl">
          Have questions about booking a singer, corporate events, or joining our
          verified artist roster? Reach out to our team.
        </p>
      </div>

      {submitted && (
        <Toast
          type="success"
          title="Message Sent"
          message="Thank you for contacting SingerHire. Our team will get back to you shortly."
          onClose={() => setSubmitted(false)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Card */}
        <div className="lg:col-span-7 rounded-[20px] border border-border bg-surface p-6 sm:p-8 shadow-xs">
          <h2 className="text-xl font-bold text-text-main mb-5">Send a Message</h2>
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
                rows={5}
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

            <Button type="submit" variant="primary" size="md">
              Send Message
            </Button>
          </form>
        </div>

        {/* Contact Info & Instant Answer */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          <div className="rounded-[20px] border border-border bg-surface p-6 sm:p-7 shadow-xs flex flex-col gap-5">
            <h2 className="text-lg font-bold text-text-main">Contact Information</h2>

            <div className="flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-text-muted">Support Email</p>
                <p className="text-sm font-semibold text-text-main mt-0.5">
                  hello@singerhire.com
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-secondary-container text-secondary flex items-center justify-center shrink-0">
                <Phone className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-text-muted">Booking Concierge</p>
                <p className="text-sm font-semibold text-text-main mt-0.5 tabular-nums">
                  +91 98765 43210
                </p>
                <p className="text-xs text-text-muted">Mon–Fri, 10:00 AM – 7:00 PM IST</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-text-muted">Office</p>
                <p className="text-sm text-text-main mt-0.5">
                  Mumbai, Maharashtra, India
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[20px] border border-purple-200/70 bg-secondary-container p-6 flex flex-col gap-3">
            <h3 className="text-base font-bold text-text-main">
              Need an instant answer?
            </h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              Browse our categorized FAQ for guides on hiring requests, artist
              verification, and cancellations.
            </p>
            <Link
              to="/faq"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:underline"
            >
              <span>Visit FAQ Center</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
