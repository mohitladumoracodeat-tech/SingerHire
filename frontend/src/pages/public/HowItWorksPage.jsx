import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '../../components/common';

const CLIENT_STEPS = [
  {
    step: '1',
    title: 'Search & Filter',
    description:
      'Filter by vocal style, language, city, years of experience, and starting event budget.',
  },
  {
    step: '2',
    title: 'Audition Portfolios',
    description:
      'Play audio tracks, watch live video clips, and read verified client reviews.',
  },
  {
    step: '3',
    title: 'Compare & Enquire',
    description:
      'Compare shortlisted singers side-by-side and send a structured hiring request.',
  },
  {
    step: '4',
    title: 'Confirm & Review',
    description:
      'Track acceptance in your dashboard, finalize event details, and leave a review.',
    highlight: true,
  },
];

const SINGER_STEPS = [
  {
    step: '1',
    title: 'Create Profile',
    description:
      'Complete our 6-step onboarding with your genres, languages, bio, and starting rates.',
  },
  {
    step: '2',
    title: 'Get Verified',
    description:
      'Our curation team reviews your portfolio and approves your Verified Artist badge.',
  },
  {
    step: '3',
    title: 'Receive Enquiries',
    description:
      'Review incoming event briefs in your Singer Panel and accept bookings on your schedule.',
  },
  {
    step: '4',
    title: 'Perform & Grow',
    description:
      'Deliver memorable live shows, collect verified client reviews, and track insights.',
    highlight: true,
  },
];

export default function HowItWorksPage() {
  return (
    <div className="bg-background">
      {/* Editorial Centered Hero */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-10 lg:pt-14 lg:pb-12 text-center flex flex-col items-center gap-4">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-container text-primary text-xs font-semibold">
          <Sparkles className="h-3.5 w-3.5" />
          Built for Clients &amp; Vocalists
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-text-main max-w-3xl leading-[1.12]">
          From first listen to live encore, simplified.
        </h1>
        <p className="text-base sm:text-lg text-text-muted max-w-2xl leading-relaxed">
          SingerHire removes agency guesswork. Event organizers discover verified singers
          with real studio reels, while vocalists manage bookings, rates, and availability
          in one place.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <a
            href="#for-clients"
            className="px-5 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors"
          >
            For Clients &amp; Event Planners
          </a>
          <a
            href="#for-singers"
            className="px-5 py-2.5 rounded-full bg-secondary-container text-secondary text-sm font-semibold hover:bg-purple-100 transition-colors"
          >
            For Singers &amp; Vocalists
          </a>
        </div>
      </section>

      {/* For Clients */}
      <section id="for-clients" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="rounded-[20px] border border-border bg-surface p-6 sm:p-8 lg:p-10 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                For Clients &amp; Organizers
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-text-main mt-1">
                How Users Discover &amp; Hire Singers
              </h2>
            </div>
            <Link
              to="/explore-singers"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <span>Browse verified talent</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CLIENT_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-[18px] border border-border bg-background p-6 flex flex-col gap-3"
              >
                <span
                  className={`w-10 h-10 rounded-full text-sm font-bold flex items-center justify-center ${
                    item.highlight
                      ? 'bg-emerald-50 text-success border border-emerald-200'
                      : 'bg-primary text-white'
                  }`}
                >
                  {item.step}
                </span>
                <h3 className="text-base font-semibold text-text-main">{item.title}</h3>
                <p className="text-sm text-text-muted leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For Singers */}
      <section id="for-singers" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="rounded-[20px] border border-border bg-surface p-6 sm:p-8 lg:p-10 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                For Singers &amp; Artists
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-text-main mt-1">
                How Vocalists Get Discovered &amp; Booked
              </h2>
            </div>
            <Link
              to="/register/singer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:underline"
            >
              <span>Start Singer Onboarding</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SINGER_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-[18px] border border-border bg-background p-6 flex flex-col gap-3"
              >
                <span
                  className={`w-10 h-10 rounded-full text-sm font-bold flex items-center justify-center ${
                    item.highlight
                      ? 'bg-emerald-50 text-success border border-emerald-200'
                      : 'bg-secondary text-white'
                  }`}
                >
                  {item.step}
                </span>
                <h3 className="text-base font-semibold text-text-main">{item.title}</h3>
                <p className="text-sm text-text-muted leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTAs */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex flex-wrap justify-center gap-3">
        <Link to="/explore-singers">
          <Button variant="primary" size="lg" rightIcon={ArrowRight}>
            Explore Singers
          </Button>
        </Link>
        <Link to="/register">
          <Button variant="outline" size="lg" className="bg-surface">
            Create Account
          </Button>
        </Link>
      </section>
    </div>
  );
}
