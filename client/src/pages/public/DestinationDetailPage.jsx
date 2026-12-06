import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  MapPin,
  Sun,
  CalendarPlus,
  Bookmark,
  Star,
  ArrowLeft,
  Wallet,
  Compass,
} from 'lucide-react';
import { destinationService, tripService } from '../../services/voyageServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ImageWithFallback from '../../components/ImageWithFallback';
import PackageCard from '../../components/PackageCard';
import StatusBadge from '../../components/StatusBadge';
import { LoadingState, ErrorState } from '../../components/StateViews';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function DestinationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, toggleSaveDestination } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [activeImg, setActiveImg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkingPlan, setCheckingPlan] = useState(false);
  const [planNotice, setPlanNotice] = useState('');
  const [eligibleBookings, setEligibleBookings] = useState([]);
  const [showBookingModal, setShowBookingModal] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await destinationService.getById(id);
        if (active) {
          setData(res.data);
          setActiveImg(0);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="container page-shell">
        <LoadingState message="Loading destination guide..." />
      </div>
    );
  }

  if (error || !data?.destination) {
    return (
      <div className="container page-shell">
        <ErrorState message={error || 'Destination not found.'} onRetry={() => navigate('/destinations')} />
      </div>
    );
  }

  const { destination, packages = [], reviews = [] } = data;
  const savedList = user?.savedDestinations || [];
  const isSaved = savedList.some(
    (item) => (typeof item === 'string' ? item : item._id) === destination._id
  );

  const handleSave = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to save destinations to your profile.', 'info');
      navigate('/login');
      return;
    }
    try {
      const res = await toggleSaveDestination(destination._id);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePlanTrip = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to plan your booked trip for this destination.', 'info');
      navigate('/login', { state: { from: { pathname: `/destinations/${destination._id}` } } });
      return;
    }
    if (user?.role === 'partner') {
      showToast('Partner accounts cannot book or plan traveller trips. Sign in with a traveller account.', 'info');
      return;
    }

    setCheckingPlan(true);
    setPlanNotice('');
    try {
      const res = await tripService.getEligibleBookingsByDestination(destination._id);
      const matches = res.data || [];

      if (matches.length === 0) {
        const msg = `You need to complete a package booking and payment for ${destination.name} before planning this booked trip.`;
        setPlanNotice(msg);
        showToast(msg, 'info');
        return;
      }

      if (matches.length === 1) {
        navigate(`/planner/booking/${matches[0]._id}`);
        return;
      }

      setEligibleBookings(matches);
      setShowBookingModal(true);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCheckingPlan(false);
    }
  };

  return (
    <div className="container page-shell">
      <Link to="/destinations" className="btn btn-ghost btn-sm" style={{ marginBottom: 18 }}>
        <ArrowLeft size={16} /> Back to Destinations
      </Link>

      {/* Gallery + Header Summary */}
      <div className="grid-2" style={{ gap: 32, alignItems: 'start', marginBottom: 44 }}>
        <div>
          <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--color-border)', aspectRatio: '16 / 10' }}>
            <ImageWithFallback
              src={destination.images?.[activeImg]}
              alt={destination.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
          {destination.images?.length > 1 && (
            <div style={{ display: 'flex', gap: 10, marginTop: 12, overflowX: 'auto' }}>
              {destination.images.map((imgUrl, idx) => (
                <button
                  key={imgUrl + idx}
                  type="button"
                  onClick={() => setActiveImg(idx)}
                  style={{
                    width: 96,
                    height: 64,
                    borderRadius: 6,
                    overflow: 'hidden',
                    border: idx === activeImg ? '2px solid var(--color-teal)' : '1px solid var(--color-border)',
                    padding: 0,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <ImageWithFallback
                    src={imgUrl}
                    alt={`${destination.name} gallery ${idx + 1}`}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="stack-md">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-teal">{destination.category}</span>
            <span className="badge badge-neutral">Best in {destination.bestSeason}</span>
          </div>

          <div>
            <h1 style={{ fontSize: 'clamp(2rem, 3.4vw, 2.75rem)', marginBottom: 6 }}>
              {destination.name}
            </h1>
            <p className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <MapPin size={16} />
              {destination.region ? `${destination.region}, ` : ''}
              {destination.country}
            </p>
          </div>

          <p style={{ fontSize: '1.02rem', lineHeight: 1.7, color: 'var(--color-text)' }}>
            {destination.description}
          </p>

          <div
            className="card"
            style={{ backgroundColor: 'var(--color-beige)', padding: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}
          >
            <div>
              <div className="text-sm text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sun size={15} /> Best Time to Visit
              </div>
              <div style={{ fontWeight: 600, color: 'var(--color-navy)', marginTop: 4 }}>
                {destination.bestMonths || destination.bestSeason}
              </div>
            </div>
            <div>
              <div className="text-sm text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Wallet size={15} /> Typical Trip Budget
              </div>
              <div style={{ fontWeight: 600, color: 'var(--color-navy)', marginTop: 4 }}>
                {formatCurrency(destination.averageBudget)} / person
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingTop: 6 }}>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={handlePlanTrip}
              disabled={checkingPlan}
            >
              <CalendarPlus size={18} /> {checkingPlan ? 'Checking Bookings...' : 'Plan This Trip'}
            </button>
            <button
              type="button"
              className={`btn btn-lg ${isSaved ? 'btn-teal' : 'btn-secondary'}`}
              onClick={handleSave}
            >
              <Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} />
              {isSaved ? 'Saved' : 'Save Destination'}
            </button>
          </div>

          {planNotice && (
            <div
              role="status"
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--color-warning-bg)',
                color: 'var(--color-warning)',
                fontSize: '0.9rem',
                border: '1px solid rgba(180, 120, 20, 0.25)',
              }}
            >
              {planNotice}{' '}
              {packages.length > 0 && (
                <a
                  href="#available-packages"
                  style={{ fontWeight: 700, textDecoration: 'underline', marginLeft: 4 }}
                >
                  View Available Packages
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Popular Attractions */}
      {destination.attractions?.length > 0 && (
        <section style={{ marginBottom: 48 }}>
          <h2 style={{ fontSize: '1.65rem', marginBottom: 18 }}>Popular Attractions & Highlights</h2>
          <div className="grid-3">
            {destination.attractions.map((att, idx) => (
              <div key={att._id || idx} className="card card-body">
                <div className="flex-between" style={{ marginBottom: 8 }}>
                  <span className="badge badge-neutral">{att.category || 'Highlight'}</span>
                  <Compass size={16} color="var(--color-teal)" />
                </div>
                <h3 style={{ fontSize: '1.14rem', marginBottom: 6 }}>{att.name}</h3>
                <p className="text-muted text-sm">{att.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Available Packages */}
      <section id="available-packages" style={{ marginBottom: 48 }}>
        <div className="flex-between" style={{ marginBottom: 18 }}>
          <h2 style={{ fontSize: '1.65rem' }}>Available Packages in {destination.name}</h2>
          <Link to={`/packages?destinationId=${destination._id}`} className="text-sm" style={{ color: 'var(--color-teal)', fontWeight: 600 }}>
            View in Packages Catalogue →
          </Link>
        </div>

        {packages.length === 0 ? (
          <div className="card card-body text-muted text-sm">
            No partner packages are currently listed for {destination.name}.
          </div>
        ) : (
          <div className="grid-3">
            {packages.map((pkg) => (
              <PackageCard key={pkg._id} pkg={{ ...pkg, destinationId: destination }} />
            ))}
          </div>
        )}
      </section>

      {/* Traveller Reviews */}
      <section>
        <h2 style={{ fontSize: '1.65rem', marginBottom: 18 }}>Traveller Reviews</h2>
        {reviews.length === 0 ? (
          <div className="card card-body text-muted text-sm">
            No reviews submitted for this destination yet.
          </div>
        ) : (
          <div className="grid-2">
            {reviews.map((rev) => (
              <article key={rev._id} className="card card-body stack-sm">
                <div className="flex-between">
                  <strong style={{ color: 'var(--color-navy)' }}>{rev.userId?.name || 'Traveller'}</strong>
                  <div style={{ display: 'flex', gap: 2 }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={14}
                        fill={n <= rev.rating ? '#D99B26' : 'none'}
                        color={n <= rev.rating ? '#D99B26' : '#CBD5E1'}
                      />
                    ))}
                  </div>
                </div>
                {rev.title && <h4 style={{ fontSize: '1rem' }}>{rev.title}</h4>}
                <p className="text-muted text-sm">{rev.comment}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Booking Selection Modal when multiple paid bookings exist for this destination */}
      {showBookingModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="select-booking-title">
          <div className="modal-card" style={{ maxWidth: 580 }}>
            <div className="flex-between" style={{ marginBottom: 10 }}>
              <h2 id="select-booking-title" style={{ fontSize: '1.4rem' }}>
                Select a Booking for {destination.name}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowBookingModal(false)}
              >
                Close
              </button>
            </div>
            <p className="text-sm text-muted" style={{ marginBottom: 16 }}>
              You have {eligibleBookings.length} paid bookings for {destination.name}. Choose which booking itinerary you want to open.
            </p>

            <div className="stack-sm">
              {eligibleBookings.map((b) => (
                <div
                  key={b._id}
                  className="card card-body"
                  style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <strong>{b.bookingRef}</strong>
                      <StatusBadge status={b.status} />
                      <span className={`badge ${b.hasItinerary ? 'badge-teal' : 'badge-neutral'}`}>
                        {b.hasItinerary
                          ? `Saved Itinerary (${b.itineraryCount} ${b.itineraryCount === 1 ? 'activity' : 'activities'})`
                          : 'No itinerary yet'}
                      </span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{b.packageId?.title}</div>
                    <div className="text-sm text-muted">
                      {formatDate(b.startDate)} – {formatDate(b.endDate)} · {b.travellers}{' '}
                      {b.travellers === 1 ? 'Traveller' : 'Travellers'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-teal btn-sm"
                    onClick={() => {
                      setShowBookingModal(false);
                      navigate(`/planner/booking/${b._id}`);
                    }}
                  >
                    {b.hasItinerary ? 'View Itinerary' : 'Plan This Trip'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
