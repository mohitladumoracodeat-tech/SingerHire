import { Link } from 'react-router-dom';
import { Compass, Home, Music2 } from 'lucide-react';
import { Button } from '../../components/common';

export default function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-14">
      <section className="max-w-lg w-full rounded-[20px] border border-border bg-surface p-8 sm:p-10 text-center shadow-xs flex flex-col items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-container text-primary">
          <Music2 className="h-8 w-8" />
        </div>
        <span className="font-mono text-xs font-semibold px-3 py-1 rounded-full bg-secondary-container text-secondary">
          ERROR 404
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-text-main">
          This stage is empty.
        </h1>
        <p className="text-sm sm:text-base text-text-muted max-w-md leading-relaxed">
          The singer profile or page you&apos;re looking for has moved or doesn&apos;t
          exist. Let&apos;s get you back to the music.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link to="/">
            <Button variant="primary" leftIcon={Home}>
              Return Home
            </Button>
          </Link>
          <Link to="/explore-singers">
            <Button variant="outline" leftIcon={Compass}>
              Explore Singers
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
