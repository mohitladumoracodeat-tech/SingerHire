import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Compass,
  Mic2,
  Music,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  Button,
  Card,
  SectionHeader,
  SingerCard,
  StarRating,
} from '../../components/common';
import { SINGERS } from '../../data/singers';
import { CATEGORIES, TESTIMONIALS } from '../../data/publicContent';
import { getFavouriteIds, toggleFavouriteId } from '../../utils/favourites';
import heroConcertImg from '../../assets/hero-concert.jpg';
import { useAuth } from '../../context/AuthContext';

const HERO_IMAGE = heroConcertImg;

export default function HomePage() {
  const { user } = useAuth();
  const [favourites, setFavourites] = useState(getFavouriteIds);

  const featuredSingers = SINGERS.filter((s) => s.featured);

  const handleToggleFav = (id) => {
    setFavourites(toggleFavouriteId(id));
  };

  const scrollToNextSection = () => {
    const el = document.getElementById('featured-singers');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div>
      {/* Light-Theme Hero Section */}
      <section
        className="relative min-h-screen flex items-center overflow-hidden border-b border-border bg-surface"
        style={{
          backgroundImage: `url(${HERO_IMAGE})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center right',
        }}
      >
        {/* Light Gradient Overlay for Crisp Dark Text Readability */}
        <div className="absolute inset-0 bg-linear-to-r from-white via-white/80 to-white/15" />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-20">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/95 px-3.5 py-1 text-xs font-semibold text-primary shadow-xs mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Curated Live Vocalists &amp; Stage Performers
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-text-main leading-[1.1]">
              Find Your Perfect Voice for Every Occasion
            </h1>

            <p className="mt-5 max-w-lg text-base sm:text-lg text-text-secondary leading-relaxed">
              Discover verified playback singers, Sufi ensembles, classical
              maestros, and live bands. Audition portfolios, compare packages,
              and hire unforgettable talent for your celebration.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <Link to="/explore-singers">
                <Button
                  variant="primary"
                  size="lg"
                  rightIcon={ArrowRight}
                  className="w-full sm:w-auto"
                >
                  Explore Singers
                </Button>
              </Link>
              {user?.role !== 'singer' && (
                <Link to="/register">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto bg-white/90 border-slate-300 text-text-main hover:bg-white"
                  >
                    Hire a Singer
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Bottom-Right Circular Scroll Indicator */}
        <button
          type="button"
          onClick={scrollToNextSection}
          aria-label="Scroll to featured singers"
          className="absolute right-6 bottom-8 sm:right-10 sm:bottom-10 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-main shadow-md hover:bg-elevated transition-colors cursor-pointer"
        >
          <ArrowDown className="h-5 w-5" />
        </button>
      </section>

      {/* Featured Singers */}
      <section
        id="featured-singers"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14"
      >
        <SectionHeader
          title="Featured Singers"
          description="Handpicked, top-rated vocalists ready for your next celebration."
          action={
            <Link to="/explore-singers">
              <Button variant="outline" size="sm" rightIcon={ArrowRight}>
                View All
              </Button>
            </Link>
          }
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredSingers.map((singer) => (
            <SingerCard
              key={singer.id}
              singer={singer}
              isFavourite={favourites.includes(singer.id)}
              onToggleFavourite={handleToggleFav}
            />
          ))}
        </div>
      </section>

      {/* Browse by Categories */}
      <section className="border-y border-border bg-surface py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Browse by Category"
            description="Find the exact musical vibe for your wedding, corporate event, or concert."
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                to={`/explore-singers?genre=${encodeURIComponent(cat.name)}`}
                className="rounded-2xl border border-border bg-background p-5 hover:border-primary/40 hover:bg-primary/5 transition-colors flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-text-main">{cat.name}</p>
                  <p className="text-xs text-text-muted mt-0.5">{cat.count}+ Singers</p>
                </div>
                <Music className="h-5 w-5 text-primary shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <SectionHeader
          title="How It Works"
          description="Three simple steps to book your ideal performer."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card title="1. Discover & Filter" icon={Compass}>
            <p className="text-sm text-text-muted">
              Browse verified singers by genre, city, budget, language, and
              availability.
            </p>
          </Card>
          <Card title="2. Audition Portfolios" icon={Mic2}>
            <p className="text-sm text-text-muted">
              Watch live performance clips, check indicative packages, and read
              verified client reviews.
            </p>
          </Card>
          <Card title="3. Send Hiring Request" icon={CheckCircle2}>
            <p className="text-sm text-text-muted">
              Share your event date and venue details to receive a confirmed
              booking quote.
            </p>
          </Card>
        </div>
      </section>

      {/* Platform Benefits */}
      <section className="border-y border-border bg-surface py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Why Choose SingerHire"
            description="Built for seamless, transparent live entertainment booking."
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card title="Verified Talent" icon={ShieldCheck}>
              <p className="text-sm text-text-muted">
                Every singer profile is reviewed by our team before going live.
              </p>
            </Card>
            <Card title="Transparent Packages" icon={Sparkles}>
              <p className="text-sm text-text-muted">
                Clear starting fees and package inclusions with no hidden
                surprises.
              </p>
            </Card>
            <Card title="Direct Communication" icon={Mic2}>
              <p className="text-sm text-text-muted">
                Connect directly with artists for custom setlists and event
                requirements.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <SectionHeader
          title="Loved by Event Hosts"
          description="What clients say about booking on SingerHire."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((item) => (
            <Card key={item.id}>
              <StarRating rating={item.rating} />
              <p className="mt-3 text-sm text-text-main leading-relaxed">
                &ldquo;{item.quote}&rdquo;
              </p>
              <div className="mt-4 pt-3 border-t border-border">
                <p className="text-sm font-semibold text-text-main">{item.name}</p>
                <p className="text-xs text-text-muted">{item.role}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

    </div>
  );
}
