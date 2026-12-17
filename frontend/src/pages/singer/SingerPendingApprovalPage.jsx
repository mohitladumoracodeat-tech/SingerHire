import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { Button } from '../../components/common';
import { useAuth } from '../../context/AuthContext';

export default function SingerPendingApprovalPage() {
  const { user } = useAuth();
  const status = user?.status || 'Pending Review';
  const reviewReason = user?.reviewReason || '';
  const reviewedAt = user?.reviewedAt
    ? new Date(user.reviewedAt).toLocaleString()
    : '';

  const isRejected = status === 'Rejected';
  const isChanges = status === 'Changes Requested';
  const isApproved = status === 'Approved';

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-10">
      <section className="max-w-xl w-full rounded-[20px] border border-border bg-surface p-8 sm:p-10 shadow-xs text-center flex flex-col items-center gap-5">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center ${
            isRejected
              ? 'bg-rose-50 text-danger'
              : isApproved
                ? 'bg-emerald-50 text-success'
                : 'bg-amber-50 text-warning'
          }`}
        >
          {isRejected ? (
            <XCircle className="h-8 w-8" />
          ) : isApproved ? (
            <CheckCircle2 className="h-8 w-8" />
          ) : (
            <Clock className="h-8 w-8" />
          )}
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold border ${
            isRejected
              ? 'bg-rose-50 text-danger border-rose-200'
              : isApproved
                ? 'bg-emerald-50 text-success border-emerald-200'
                : 'bg-amber-50 text-warning border-amber-200'
          }`}
        >
          {status}
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-text-main">
          {isRejected
            ? 'Application Not Approved'
            : isChanges
              ? 'Profile Changes Requested'
              : isApproved
                ? 'Your Singer Profile is Approved!'
                : 'Your Singer Profile is Under Review'}
        </h1>
        <p className="text-sm sm:text-base text-text-muted leading-relaxed">
          {isRejected
            ? 'Our curation team reviewed your application and could not approve it at this time. Review the feedback below or contact support.'
            : isChanges
              ? 'Please update your profile details based on the review feedback below so our team can re-evaluate your application.'
              : isApproved
                ? 'Your profile is live and you can now access all singer studio features.'
                : 'Thank you for submitting your artist portfolio! Our curation team is reviewing your audio samples and profile details. Approval typically takes 24–48 hours.'}
        </p>

        {reviewReason && (
          <div
            role="alert"
            className="w-full rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-left text-xs sm:text-sm text-rose-800 space-y-1"
          >
            <p className="font-semibold flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Review Feedback
            </p>
            <p>{reviewReason}</p>
            {reviewedAt && (
              <p className="text-[11px] text-rose-600">Reviewed on {reviewedAt}</p>
            )}
          </div>
        )}

        <div className="w-full rounded-2xl border border-border bg-background p-5 text-left space-y-3 text-xs sm:text-sm">
          <div className="flex items-center justify-between">
            <span className="font-medium text-text-main">1. Application Submitted</span>
            <span className="font-semibold text-success">Complete</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium text-text-main">2. Audio &amp; Video Screening</span>
            <span
              className={`font-semibold ${
                isApproved
                  ? 'text-success'
                  : isRejected
                    ? 'text-danger'
                    : 'text-warning'
              }`}
            >
              {isApproved ? 'Complete' : isRejected ? 'Rejected' : 'In Progress'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium text-text-muted">3. Live on Explore Singers</span>
            <span className="font-semibold text-text-muted">
              {isApproved ? 'Live' : 'Queued'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to={isApproved ? '/singer/dashboard' : '/singer/profile'}>
            <Button variant="outline">
              {isApproved ? 'Go to Dashboard' : 'Update Submission'}
            </Button>
          </Link>
          <Link to="/singer/support">
            <Button variant="secondary">Contact Review Team</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
