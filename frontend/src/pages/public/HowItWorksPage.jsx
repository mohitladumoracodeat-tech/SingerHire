import { Link } from 'react-router-dom';
import { CalendarCheck, Compass, Mic2, Sparkles, UserCheck } from 'lucide-react';
import { Button, Card, PageHeader, SectionHeader } from '../../components/common';

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <PageHeader
        title="How SingerHire Works"
        description="Simple, transparent workflows for both event hosts and singers."
      />

      <section>
        <SectionHeader
          title="For Event Hosts & Clients"
          description="Discover and book the right voice in three steps."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card title="1. Search & Filter" icon={Compass}>
            <p className="text-sm text-text-muted">
              Filter singers by genre, city, budget, language, and event type.
            </p>
          </Card>
          <Card title="2. Review Portfolio" icon={Sparkles}>
            <p className="text-sm text-text-muted">
              Listen to audio/video samples, check packages, and read reviews.
            </p>
          </Card>
          <Card title="3. Send Hiring Request" icon={CalendarCheck}>
            <p className="text-sm text-text-muted">
              Submit your event date and requirements to receive confirmation.
            </p>
          </Card>
        </div>
      </section>

      <section>
        <SectionHeader
          title="For Singers & Artists"
          description="Showcase your talent and receive direct event enquiries."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card title="1. Create Profile" icon={Mic2}>
            <p className="text-sm text-text-muted">
              Register as a singer, add your bio, genres, and performance clips.
            </p>
          </Card>
          <Card title="2. Get Verified" icon={UserCheck}>
            <p className="text-sm text-text-muted">
              Our team reviews your profile and publishes it to the marketplace.
            </p>
          </Card>
          <Card title="3. Accept Bookings" icon={CalendarCheck}>
            <p className="text-sm text-text-muted">
              Manage availability, respond to enquiries, and grow your reviews.
            </p>
          </Card>
        </div>
      </section>

      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/explore-singers">
          <Button variant="primary">Explore Singers</Button>
        </Link>
        <Link to="/register">
          <Button variant="outline">Create Account</Button>
        </Link>
      </div>
    </div>
  );
}
