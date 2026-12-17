import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  Button,
  Drawer,
  EmptyState,
  Pagination,
  Select,
  SingerCard,
  Toast,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import {
  fetchPublicSingersApi,
  fetchUserFavouritesApi,
  toggleUserFavouriteApi,
} from '../../services/platformApi';
import { normalizePublicSinger } from '../../utils/singerMapper';

const ITEMS_PER_PAGE = 9;

const GENRE_OPTIONS = [
  'Playback',
  'Bollywood',
  'Sufi',
  'Ghazal',
  'Classical',
  'Folk',
  'Devotional',
  'Indie Pop',
  'Live Band',
].map((g) => ({ value: g, label: g }));

const CITY_OPTIONS = [
  'Mumbai',
  'Delhi',
  'Jaipur',
  'Bengaluru',
  'Pune',
  'Chennai',
  'Chandigarh',
].map((c) => ({ value: c, label: c }));

const EVENT_OPTIONS = [
  'Wedding',
  'Corporate',
  'Concert',
  'Private Party',
  'Cultural',
].map((e) => ({ value: e, label: e }));

const LANGUAGE_OPTIONS = [
  'Hindi',
  'English',
  'Punjabi',
  'Urdu',
  'Rajasthani',
  'Marathi',
  'Tamil',
  'Malayalam',
  'Sanskrit',
].map((l) => ({ value: l, label: l }));

const EXPERIENCE_OPTIONS = [
  { value: '0-4', label: '0 - 4 yrs' },
  { value: '5-8', label: '5 - 8 yrs' },
  { value: '9+', label: '9+ yrs' },
];

const BUDGET_OPTIONS = [
  { value: 'under-20k', label: 'Under ₹20,000' },
  { value: '20k-30k', label: '₹20,000 - ₹30,000' },
  { value: '30k+', label: '₹30,000+' },
];

const RATING_OPTIONS = [
  { value: '4.5', label: '4.5★ & above' },
  { value: '4.7', label: '4.7★ & above' },
  { value: '4.8', label: '4.8★ & above' },
];

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Sort: Recommended' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'experience', label: 'Most Experienced' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'recent', label: 'Recently Added' },
];

