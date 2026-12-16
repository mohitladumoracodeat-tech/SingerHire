import { Link } from 'react-router-dom';

const LEGAL_LINKS = [
  { type: 'terms', to: '/terms', label: 'Terms & Conditions' },
  { type: 'privacy', to: '/privacy', label: 'Privacy Policy' },
  { type: 'cancellation', to: '/cancellation-policy', label: 'Cancellation Policy' },
];

const CONTENT = {
  terms: {
    updated: 'Last updated: October 1, 2026',
    title: 'Terms & Conditions',
    sections: [
      {
        heading: '1. Platform Role & Eligibility',
        body: 'SingerHire provides an online marketplace connecting clients seeking live or studio vocal talent with independent and professional singers. You must be at least 18 years old to register an account or submit a hiring request.',
      },
      {
        heading: '2. Singer Verification & Portfolio Content',
        body: 'Singers represent that all audio tracks, performance videos, and biographical details uploaded to SingerHire are authentic recordings of their own voice and that they hold the necessary rights to display them.',
      },
      {
        heading: '3. Hiring Requests & Agreements',
        body: 'Submitting a hiring request initiates an enquiry with the selected singer. Displayed starting fees are indicative; final quotes depend on event duration, travel, and sound requirements. A booking becomes confirmed once the singer accepts the request.',
      },
      {
        heading: '4. Reviews & Community Conduct',
        body: 'Clients may leave reviews only for completed bookings. SingerHire reserves the right to moderate or remove reviews that contain harassment, false claims, or off-platform solicitation.',
      },
    ],
  },
  privacy: {
    updated: 'Last updated: October 1, 2026',
    title: 'Privacy Policy',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'We collect basic contact details, event preferences, and singer portfolio information solely to facilitate discovery, enquiries, and bookings on SingerHire.',
      },
      {
        heading: '2. How We Use Your Data',
        body: 'Your information is used to power account authentication, deliver hiring enquiries to selected singers, and provide customer support.',
      },
      {
        heading: '3. Data Protection & Sharing',
        body: 'We do not sell personal data to third parties. Contact and event details are shared only with the artists or organizers involved in your active enquiry.',
      },
    ],
  },
  cancellation: {
    updated: 'Last updated: October 1, 2026',
    title: 'Cancellation Policy',
    tiers: [
      {
        window: '30+ Days Before Event',
        outcome: 'Full Refund',
        classes: 'bg-emerald-50 text-success border-emerald-200',
      },
      {
        window: '7–29 Days Before Event',
        outcome: '50% Refund',
        classes: 'bg-amber-50 text-warning border-amber-200',
      },
      {
        window: 'Under 7 Days',
        outcome: 'Non-Refundable',
        classes: 'bg-red-50 text-danger border-red-200',
      },
    ],
    sections: [
      {
        heading: '1. Pending Hiring Requests',
        body: 'Pending hiring requests that have not yet been accepted by the singer can be withdrawn at any time with zero penalty from your User Dashboard.',
      },
      {
        heading: '2. Confirmed Bookings',
        body: 'For accepted bookings, please notify the singer as early as possible from your Hiring Requests page to arrange rescheduling or cancellation according to the notice windows above.',
      },
      {
        heading: '3. Singer-Initiated Cancellations',
        body: 'If a verified singer cancels an accepted booking due to unforeseen circumstances, our team provides priority assistance to help you book a comparable replacement artist.',
      },
    ],
  },
};

export default function LegalPage({ type = 'terms' }) {
  const data = CONTENT[type] || CONTENT.terms;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 rounded-[18px] border border-border bg-surface p-5 shadow-xs lg:sticky lg:top-24">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3">
            Legal Documents
          </h2>
          <nav className="flex flex-col gap-1.5">
            {LEGAL_LINKS.map((item) => {
              const active = item.type === type;
              return (
                <Link
                  key={item.type}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-primary-container text-primary'
                      : 'text-text-main hover:bg-elevated'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Document */}
        <article className="lg:col-span-9 rounded-[20px] border border-border bg-surface p-6 sm:p-8 lg:p-10 shadow-xs flex flex-col gap-6">
          <header className="border-b border-border pb-5">
            <span className="text-xs font-semibold text-primary">{data.updated}</span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-text-main mt-1">
              {data.title}
            </h1>
          </header>

          {data.tiers && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {data.tiers.map((tier) => (
                <div
                  key={tier.window}
                  className={`rounded-2xl border p-4 ${tier.classes}`}
                >
                  <p className="text-xs font-semibold opacity-90">{tier.window}</p>
                  <p className="text-lg font-bold mt-1">{tier.outcome}</p>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-6">
            {data.sections.map((sec) => (
              <section key={sec.heading} className="space-y-2">
                <h2 className="text-lg font-semibold text-text-main">
                  {sec.heading}
                </h2>
                <p className="text-sm sm:text-base text-text-secondary leading-relaxed max-w-prose">
                  {sec.body}
                </p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
