import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompare, X } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  SearchInput,
  Select,
  SingerCard,
  Toast,
} from '../../components/common';
import {
  fetchPublicSingersApi,
  fetchUserFavouritesApi,
  toggleUserFavouriteApi,
} from '../../services/platformApi';
import { normalizePublicSinger } from '../../utils/singerMapper';

export default function UserFavouritesPage() {
  const [allSingers, setAllSingers] = useState([]);
  const [favouriteIds, setFavouriteIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [compareIds, setCompareIds] = useState([]);
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [favRes, sngRes] = await Promise.all([
        fetchUserFavouritesApi(),
        fetchPublicSingersApi(),
      ]);
      if (!active) return;
      if (!favRes.ok) {
        setError(favRes.error || 'Failed to load favourites.');
      } else {
        setFavouriteIds(favRes.data?.favouriteIds || []);
        setError('');
      }
      if (sngRes.ok && sngRes.data?.singers) {
        setAllSingers(sngRes.data.singers.map(normalizePublicSinger));
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const favouriteSingers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allSingers.filter(
      (s) =>
        favouriteIds.includes(s.id) &&
        (!q ||
          s.name.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q))
    ).sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'fee') return a.startingFee - b.startingFee;
      return a.name.localeCompare(b.name);
    });
  }, [allSingers, favouriteIds, query, sortBy]);

  const compareSingers = allSingers.filter((s) => compareIds.includes(s.id));

  const toggleCompare = (id) => {
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter((c) => c !== id));
      return;
    }
    if (compareIds.length >= 3) {
      setToastMsg('You can compare up to 3 singers at a time.');
      return;
    }
    setCompareIds([...compareIds, id]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved Singers"
        description="Manage your favourite vocalists and compare up to 3 side-by-side."
        actions={
          <Link to="/explore-singers">
            <Button variant="primary" size="sm">
              Explore More
            </Button>
          </Link>
        }
      />

      {toastMsg && (
        <Toast
          type="warning"
          title="Comparison Limit"
          message={toastMsg}
          onClose={() => setToastMsg('')}
        />
      )}

      {favouriteIds.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search saved singers..."
            className="sm:max-w-xs"
          />
          <Select
            options={[
              { value: 'name', label: 'Sort: Name' },
              { value: 'rating', label: 'Sort: Highest Rated' },
              { value: 'fee', label: 'Sort: Lowest Fee' },
            ]}
            value={sortBy}
            onChange={setSortBy}
            searchable={false}
            className="w-48"
          />
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <Card>
          <p className="py-6 text-center text-sm text-text-muted">
            Loading saved singers...
          </p>
        </Card>
      ) : favouriteSingers.length === 0 ? (
        <EmptyState
          title="No saved singers yet"
          description="Tap the heart icon on any singer card to save them here."
          actionLabel="Explore Singers"
          onAction={() => (window.location.href = '/explore-singers')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favouriteSingers.map((singer) => {
            const isCompared = compareIds.includes(singer.id);
            return (
              <div key={singer.id} className="space-y-2">
                <SingerCard
                  singer={singer}
                  isFavourite
                  onToggleFavourite={async (id) => {
                    const res = await toggleUserFavouriteApi(id);
                    if (res.ok && res.data?.favouriteIds) {
                      setFavouriteIds(res.data.favouriteIds);
                      setCompareIds((prev) => prev.filter((c) => c !== id));
                    } else if (!res.ok) {
                      setError(res.error || 'Unable to update favourite.');
                    }
                  }}
                />
                <Button
                  variant={isCompared ? 'secondary' : 'outline'}
                  size="sm"
                  className="w-full"
                  leftIcon={GitCompare}
                  onClick={() => toggleCompare(singer.id)}
                >
                  {isCompared ? 'Selected for Compare' : 'Compare Singer'}
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {/* Comparison Table */}
      {compareSingers.length > 0 && (
        <Card
          title={`Singer Comparison (${compareSingers.length}/3)`}
          headerAction={
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCompareIds([])}
            >
              Clear All
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-3 pr-4 text-xs font-semibold text-text-muted">
                    Attribute
                  </th>
                  {compareSingers.map((s) => (
                    <th key={s.id} className="py-3 px-4 font-semibold text-text-main">
                      <div className="flex items-center justify-between gap-2">
                        <span>{s.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleCompare(s.id)}
                          className="text-text-muted hover:text-danger cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="py-3 pr-4 text-text-muted">Genres</td>
                  {compareSingers.map((s) => (
                    <td key={s.id} className="py-3 px-4">{s.genres.join(', ')}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-text-muted">City</td>
                  {compareSingers.map((s) => (
                    <td key={s.id} className="py-3 px-4">{s.city}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-text-muted">Experience</td>
                  {compareSingers.map((s) => (
                    <td key={s.id} className="py-3 px-4">{s.experienceYears} yrs</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-text-muted">Languages</td>
                  {compareSingers.map((s) => (
                    <td key={s.id} className="py-3 px-4">{s.languages.join(', ')}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-text-muted">Rating</td>
                  {compareSingers.map((s) => (
                    <td key={s.id} className="py-3 px-4">{s.rating} ★ ({s.reviewCount})</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-text-muted">Indicative Fee</td>
                  {compareSingers.map((s) => (
                    <td key={s.id} className="py-3 px-4 font-semibold text-primary">
                      ₹{s.startingFee.toLocaleString('en-IN')}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
