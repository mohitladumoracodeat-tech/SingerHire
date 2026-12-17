import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  MapPin,
  Mic2,
  Music,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  SectionHeader,
  SingerCard,
} from '../../components/common';
import heroConcertImg from '../../assets/hero-concert.jpg';
import { useAuth } from '../../context/AuthContext';
import {
  fetchPublicCategoriesApi,
  fetchPublicCmsApi,
  fetchPublicSingersApi,
  fetchUserFavouritesApi,
  toggleUserFavouriteApi,
} from '../../services/platformApi';
import { normalizePublicSinger } from '../../utils/singerMapper';

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [favourites, setFavourites] = useState([]);
  const [allSingers, setAllSingers] = useState([]);
  const [featuredSingers, setFeaturedSingers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cms, setCms] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCity, setSearchCity] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [sRes, cRes, cmsRes] = await Promise.all([
        fetchPublicSingersApi(),
        fetchPublicCategoriesApi(),
        fetchPublicCmsApi(),
      ]);
      if (!active) return;
      if (sRes.ok && sRes.data?.singers) {
        const normalized = sRes.data.singers.map(normalizePublicSinger);
        setAllSingers(normalized);
        setFeaturedSingers(normalized.slice(0, 6));
      }
      if (cRes.ok && cRes.data?.categories) {
        setCategories(cRes.data.categories);
      }
      if (cmsRes.ok && cmsRes.data?.cms) {
        setCms(cmsRes.data.cms);
      }
      if (user?.role === 'user') {
        const fRes = await fetchUserFavouritesApi();
        if (active && fRes.ok && fRes.data?.favouriteIds) {
          setFavourites(fRes.data.favouriteIds);
        }
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [user?.role]);

  const handleToggleFav = async (id) => {
    if (user?.role !== 'user') {
      navigate('/login');
      return;
    }
    const res = await toggleUserFavouriteApi(id);
    if (res.ok && res.data?.favouriteIds) {
      setFavourites(res.data.favouriteIds);
    }
  };

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (searchCity.trim()) params.set('city', searchCity.trim());
    const qs = params.toString();
    navigate(qs ? `/explore-singers?${qs}` : '/explore-singers');
  };

  return (
    <div className="bg-background">
      {/* Stitch Editorial 12-Column Hero Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-14 lg:pt-32 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-secondary-container text-secondary border border-purple-200/70">
              <Sparkles className="h-3.5 w-3.5" />
              <span className="text-xs font-semibold">
                Verified Independent &amp; Pro Vocalists
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-text-main leading-[1.12]">
              {cms?.heroHeadline || 'Book unforgettable voices for every stage and celebration.'}
            </h1>

            <p className="text-base sm:text-lg text-text-muted max-w-xl leading-relaxed">
              {cms?.heroSubheadline ||
                'Discover curated playback, Sufi, classical, and live band singers. Audition studio portfolios, compare transparent pricing, and send direct hiring requests in minutes.'}
            </p>

            {/* Singer Discovery Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="bg-surface border border-border rounded-2xl p-2 shadow-md flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3 py-2">
                <Search className="h-4 w-4 text-text-muted shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Genre, singer name, or language..."
                  aria-label="Search singers"
                  className="w-full border-0 p-0 bg-transparent text-sm text-text-main placeholder:text-text-muted focus:outline-none focus:ring-0"
                />
              </div>
              <div className="hidden sm:block w-px h-7 bg-border" />
              <div className="flex items-center gap-2 px-3 py-2 sm:w-44">
                <MapPin className="h-4 w-4 text-text-muted shrink-0" />
                <input
                  type="text"
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
                  placeholder="City or remote"
                  aria-label="Location"
                  className="w-full border-0 p-0 bg-transparent text-sm text-text-main placeholder:text-text-muted focus:outline-none focus:ring-0"
                />
              </div>
              <Button type="submit" variant="primary" size="md" className="shrink-0 px-6">
                Search Singers
              </Button>
            </form>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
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
                    className="w-full sm:w-auto bg-surface"
                  >
                    Hire a Singer
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Right 5-Column Featured Studio Showcase Card */}
          <div className="lg:col-span-5">
            <div className="rounded-[20px] border border-border bg-surface p-3 shadow-lg">
              <div className="relative overflow-hidden rounded-2xl bg-slate-100">
                <img
                  src={heroConcertImg}
                  alt="Live vocalist performing on stage"
                  className="w-full h-64 sm:h-80 object-cover"
                />
              </div>
              <div className="mt-3 px-2 pb-1 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
                    <Mic2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-main truncate">
                      Live Studio Preview
                    </p>
                    <p className="text-xs text-text-muted truncate">
                      Verified audio &amp; video reels on every profile
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-success text-xs font-semibold tabular-nums shrink-0">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  4.9
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics & Trust Indicators */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex flex-col gap-1">
            <span className="font-display text-3xl sm:text-4xl font-bold text-text-main tabular-nums">
              2,400+
            </span>
            <span className="text-sm text-text-muted">
              Verified independent &amp; pro singers
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-display text-3xl sm:text-4xl font-bold text-primary tabular-nums">
              18,500+
            </span>
            <span className="text-sm text-text-muted">
              Private &amp; corporate events booked
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-display text-3xl sm:text-4xl font-bold text-secondary tabular-nums">
              4.9 / 5
            </span>
            <span className="text-sm text-text-muted">
              Average verified client rating
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-display text-3xl sm:text-4xl font-bold text-text-main tabular-nums">
              35+
            </span>
            <span className="text-sm text-text-muted">
              Vocal styles &amp; world languages
            </span>
          </div>
        </div>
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
        {loading ? (
          <div className="py-10 text-center text-sm text-text-muted">
            Loading verified singers...
          </div>
        ) : featuredSingers.length === 0 ? (
          <EmptyState
            title="No approved singers yet"
            description="Approved singers will appear here as soon as their profiles are verified."
            actionLabel="Become a Singer"
            onAction={() => navigate('/register/singer')}
          />
        ) : (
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
        )}
      </section>

      {/* Browse by Categories */}
      <section className="border-y border-border bg-surface py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Browse by Category"
            description="Find the exact musical vibe for your wedding, corporate event, or concert."
          />
          {categories.length === 0 ? (
            <EmptyState
              title="No categories available"
              description="Categories added by the platform team will appear here."
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {categories.map((cat) => {
                const count = allSingers.filter(
                  (s) =>
                    s.genres.includes(cat.name) ||
                    s.eventTypes.includes(cat.name) ||
                    s.city === cat.name
                ).length;
                return (
                  <Link
                    key={cat.id}
                    to={`/explore-singers?genre=${encodeURIComponent(cat.name)}`}
                    className="rounded-[18px] border border-border bg-background p-5 hover:border-primary/40 hover:bg-primary-container/60 transition-colors flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-text-main">{cat.name}</p>
                      <p className="text-xs text-text-muted mt-0.5 tabular-nums">
                        {count} {count === 1 ? 'Singer' : 'Singers'}
                      </p>
                    </div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-container text-primary shrink-0">
                      <Music className="h-5 w-5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <SectionHeader
          title="How It Works"
          description="Three simple steps to book your ideal performer."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card title="1. Discover & Filter" icon={Compass} className="rounded-[18px]">
            <p className="text-sm text-text-muted leading-relaxed">
              Browse verified singers by genre, city, budget, language, and
              availability.
            </p>
          </Card>
          <Card title="2. Audition Portfolios" icon={Mic2} className="rounded-[18px]">
            <p className="text-sm text-text-muted leading-relaxed">
              Watch live performance clips, check indicative packages, and read
              verified client reviews.
            </p>
          </Card>
          <Card title="3. Send Hiring Request" icon={CheckCircle2} className="rounded-[18px]">
            <p className="text-sm text-text-muted leading-relaxed">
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
            <Card title="Verified Talent" icon={ShieldCheck} className="rounded-[18px]">
              <p className="text-sm text-text-muted leading-relaxed">
                Every singer profile is reviewed by our team before going live.
              </p>
            </Card>
            <Card title="Transparent Packages" icon={Sparkles} className="rounded-[18px]">
              <p className="text-sm text-text-muted leading-relaxed">
                Clear starting fees and package inclusions with no hidden
                surprises.
              </p>
            </Card>
            <Card title="Direct Communication" icon={Mic2} className="rounded-[18px]">
              <p className="text-sm text-text-muted leading-relaxed">
                Connect directly with artists for custom setlists and event
                requirements.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Client Reviews */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <SectionHeader
          title="Verified Client Reviews"
          description="Feedback from completed bookings on SingerHire."
        />
        <EmptyState
          title="Explore verified singer reviews on artist profiles"
          description="All ratings and reviews on SingerHire come from completed bookings and are displayed on each singer's profile."
          actionLabel="Explore Singers"
          onAction={() => navigate('/explore-singers')}
        />
      </section>
    </div>
  );
}
