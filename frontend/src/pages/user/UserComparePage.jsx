import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Plus, X } from 'lucide-react';
import { Button, EmptyState, PageHeader, StarRating } from '../../components/common';
import {
  fetchPublicSingersApi,
  fetchUserFavouritesApi,
} from '../../services/platformApi';
import { normalizePublicSinger } from '../../utils/singerMapper';

export default function UserComparePage() {
  const [allSingers, setAllSingers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [sRes, fRes] = await Promise.all([
        fetchPublicSingersApi(),
        fetchUserFavouritesApi(),
      ]);
      if (!active) return;
      const list = (sRes.ok ? sRes.data?.singers || [] : []).map(
        normalizePublicSinger
      );
      const favIds = fRes.ok ? fRes.data?.favouriteIds || [] : [];
      setAllSingers(list);
      setSelectedIds(
        favIds.length >= 2
          ? favIds.slice(0, 3)
          : list.slice(0, 3).map((s) => s.id)
      );
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const comparedSingers = allSingers.filter((s) => selectedIds.includes(s.id));
  const availableToAdd = allSingers.filter((s) => !selectedIds.includes(s.id));

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
        Loading singers for comparison...
      </div>
    );
  }

  const removeSinger = (id) => {
    setSelectedIds((prev) => prev.filter((item) => item !== id));
  };

  const addSinger = (id) => {
    if (!id || selectedIds.length >= 3) return;
    setSelectedIds((prev) => [...prev, id]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Side-by-Side Comparison"
        description="Evaluate experience, languages, pricing, ratings, and availability before sending a request."
        actions={
          selectedIds.length < 3 && availableToAdd.length > 0 ? (
            <div className="flex items-center gap-2">
              <select
                aria-label="Add singer to comparison"
                defaultValue=""
                onChange={(e) => {
                  addSinger(e.target.value);
                  e.target.value = '';
                }}
                className="h-9 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-text-main focus:outline-none focus:border-primary"
              >
                <option value="" disabled>
                  + Add singer ({selectedIds.length}/3)
                </option>
                {availableToAdd.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
            </div>
          ) : null
        }
      />

      {comparedSingers.length === 0 ? (
        <EmptyState
          title="No singers selected to compare"
          description="Add up to 3 singers from your favourites or explore the marketplace."
          actionLabel="Explore Singers"
          onAction={() => (window.location.href = '/user/explore')}
        />
      ) : (
        <div className="rounded-[20px] border border-border bg-surface shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-border">
                <th className="p-5 w-44 text-xs font-semibold uppercase tracking-wider text-text-muted align-top">
                  Attribute
                </th>
                {comparedSingers.map((singer) => (
                  <th key={singer.id} className="p-5 border-l border-border align-top">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        {singer.avatar || singer.image ? (
                          <img
                            src={singer.avatar || singer.image}
                            alt={singer.name}
                            className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-100"
                          />
                        ) : (
                          <div className="flex w-12 h-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-secondary/15 text-sm font-bold text-primary shrink-0">
                            {(singer.name || 'S').slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-display text-base font-bold text-text-main truncate">
                            {singer.name}
                          </p>
                          <p className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                            <BadgeCheck className="h-3.5 w-3.5" />
                            Verified Artist
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSinger(singer.id)}
                        aria-label={`Remove ${singer.name}`}
                        className="rounded-lg p-1 text-text-muted hover:bg-slate-100 hover:text-text-main cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              <tr>
                <td className="p-4 font-semibold text-text-muted">City</td>
                {comparedSingers.map((s) => (
                  <td key={s.id} className="p-4 border-l border-border text-text-main">
                    {s.city}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-text-muted">Genres</td>
                {comparedSingers.map((s) => (
                  <td key={s.id} className="p-4 border-l border-border">
                    <div className="flex flex-wrap gap-1.5">
                      {s.genres.map((g) => (
                        <span
                          key={g}
                          className="rounded-full bg-secondary-container text-secondary px-2.5 py-0.5 text-xs font-medium"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-text-muted">Experience</td>
                {comparedSingers.map((s) => (
                  <td key={s.id} className="p-4 border-l border-border text-text-main tabular-nums">
                    {s.experienceYears} years
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-text-muted">Languages</td>
                {comparedSingers.map((s) => (
                  <td key={s.id} className="p-4 border-l border-border text-text-main">
                    {s.languages.join(', ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-text-muted">Rating</td>
                {comparedSingers.map((s) => (
                  <td key={s.id} className="p-4 border-l border-border">
                    <StarRating rating={s.rating} reviewCount={s.reviewCount} size="sm" />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-text-muted">Starting Fee</td>
                {comparedSingers.map((s) => (
                  <td key={s.id} className="p-4 border-l border-border font-bold text-primary tabular-nums">
                    ₹{s.startingFee.toLocaleString('en-IN')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-text-muted">Availability</td>
                {comparedSingers.map((s) => (
                  <td key={s.id} className="p-4 border-l border-border">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        s.availability === 'Available'
                          ? 'bg-emerald-50 text-success'
                          : 'bg-amber-50 text-warning'
                      }`}
                    >
                      {s.availability}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-text-muted">Action</td>
                {comparedSingers.map((s) => (
                  <td key={s.id} className="p-4 border-l border-border">
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/user/hire-request/${s.id}`}>
                        <Button variant="primary" size="sm" leftIcon={Plus}>
                          Hire
                        </Button>
                      </Link>
                      <Link to={`/singers/${s.id}`}>
                        <Button variant="outline" size="sm">
                          Profile
                        </Button>
                      </Link>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
