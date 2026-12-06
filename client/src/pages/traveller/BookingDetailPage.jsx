import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Star, Calendar, CalendarPlus, Users, CreditCard } from 'lucide-react';
import { bookingService, reviewService } from '../../services/voyageServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { LoadingState, ErrorState } from '../../components/StateViews';
import { formatCurrency, formatDate, getDashboardPathByRole } from '../../utils/formatters';

export default function BookingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadBooking = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingService.getById(id);
      setBooking(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  if (loading) {
    return (
      <div className="container page-shell">
        <LoadingState message="Loading booking details..." />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="container page-shell">
        <ErrorState message={error || 'Booking not found.'} onRetry={loadBooking} />
      </div>
    );
  }

  const pkg = booking.packageId;
  const isOwner = booking.userId?._id === user?._id;
  const canCancel = isOwner && ['Pending', 'Confirmed'].includes(booking.status);
  const canRetryPay =
    isOwner &&
    ['Pending', 'Failed'].includes(booking.paymentStatus) &&
    !['Cancelled', 'Rejected'].includes(booking.status);
  const canReview = isOwner && booking.status === 'Completed' && !booking.hasReview;
  const canPlanTrip =
    (isOwner || user?.role === 'admin') &&
    booking.paymentStatus === 'Successful' &&
    !['Cancelled', 'Rejected'].includes(booking.status);

  const handleRetryPayment = async () => {
    setActionLoading(true);
    try {
      await bookingService.retryPayment(booking._id, {
        paymentMethod: booking.paymentMethod || 'Mock Card',
        simulateOutcome: 'success',
      });
      showToast('Mock payment succeeded!', 'success');
      loadBooking();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    setActionLoading(true);
    try {
      await bookingService.cancel(booking._id);
      showToast('Booking cancelled.', 'success');
      setCancelModalOpen(false);
      loadBooking();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (comment.trim().length < 10) {
      showToast('Please write at least 10 characters in your review.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      await reviewService.create({
        bookingId: booking._id,
        rating,
        title: reviewTitle,
        comment,
      });
      showToast('Review submitted! Thank you for sharing your experience.', 'success');
      loadBooking();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="container page-shell" style={{ maxWidth: 880 }}>
      <Link to={getDashboardPathByRole(user?.role)} className="btn btn-ghost btn-sm" style={{ marginBottom: 18 }}>
        <ArrowLeft size={16} /> Back to Dashboard
      </Link>

      <div className="card card-body stack-md" style={{ marginBottom: 24 }}>
        <div className="flex-between flex-wrap">
          <div>
            <p className="section-eyebrow">Booking Reference</p>
            <h1 style={{ fontSize: '2rem' }}>{booking.bookingRef}</h1>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <StatusBadge status={booking.status} prefix="Booking" />
            <StatusBadge status={booking.paymentStatus} prefix="Payment" />
          </div>
        </div>

        {booking.statusNote && (
          <div style={{ padding: '10px 14px', backgroundColor: 'var(--color-beige)', borderRadius: 'var(--radius-sm)', fontSize: '0.9rem' }}>
            {booking.statusNote}
          </div>
        )}

        <div className="grid-2" style={{ paddingTop: 8 }}>
          <div className="stack-sm">
            <h3 style={{ fontSize: '1.15rem' }}>Package Information</h3>
            <p>
              <Link to={`/packages/${pkg?._id}`} style={{ color: 'var(--color-teal)', fontWeight: 600 }}>
                {pkg?.title}
              </Link>
            </p>
            <p className="text-sm text-muted">
              {pkg?.destinationId?.name}, {pkg?.destinationId?.country}
            </p>
            <p className="text-sm text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={14} /> {formatDate(booking.startDate)} – {formatDate(booking.endDate)}
            </p>
            <p className="text-sm text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Users size={14} /> {booking.travellers} {booking.travellers === 1 ? 'Traveller' : 'Travellers'}
            </p>
          </div>

          <div className="stack-sm">
            <h3 style={{ fontSize: '1.15rem' }}>Payment & Provider</h3>
            <p className="text-sm">
              <strong>Provider:</strong> {booking.providerId?.companyName || booking.providerId?.name}
            </p>
            <p className="text-sm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <CreditCard size={14} /> {booking.paymentMethod} ({booking.transactionId || 'N/A'})
            </p>
            <p className="text-sm">
              <strong>Total Paid / Due:</strong>{' '}
              <span style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--color-navy)' }}>
                {formatCurrency(booking.total)}
              </span>
            </p>
          </div>
        </div>

        <hr className="divider" />

        <div>
          <h3 style={{ fontSize: '1.1rem', marginBottom: 10 }}>Traveller Manifest</h3>
          <div className="grid-3" style={{ gap: 10 }}>
            {(booking.travellerDetails || []).map((t, idx) => (
              <div key={idx} style={{ padding: 12, backgroundColor: 'var(--color-bg)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
                <strong className="text-sm">{t.name}</strong>
                <div className="text-sm text-muted">
                  {t.age ? `Age ${t.age}` : ''} {t.email ? `· ${t.email}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>

        {(canPlanTrip || canRetryPay || canCancel) && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 8 }}>
            {canPlanTrip && (
              <Link to={`/planner/booking/${booking._id}`} className="btn btn-teal">
                <CalendarPlus size={16} /> {booking.hasItinerary ? 'View Itinerary' : 'Plan This Trip'}
              </Link>
            )}
            {canRetryPay && (
              <button type="button" className="btn btn-teal" disabled={actionLoading} onClick={handleRetryPayment}>
                {actionLoading ? 'Processing...' : 'Complete Mock Payment'}
              </button>
            )}
            {canCancel && (
              <button type="button" className="btn btn-danger" disabled={actionLoading} onClick={() => setCancelModalOpen(true)}>
                Cancel Booking
              </button>
            )}
          </div>
        )}
      </div>

      {/* Review Form for Completed Bookings */}
      {canReview && (
        <form onSubmit={handleSubmitReview} className="card card-body stack-md">
          <h2 style={{ fontSize: '1.35rem' }}>Review Your Completed Trip</h2>
          <p className="text-sm text-muted">
            Your trip is complete! Share honest feedback to help future Tripora travellers.
          </p>

          <div className="form-group">
            <span className="form-label">Rating</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
                  aria-label={`Rate ${n} stars`}
                >
                  <Star size={24} fill={n <= rating ? '#D99B26' : 'none'} color={n <= rating ? '#D99B26' : '#CBD5E1'} />
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="rev-title" className="form-label">Headline (Optional)</label>
            <input
              id="rev-title"
              type="text"
              className="form-control"
              placeholder="Summarize your experience"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="rev-comment" className="form-label">Review</label>
            <textarea
              id="rev-comment"
              rows="3"
              className="form-control"
              placeholder="What stood out about the itinerary, guide, and logistics?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={submittingReview}>
              {submittingReview ? 'Submitting...' : 'Publish Review'}
            </button>
          </div>
        </form>
      )}

      {booking.hasReview && booking.review && (
        <div className="card card-body stack-sm">
          <div className="flex-between">
            <h3 style={{ fontSize: '1.15rem' }}>Your Submitted Review</h3>
            <span className="badge badge-success">{booking.review.rating} / 5 Stars</span>
          </div>
          {booking.review.title && <strong>{booking.review.title}</strong>}
          <p className="text-muted text-sm">{booking.review.comment}</p>
        </div>
      )}

      <ConfirmModal
        open={cancelModalOpen}
        title="Cancel Booking?"
        message="Are you sure you want to cancel this booking? Any successful mock payment will be marked as Refunded."
        confirmText="Yes, Cancel Booking"
        loading={actionLoading}
        onConfirm={handleCancelBooking}
        onCancel={() => setCancelModalOpen(false)}
      />
    </div>
  );
}
