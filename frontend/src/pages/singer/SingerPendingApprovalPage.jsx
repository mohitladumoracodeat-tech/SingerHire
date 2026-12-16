import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { Button } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { getSingerProfileData } from '../../utils/singerData';

export default function SingerPendingApprovalPage() {
  const { user } = useAuth();
  const profile = getSingerProfileData(user);
  const status = profile?.status || user?.status || 'Pending Review';

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-10">
      <section className="max-w-xl w-full rounded-[20px] border border-border bg-surface p-8 sm:p-10 shadow-xs text-center flex flex-col items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-amber-50 text-warning flex items-center justify-center">
          <Clock className="h-8 w-8" />
        </div>
        <span className="px-3 py-1 rounded-full bg-amber-50 text-warning text-xs font-semibold border border-amber-200">
          {status}
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-text-main">
          Your Singer Profile is Under Review
        </h1>
        <p className="text-sm sm:text-base text-text-muted leading-relaxed">
          Thank you for submitting your artist portfolio! Our curation team is
          reviewing your audio samples and profile details. Approval typically
          takes 24–48 hours.
        </p>

        <div className="w-full rounded-2xl border border-border bg-background p-5 text-left space-y-3 text-xs sm:text-sm">
          <div className="flex items-center justify-between">
            <span className="font-medium text-text-main">1. Application Submitted</span>
            <span className="font-semibold text-success">Complete</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium text-text-main">2. Audio &amp; Video Screening</span>
            <span className="font-semibold text-warning">
              {status === 'Approved' ? 'Complete' : 'In Progress'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium text-text-muted">3. Live on Explore Singers</span>
            <span className="font-semibold text-text-muted">
              {status === 'Approved' ? 'Live' : 'Queued'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/singer/profile">
            <Button variant="outline">Update Submission</Button>
          </Link>
          <Link to="/singer/support">
            <Button variant="secondary">Contact Review Team</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
