import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, BadgeCheck, Mic2 } from 'lucide-react';
import { Button } from './Button';
import { StarRating } from './StarRating';

export function SingerCard({ singer, isFavourite = false, onToggleFavourite }) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatarSrc = singer.avatar || singer.image || '';
  const showImage = Boolean(avatarSrc) && !imgFailed;

  return (
    <div className="group rounded-[18px] border border-border bg-surface shadow-xs overflow-hidden transition-all duration-150 hover:shadow-md hover:border-border-strong flex flex-col">
      <div className="relative h-56 w-full overflow-hidden bg-slate-100">
        {showImage ? (
          <img
            src={avatarSrc}
            alt={singer.name}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/10 via-slate-100 to-secondary/10 text-primary">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface/90 shadow-xs border border-border">
              <Mic2 className="h-7 w-7 text-primary" />
            </div>
            <span className="text-xs font-semibold text-text-muted px-3 text-center truncate max-w-full">
              {singer.name}
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={() => onToggleFavourite?.(singer.id)}
          aria-label={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
          className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 backdrop-blur-xs border border-border shadow-xs hover:scale-105 transition-transform cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 ${
              isFavourite
                ? 'fill-danger text-danger'
                : 'text-text-muted hover:text-danger'
            }`}
          />
        </button>
        {singer.verified && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-surface/95 backdrop-blur-xs px-2.5 py-1 text-[11px] font-semibold text-primary shadow-xs">
            <BadgeCheck className="h-3.5 w-3.5" />
            Verified
          </span>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-semibold text-text-main truncate">
              {singer.name}
            </h3>
            <span className="text-xs font-medium text-text-muted shrink-0">
              {singer.experienceYears} yrs
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-text-muted">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{singer.city}</span>
            <span>•</span>
            <span className="truncate">{singer.languages.join(', ')}</span>
          </div>

          <StarRating
            rating={singer.rating}
            reviewCount={singer.reviewCount}
            size="sm"
          />

          <div className="flex flex-wrap gap-1.5 pt-1">
            {singer.genres.slice(0, 3).map((genre) => (
              <span
                key={genre}
                className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-text-main"
              >
                {genre}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-text-muted">Starting from</p>
            <p className="text-sm font-bold text-text-main tabular-nums">
              ₹{singer.startingFee.toLocaleString('en-IN')}
            </p>
          </div>
          <Link to={`/singers/${singer.id}`}>
            <Button variant="primary" size="sm">
              View Profile
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
