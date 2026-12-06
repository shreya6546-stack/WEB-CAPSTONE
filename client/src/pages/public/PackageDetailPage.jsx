import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  X as XIcon,
  Clock,
  Users,
  MapPin,
  Star,
  Building,
  Calendar,
} from 'lucide-react';
import { packageService } from '../../services/voyageServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ImageWithFallback from '../../components/ImageWithFallback';
import StatusBadge from '../../components/StatusBadge';
import { LoadingState, ErrorState } from '../../components/StateViews';
import { formatCurrency, formatDate, toDateInputValue } from '../../utils/formatters';

export default function PackageDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [pkg, setPkg] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [startDate, setStartDate] = useState('');
  const [travellers, setTravellers] = useState(2);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await packageService.getById(id);
        if (active) {
          const loadedPkg = res.data.package;
          setPkg(loadedPkg);
          setReviews(res.data.reviews || []);
          const firstDate = loadedPkg.availableDates?.[0]?.startDate;
          setStartDate(
            firstDate
              ? toDateInputValue(firstDate)
              : toDateInputValue(new Date(Date.now() + 14 * 86400000))
          );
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
        <LoadingState message="Loading package details..." />
      </div>
    );
  }

  if (error || !pkg) {
    return (
      <div className="container page-shell">
        <ErrorState message={error || 'Package not found.'} onRetry={() => navigate('/packages')} />
      </div>
    );
  }

  const dest = pkg.destinationId;
  const provider = pkg.providerId;
  const computedTotal = pkg.price * travellers;
  const isAvailable = pkg.status !== 'Unavailable';

  const handleProceedToBooking = (e) => {
    e.preventDefault();
    if (!startDate) {
      showToast('Please select a departure date.', 'error');
      return;
    }
    if (travellers < 1 || travellers > pkg.capacity) {
      showToast(`Travellers must be between 1 and ${pkg.capacity}.`, 'error');
      return;
    }

    const checkoutUrl = `/bookings/new/${pkg._id}?startDate=${encodeURIComponent(startDate)}&travellers=${travellers}`;
    if (!isAuthenticated) {
      showToast('Please sign in as a traveller to complete your booking.', 'info');
      navigate('/login', { state: { from: { pathname: checkoutUrl } } });
      return;
    }
    if (user.role === 'partner') {
      showToast('Partner accounts cannot submit traveller bookings. Sign in with a traveller account.', 'error');
      return;
    }
    navigate(checkoutUrl);
  };

  return (
    <div className="container page-shell">
      <Link to="/packages" className="btn btn-ghost btn-sm" style={{ marginBottom: 18 }}>
        <ArrowLeft size={16} /> Back to Packages
      </Link>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.55fr 1fr',
          gap: 32,
          alignItems: 'start',
        }}
        className="pkg-detail-grid"
      >
        {/* Left Main Content */}
        <div className="stack-lg">
          <div>
            <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--color-border)', aspectRatio: '16 / 9' }}>
              <ImageWithFallback
                src={pkg.images?.[0] || dest?.images?.[0]}
                alt={pkg.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="badge badge-neutral">{pkg.type}</span>
              <StatusBadge status={pkg.status} />
              {pkg.ratingCount > 0 && (
                <span className="badge badge-teal">
                  <Star size={13} fill="currentColor" /> {pkg.ratingAverage.toFixed(1)} ({pkg.ratingCount} reviews)
                </span>
              )}
            </div>

            <h1 style={{ fontSize: 'clamp(1.85rem, 3vw, 2.5rem)', marginBottom: 8 }}>{pkg.title}</h1>

            <div className="flex-wrap" style={{ display: 'flex', gap: 18, color: 'var(--color-text-muted)', fontSize: '0.92rem', marginBottom: 18 }}>
              {dest && (
                <Link to={`/destinations/${dest._id}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--color-teal)', fontWeight: 600 }}>
                  <MapPin size={15} /> {dest.name}, {dest.country}
                </Link>
              )}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Clock size={15} /> {pkg.durationDays} Days
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Users size={15} /> Up to {pkg.capacity} travellers
              </span>
            </div>

            <p style={{ fontSize: '1.02rem', lineHeight: 1.75 }}>{pkg.description}</p>
          </div>

          {/* Inclusions & Exclusions */}
          <div className="grid-2">
            <div className="card card-body">
              <h3 style={{ fontSize: '1.15rem', marginBottom: 12 }}>What’s Included</h3>
              <ul className="stack-sm" style={{ listStyle: 'none' }}>
                {(pkg.inclusions || []).map((item, idx) => (
                  <li key={idx} className="text-sm" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <Check size={16} color="var(--color-success)" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card card-body">
              <h3 style={{ fontSize: '1.15rem', marginBottom: 12 }}>Not Included</h3>
              <ul className="stack-sm" style={{ listStyle: 'none' }}>
                {(pkg.exclusions || []).map((item, idx) => (
                  <li key={idx} className="text-sm text-muted" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <XIcon size={16} color="var(--color-danger)" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Scheduled Departures */}
          {pkg.availableDates?.length > 0 && (
            <div className="card card-body">
              <h3 style={{ fontSize: '1.15rem', marginBottom: 12 }}>Upcoming Partner Departures</h3>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {pkg.availableDates.map((d, idx) => (
                  <button
                    key={d._id || idx}
                    type="button"
                    className={`btn btn-sm ${
                      startDate === toDateInputValue(d.startDate) ? 'btn-teal' : 'btn-secondary'
                    }`}
                    onClick={() => setStartDate(toDateInputValue(d.startDate))}
                  >
                    <Calendar size={14} /> {formatDate(d.startDate)} · {d.spotsAvailable} spots
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Partner Info */}
          {provider && (
            <div className="card card-body" style={{ backgroundColor: 'var(--color-beige)' }}>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <div className="stat-icon">
                  <Building size={20} />
                </div>
                <div>
                  <div className="text-sm text-muted">Hosted by Travel Partner</div>
                  <h3 style={{ fontSize: '1.15rem' }}>{provider.companyName || provider.name}</h3>
                  {provider.bio && <p className="text-sm text-muted" style={{ marginTop: 4 }}>{provider.bio}</p>}
                </div>
              </div>
            </div>
          )}

          {/* Reviews */}
          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: 14 }}>Verified Traveller Reviews</h2>
            {reviews.length === 0 ? (
              <div className="card card-body text-muted text-sm">
                No reviews have been posted for this package yet.
              </div>
            ) : (
              <div className="stack-md">
                {reviews.map((rev) => (
                  <article key={rev._id} className="card card-body stack-sm">
                    <div className="flex-between">
                      <strong>{rev.userId?.name || 'Traveller'}</strong>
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
                    {rev.title && <h4>{rev.title}</h4>}
                    <p className="text-muted text-sm">{rev.comment}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Booking Card */}
        <aside className="card card-body" style={{ position: 'sticky', top: 'calc(var(--navbar-height) + 24px)' }}>
          <div style={{ paddingBottom: 16, borderBottom: '1px solid var(--color-border)', marginBottom: 18 }}>
            <div className="text-sm text-muted">From</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', fontWeight: 700, color: 'var(--color-navy)' }}>
                {formatCurrency(pkg.price)}
              </span>
              <span className="text-muted text-sm">per traveller</span>
            </div>
          </div>

          <form onSubmit={handleProceedToBooking} className="stack-md">
            <div className="form-group">
              <label htmlFor="pkg-start-date" className="form-label">Select Start Date</label>
              <input
                id="pkg-start-date"
                type="date"
                className="form-control"
                value={startDate}
                min={toDateInputValue(new Date())}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="pkg-travellers" className="form-label">Number of Travellers</label>
              <select
                id="pkg-travellers"
                className="form-control"
                value={travellers}
                onChange={(e) => setTravellers(Number(e.target.value))}
              >
                {Array.from({ length: Math.min(pkg.capacity, 10) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Traveller' : 'Travellers'}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ backgroundColor: 'var(--color-beige)', padding: 14, borderRadius: 'var(--radius-sm)' }}>
              <div className="flex-between text-sm" style={{ marginBottom: 6 }}>
                <span>
                  {formatCurrency(pkg.price)} × {travellers} {travellers === 1 ? 'traveller' : 'travellers'}
                </span>
                <span>{formatCurrency(computedTotal)}</span>
              </div>
              <div className="flex-between" style={{ fontWeight: 700, color: 'var(--color-navy)', paddingTop: 8, borderTop: '1px solid var(--color-border)' }}>
                <span>Estimated Total</span>
                <span>{formatCurrency(computedTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              disabled={!isAvailable}
            >
              {isAvailable ? 'Check Availability & Book' : 'Currently Unavailable'}
            </button>

            <p className="form-helper" style={{ textAlign: 'center' }}>
              You will review traveller details and complete a clearly labelled mock payment on the next step.
            </p>
          </form>
        </aside>

        <style>{`
          @media (max-width: 920px) {
            .pkg-detail-grid { grid-template-columns: 1fr !important; }
          }
        `}</style>
      </div>
    </div>
  );
}
