import { Card, PageHeader } from '../../components/common';

const CONTENT = {
  terms: {
    title: 'Terms & Conditions',
    description: 'Guidelines for using the SingerHire platform.',
    sections: [
      {
        heading: '1. Platform Usage',
        body: 'SingerHire connects event organizers with independent vocalists. All users must provide accurate event and profile details.',
      },
      {
        heading: '2. Bookings & Pricing',
        body: 'Displayed starting fees are indicative. Final quotes depend on event duration, travel, and sound requirements.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    description: 'How SingerHire handles your personal information.',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'We collect basic contact details, event preferences, and singer portfolio information solely to facilitate bookings.',
      },
      {
        heading: '2. Data Protection',
        body: 'We do not sell personal data to third parties.',
      },
    ],
  },
  cancellation: {
    title: 'Cancellation Policy',
    description: 'Rules for cancelling or rescheduling hiring requests.',
    sections: [
      {
        heading: '1. Pending Requests',
        body: 'Pending hiring requests can be cancelled anytime from your User Dashboard.',
      },
      {
        heading: '2. Confirmed Bookings',
        body: 'For accepted bookings, please notify the singer as early as possible to arrange rescheduling or cancellation.',
      },
    ],
  },
};

export default function LegalPage({ type = 'terms' }) {
  const data = CONTENT[type] || CONTENT.terms;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <PageHeader title={data.title} description={data.description} />
      <Card>
        <div className="space-y-6">
          {data.sections.map((sec) => (
            <div key={sec.heading}>
              <h3 className="text-base font-semibold text-text-main">
                {sec.heading}
              </h3>
              <p className="mt-1.5 text-sm text-text-muted leading-relaxed">
                {sec.body}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
