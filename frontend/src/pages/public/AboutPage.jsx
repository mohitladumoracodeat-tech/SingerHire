import { Link } from 'react-router-dom';
import { Award, HeartHandshake, ShieldCheck } from 'lucide-react';
import { Button, Card, PageHeader } from '../../components/common';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <PageHeader
        title="About SingerHire"
        description="Connecting event hosts with verified live singers across India."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Our Mission">
          <p className="text-sm text-text-muted leading-relaxed">
            To make discovering, auditioning, and hiring live vocalists
            effortless, transparent, and reliable for every celebration and
            corporate gathering.
          </p>
        </Card>
        <Card title="Our Vision">
          <p className="text-sm text-text-muted leading-relaxed">
            To empower independent singers and live bands with a trusted
            digital stage where talent meets opportunity.
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card title="Trust & Verification" icon={ShieldCheck}>
          <p className="text-sm text-text-muted">
            Every artist profile is reviewed before going live.
          </p>
        </Card>
        <Card title="Fair & Transparent" icon={HeartHandshake}>
          <p className="text-sm text-text-muted">
            Clear starting fees and direct communication between hosts and
            singers.
          </p>
        </Card>
        <Card title="Quality First" icon={Award}>
          <p className="text-sm text-text-muted">
            Curated portfolios and authentic client reviews.
          </p>
        </Card>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-text-main">
          Ready to explore verified singers?
        </h2>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/explore-singers">
            <Button variant="primary">Explore Singers</Button>
          </Link>
          <Link to="/contact">
            <Button variant="outline">Contact Us</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