export default function ExploreSingersPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [genre, setGenre] = useState(searchParams.get('genre') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [eventType, setEventType] = useState('');
  const [language, setLanguage] = useState('');
  const [experience, setExperience] = useState('');
  const [budget, setBudget] = useState('');
  const [minRating, setMinRating] = useState('');
  const [availability, setAvailability] = useState('');
  const [sortBy, setSortBy] = useState('recommended');
  const [page, setPage] = useState(1);
  const { user } = useAuth();
  const [singers, setSingers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [favourites, setFavourites] = useState([]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const res = await fetchPublicSingersApi();
      if (!active) return;
      if (res.ok && res.data?.singers) {
        setSingers(res.data.singers.map(normalizePublicSinger));
        setLoadError('');
      } else {
        setSingers([]);
        setLoadError(res.error || 'Failed to load singers.');
      }
      if (user?.role === 'user') {
        const fRes = await fetchUserFavouritesApi();
        if (active && fRes.ok && fRes.data?.favouriteIds) {
          setFavourites(fRes.data.favouriteIds);
        }
      } else {
        setFavourites([]);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [user?.role]);

  const hasActiveFilters = Boolean(
    query ||
      genre ||
      city ||
      eventType ||
      language ||
      experience ||
      budget ||
      minRating ||
      availability
  );

  const resetFilters = () => {
    setQuery('');
    setGenre('');
    setCity('');
    setEventType('');
    setLanguage('');
    setExperience('');
    setBudget('');
    setMinRating('');
    setAvailability('');
    setPage(1);
  };

  const filteredSingers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const c = city.trim().toLowerCase();
    const list = singers.filter((s) => {
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.city.toLowerCase().includes(q) &&
        !s.genres.some((g) => g.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (genre && !s.genres.includes(genre)) return false;
      if (c && !s.city.toLowerCase().includes(c)) return false;
      if (eventType && !s.eventTypes.includes(eventType)) return false;
      if (language && !s.languages.includes(language)) return false;
      if (experience === '0-4' && s.experienceYears > 4) return false;
      if (experience === '5-8' && (s.experienceYears < 5 || s.experienceYears > 8)) return false;
      if (experience === '9+' && s.experienceYears < 9) return false;
      if (budget === 'under-20k' && s.startingFee >= 20000) return false;
      if (budget === '20k-30k' && (s.startingFee < 20000 || s.startingFee > 30000)) return false;
      if (budget === '30k+' && s.startingFee <= 30000) return false;
      if (minRating && s.rating < Number(minRating)) return false;
      if (availability && s.availability !== availability) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'experience') return b.experienceYears - a.experienceYears;
      if (sortBy === 'price_asc') return a.startingFee - b.startingFee;
      if (sortBy === 'recent') return b.reviewCount - a.reviewCount;
      return Number(b.featured) - Number(a.featured);
    });
  }, [singers, query, genre, city, eventType, language, experience, budget, minRating, availability, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredSingers.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedSingers = filteredSingers.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const handleToggleFav = async (id) => {
    if (user?.role !== 'user') {
      setToastMsg('Please log in with a User account to save favourites.');
      return;
    }
    const res = await toggleUserFavouriteApi(id);
    if (res.ok && res.data?.favouriteIds) {
      setFavourites(res.data.favouriteIds);
    } else {
      setToastMsg(res.error || 'Could not update favourite.');
    }
  };

  const filterInputs = (
    <div className="space-y-4">
      <Select
        label="Genre"
        placeholder="All Genres"
        options={GENRE_OPTIONS}
        value={genre}
        onChange={(v) => {
          setGenre(v);
          setPage(1);
        }}
      />
      <Select
        label="City"
        placeholder="All Cities"
        options={CITY_OPTIONS}
        value={city}
        onChange={(v) => {
          setCity(v);
          setPage(1);
        }}
      />
      <Select
        label="Event Type"
        placeholder="All Event Types"
        options={EVENT_OPTIONS}
        value={eventType}
        onChange={(v) => {
          setEventType(v);
          setPage(1);
        }}
      />
      <Select
        label="Language"
        placeholder="All Languages"
        options={LANGUAGE_OPTIONS}
        value={language}
        onChange={(v) => {
          setLanguage(v);
          setPage(1);
        }}
      />
      <Select
        label="Experience"
        placeholder="Any experience"
        options={EXPERIENCE_OPTIONS}
        value={experience}
        onChange={(v) => {
          setExperience(v);
          setPage(1);
        }}
        searchable={false}
      />
      <Select
        label="Budget"
        placeholder="Any budget"
        options={BUDGET_OPTIONS}
        value={budget}
        onChange={(v) => {
          setBudget(v);
          setPage(1);
        }}
        searchable={false}
      />
      <Select
        label="Minimum Rating"
        placeholder="Any rating"
        options={RATING_OPTIONS}
        value={minRating}
        onChange={(v) => {
          setMinRating(v);
          setPage(1);
        }}
        searchable={false}
      />
      <Select
        label="Availability"
        placeholder="Any availability"
        options={[
          { value: 'Available', label: 'Available' },
          { value: 'Busy', label: 'Busy' },
        ]}
        value={availability}
        onChange={(v) => {
          setAvailability(v);
          setPage(1);
        }}
        searchable={false}
      />
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {toastMsg && (
        <Toast
          type="info"
          title="Notice"
          message={toastMsg}
          onClose={() => setToastMsg('')}
        />
      )}
      {/* Stitch Page Heading & Large Search Bar */}
      <section className="space-y-5">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-text-main">
            Explore Verified Singers
          </h1>
          <p className="mt-1.5 text-base text-text-muted">
            Compare vocalists by style, language, experience, location, and starting event rate.
          </p>
        </div>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="bg-surface border border-border rounded-2xl p-2 shadow-xs flex flex-col md:flex-row items-stretch md:items-center gap-2"
        >
          <div className="flex-1 flex items-center gap-2.5 px-3 py-2">
            <Search className="h-4 w-4 text-text-muted shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by singer name, vocal style, or keyword..."
              aria-label="Search singers"
              className="w-full border-0 p-0 bg-transparent text-sm text-text-main placeholder:text-text-muted focus:outline-none focus:ring-0"
            />
          </div>
          <div className="hidden md:block w-px h-7 bg-border" />
          <div className="flex items-center gap-2 px-3 py-2 md:w-56">
            <MapPin className="h-4 w-4 text-text-muted shrink-0" />
            <input
              type="text"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPage(1);
              }}
              placeholder="Any location"
              aria-label="Location filter"
              className="w-full border-0 p-0 bg-transparent text-sm text-text-main placeholder:text-text-muted focus:outline-none focus:ring-0"
            />
          </div>
          <Button type="submit" variant="primary" size="md" className="shrink-0 px-6">
            Find Singers
          </Button>
        </form>
      </section>

      {/* Stitch 12-Column Sidebar + Results Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col gap-5 bg-surface border border-border rounded-[18px] p-6 shadow-xs sticky top-24">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-base font-semibold text-text-main">Filters</h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                Reset all
              </button>
            )}
          </div>
          {filterInputs}
        </aside>

        {/* Results Area */}
        <div className="lg:col-span-9 flex flex-col gap-5">
          {/* Toolbar: Result count, Mobile Filters button, Sort */}
          <div className="bg-surface border border-border rounded-2xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-text-main">
              Showing <strong className="tabular-nums">{paginatedSingers.length}</strong> of{' '}
              <strong className="tabular-nums">{filteredSingers.length}</strong> verified singers
            </p>
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                leftIcon={SlidersHorizontal}
                className="lg:hidden"
                onClick={() => setMobileFiltersOpen(true)}
              >
                Filters
              </Button>
              <Select
                options={SORT_OPTIONS}
                value={sortBy}
                onChange={setSortBy}
                searchable={false}
                className="w-full min-[360px]:w-48 flex-1 sm:flex-initial"
              />
            </div>
          </div>

          {/* Applied Filter Chips */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2">
              {[
                query && { label: `Search: ${query}`, clear: () => setQuery('') },
                genre && { label: `Genre: ${genre}`, clear: () => setGenre('') },
                city && { label: `City: ${city}`, clear: () => setCity('') },
                eventType && { label: `Event: ${eventType}`, clear: () => setEventType('') },
                language && { label: `Language: ${language}`, clear: () => setLanguage('') },
                experience && { label: `Exp: ${experience} yrs`, clear: () => setExperience('') },
                budget && { label: `Budget: ${budget}`, clear: () => setBudget('') },
                minRating && { label: `Rating: ${minRating}+`, clear: () => setMinRating('') },
                availability && { label: `Status: ${availability}`, clear: () => setAvailability('') },
              ]
                .filter(Boolean)
                .map((chip) => (
                  <span
                    key={chip.label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-container px-3 py-1 text-xs font-medium text-primary"
                  >
                    {chip.label}
                    <button
                      type="button"
                      onClick={() => {
                        chip.clear();
                        setPage(1);
                      }}
                      aria-label={`Remove ${chip.label}`}
                      className="hover:text-blue-800 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-text-muted hover:text-text-main underline cursor-pointer ml-1"
              >
                Clear All
              </button>
            </div>
          )}

          {/* Results Grid */}
          {loading ? (
            <div className="py-12 text-center text-sm text-text-muted">
              Loading verified singers...
            </div>
          ) : loadError ? (
            <EmptyState
              title="Unable to load singers"
              description={loadError}
              actionLabel="Retry"
              onAction={() => window.location.reload()}
            />
          ) : paginatedSingers.length === 0 ? (
            <EmptyState
              title="No singers match your filters"
              description="Try clearing some filters or searching for another genre or city."
              actionLabel="Clear All Filters"
              onAction={resetFilters}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {paginatedSingers.map((singer) => (
                <SingerCard
                  key={singer.id}
                  singer={singer}
                  isFavourite={favourites.includes(singer.id)}
                  onToggleFavourite={handleToggleFav}
                />
              ))}
            </div>
          )}

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      <Drawer
        isOpen={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter Singers"
        footer={
          <div className="flex w-full gap-2">
            <Button variant="outline" className="flex-1" onClick={resetFilters}>
              Reset
            </Button>
            <Button
              variant="primary"
              className="flex-1"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Apply
            </Button>
          </div>
        }
      >
        {filterInputs}
      </Drawer>
    </div>
  );
}
