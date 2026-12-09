import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import {
  Button,
  Drawer,
  EmptyState,
  FilterControls,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  SingerCard,
} from '../../components/common';
import { SINGERS } from '../../data/singers';
import { getFavouriteIds, toggleFavouriteId } from '../../utils/favourites';

const ITEMS_PER_PAGE = 8;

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
  { value: 'recommended', label: 'Recommended' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'experience', label: 'Most Experienced' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'recent', label: 'Recently Added' },
];

export default function ExploreSingersPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [genre, setGenre] = useState(searchParams.get('genre') || '');
  const [city, setCity] = useState('');
  const [eventType, setEventType] = useState('');
  const [language, setLanguage] = useState('');
  const [experience, setExperience] = useState('');
  const [budget, setBudget] = useState('');
  const [minRating, setMinRating] = useState('');
  const [availability, setAvailability] = useState('');
  const [sortBy, setSortBy] = useState('recommended');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [favourites, setFavourites] = useState(getFavouriteIds);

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
    const list = SINGERS.filter((s) => {
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.city.toLowerCase().includes(q) &&
        !s.genres.some((g) => g.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (genre && !s.genres.includes(genre)) return false;
      if (city && s.city !== city) return false;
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
  }, [query, genre, city, eventType, language, experience, budget, minRating, availability, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredSingers.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedSingers = filteredSingers.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const handleToggleFav = (id) => {
    setFavourites(toggleFavouriteId(id));
  };

  const filterInputs = (
    <>
      <Select
        placeholder="Genre"
        options={GENRE_OPTIONS}
        value={genre}
        onChange={(v) => {
          setGenre(v);
          setPage(1);
        }}
        className="w-full sm:w-40"
      />
      <Select
        placeholder="City"
        options={CITY_OPTIONS}
        value={city}
        onChange={(v) => {
          setCity(v);
          setPage(1);
        }}
        className="w-full sm:w-40"
      />
      <Select
        placeholder="Event Type"
        options={EVENT_OPTIONS}
        value={eventType}
        onChange={(v) => {
          setEventType(v);
          setPage(1);
        }}
        className="w-full sm:w-40"
      />
      <Select
        placeholder="Language"
        options={LANGUAGE_OPTIONS}
        value={language}
        onChange={(v) => {
          setLanguage(v);
          setPage(1);
        }}
        className="w-full sm:w-40"
      />
      <Select
        placeholder="Experience"
        options={EXPERIENCE_OPTIONS}
        value={experience}
        onChange={(v) => {
          setExperience(v);
          setPage(1);
        }}
        searchable={false}
        className="w-full sm:w-36"
      />
      <Select
        placeholder="Budget"
        options={BUDGET_OPTIONS}
        value={budget}
        onChange={(v) => {
          setBudget(v);
          setPage(1);
        }}
        searchable={false}
        className="w-full sm:w-40"
      />
      <Select
        placeholder="Rating"
        options={RATING_OPTIONS}
        value={minRating}
        onChange={(v) => {
          setMinRating(v);
          setPage(1);
        }}
        searchable={false}
        className="w-full sm:w-36"
      />
      <Select
        placeholder="Availability"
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
        className="w-full sm:w-40"
      />
    </>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageHeader
        title="Explore Singers"
        description={`${filteredSingers.length} verified & talented singers available`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={SlidersHorizontal}
              className="sm:hidden"
              onClick={() => setMobileFiltersOpen(true)}
            >
              Filters
            </Button>
            <Select
              options={SORT_OPTIONS}
              value={sortBy}
              onChange={setSortBy}
              searchable={false}
              className="w-44"
            />
          </div>
        }
      />

      {/* Desktop Search & Filters */}
      <FilterControls
        hasActiveFilters={hasActiveFilters}
        onReset={resetFilters}
      >
        <SearchInput
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search singer, genre, or city..."
          className="w-full sm:w-72"
        />
        <div className="hidden sm:flex flex-wrap items-center gap-3">
          {filterInputs}
        </div>
      </FilterControls>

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
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary"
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
      {paginatedSingers.length === 0 ? (
        <EmptyState
          title="No singers match your filters"
          description="Try clearing some filters or searching for another genre or city."
          actionLabel="Clear All Filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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
        <div className="space-y-4">{filterInputs}</div>
      </Drawer>
    </div>
  );
}
