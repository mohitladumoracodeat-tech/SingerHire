import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Eye,
  Flag,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../components/common';
import heroConcertImg from '../../assets/hero-concert.jpg';

const VALUES = [
  {
    icon: ShieldCheck,
    colorClass: 'bg-primary-container text-primary',
    title: 'Artistic Craft',
    description: 'We curate every profile so vocal quality and authenticity come first.',
  },
  {
    icon: HeartHandshake,
    colorClass: 'bg-secondary-container text-secondary',
    title: 'Fairness',
    description: 'Singers set their own rates, packages, and availability without middlemen.',
  },
  {
    icon: Sparkles,
    colorClass: 'bg-primary-container text-primary',
    title: 'Transparency',
    description: 'Clear starting fees, honest reviews, and direct communication with artists.',
  },
  {
    icon: Award,
    colorClass: 'bg-emerald-50 text-success',
    title: 'Reliability',
    description: 'Verified profiles and structured hiring requests keep every event on track.',
  },
];

export default function AboutPage() {
  return (
    <div className="bg-background">
      {/* Editorial Hero */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <span className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-secondary-container text-secondary text-xs font-semibold">
              Our Story
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-text-main leading-[1.12]">
              Built to put extraordinary vocalists center stage.
            </h1>
            <p className="text-base sm:text-lg text-text-muted max-w-2xl leading-relaxed">
              SingerHire was founded by live musicians and event producers who saw how
              fragmented talent booking had become—endless back-and-forth for clients
              and opaque agency markups for singers.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[20px] border border-border bg-surface p-2.5 shadow-md">
              <img
                src={heroConcertImg}
                alt="Live vocal performance on stage"
                className="w-full h-72 sm:h-80 object-cover rounded-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="border-y border-border bg-surface py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-[20px] border border-border bg-background p-7 sm:p-8 flex flex-col gap-3">
            <span className="w-11 h-11 rounded-xl bg-primary-container text-primary flex items-center justify-center">
              <Flag className="h-5 w-5" />
            </span>
            <h2 className="text-2xl font-bold text-text-main">Our Mission</h2>
            <p className="text-sm sm:text-base text-text-muted leading-relaxed">
              Make discovering, auditioning, and booking verified vocalists effortless—with
              transparent pricing, authentic portfolios, and direct artist relationships.
            </p>
          </div>

          <div className="rounded-[20px] border border-border bg-background p-7 sm:p-8 flex flex-col gap-3">
            <span className="w-11 h-11 rounded-xl bg-secondary-container text-secondary flex items-center justify-center">
              <Eye className="h-5 w-5" />
            </span>
            <h2 className="text-2xl font-bold text-text-main">Our Vision</h2>
            <p className="text-sm sm:text-base text-text-muted leading-relaxed">
              A thriving marketplace where independent playback, Sufi, classical, and
              contemporary singers build sustainable careers on their own terms.
            </p>
          </div>
        </div>
      </section>

      {/* Platform Values */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-text-main">Platform Values</h2>
          <p className="mt-1.5 text-sm sm:text-base text-text-muted">
            Principles that guide every booking and verification on SingerHire.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {VALUES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-[18px] border border-border bg-surface p-6 shadow-xs flex flex-col gap-3"
              >
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.colorClass}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="text-base font-semibold text-text-main">{item.title}</h3>
                <p className="text-sm text-text-muted leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="rounded-[20px] border border-border bg-surface p-8 sm:p-10 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <CheckCircle2 className="h-4 w-4" />
              Curated &amp; Verified Talent
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-text-main">
              Ready to explore verified singers?
            </h2>
            <p className="text-sm text-text-muted">
              Browse portfolios, compare starting fees, and send a direct hiring request.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/explore-singers">
              <Button variant="primary">Explore Singers</Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline">Contact Us</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
