import { Link } from 'react-router-dom';
import { Compass, Home, Music2 } from 'lucide-react';
import { Button } from '../../components/common';

export default function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-6">
        <Music2 className="h-8 w-8" />
      </div>
      <h1 className="text-4xl font-extrabold text-text-main">404</h1>
      <p className="mt-2 text-lg font-semibold text-text-main">
        Page Not Found
      </p>
      <p className="mt-1 max-w-md text-sm text-text-muted">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link to="/">
          <Button variant="primary" leftIcon={Home}>
            Back to Home
          </Button>
        </Link>
        <Link to="/explore-singers">
          <Button variant="outline" leftIcon={Compass}>
            Explore Singers
          </Button>
        </Link>
      </div>
    </div>
  );
}
