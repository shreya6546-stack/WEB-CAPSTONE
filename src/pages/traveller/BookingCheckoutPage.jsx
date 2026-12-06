import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  CreditCard,
  Calendar,
  CalendarPlus,
  Users,
} from 'lucide-react';
import { bookingService, packageService } from '../../services/voyageServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { LoadingState, ErrorState } from '../../components/StateViews';
import { formatCurrency, formatDate, toDateInputValue } from '../../utils/formatters';

export default function BookingCheckoutPage() {
  const { packageId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [pkg, setPkg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [startDate, setStartDate] = useState(
    searchParams.get('startDate') || toDateInputValue(new Date(Date.now() + 14 * 86400000))
  );
  const [travellers, setTravellers] = useState(
    Math.max(1, Number(searchParams.get('travellers')) || 2)
  );
  const [travellerDetails, setTravellerDetails] = useState([
    { name: user?.name || '', age: 30, email: user?.email || '' },
    { name: '', age: 28, email: '' },
  ]);
  const [specialRequests, setSpecialRequests] = useState('');

  // Mock Payment state
  const [paymentMethod, setPaymentMethod] = useState('Mock Card');
  const [simulateOutcome, setSimulateOutcome] = useState('success');
  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);

  useEffect(() => {
    let active = true;
    packageService
      .getById(packageId)
      .then((res) => {
        if (active) setPkg(res.data.package);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [packageId]);

  useEffect(() => {
    setTravellerDetails((prev) => {
      const next = [...prev];
      while (next.length < travellers) {
        const saved = user?.preferences?.savedTravellers?.[next.length - 1];
        next.push({
          name: saved?.name || '',
          age: saved?.age || '',
          email: '',
        });
      }
      return next.slice(0, travellers);
    });
  }, [travellers, user]);

  if (loading) {
    return (
      <div className="container page-shell">
        <LoadingState message="Preparing booking checkout..." />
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

  const endDate = new Date(
    new Date(startDate).getTime() + (pkg.durationDays - 1) * 24 * 60 * 60 * 1000
  );
  const total = pkg.price * travellers;

  const updateTravellerField = (idx, field, val) => {
    setTravellerDetails((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (travellerDetails.some((t) => !t.name.trim())) {
      showToast('Please enter a name for every traveller.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookingService.create({
        packageId: pkg._id,
        startDate,
        endDate: toDateInputValue(endDate),
        travellers,
        travellerDetails,
        specialRequests,
        paymentMethod,
        simulateOutcome,
      });
      setCreatedBooking(res.data);
      showToast(
        res.message,
        res.data.paymentStatus === 'Successful' ? 'success' : 'error'
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetrySuccessPayment = async () => {
    if (!createdBooking) return;
    setSubmitting(true);
    try {
      const res = await bookingService.retryPayment(createdBooking._id, {
        paymentMethod,
        simulateOutcome: 'success',
      });
      setCreatedBooking((prev) => ({
        ...prev,
        status: res.data.status,
        paymentStatus: res.data.paymentStatus,
        transactionId: res.data.transactionId,
        statusNote: res.data.statusNote,
      }));
      showToast('Mock payment succeeded!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdBooking) {
    const paid = createdBooking.paymentStatus === 'Successful';
    return (
      <div className="container page-shell" style={{ maxWidth: 720 }}>
        <div className="card card-body stack-md" style={{ padding: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {paid ? (
              <CheckCircle2 size={36} color="var(--color-success)" />
            ) : (
              <XCircle size={36} color="var(--color-danger)" />
            )}
            <div>
              <p className="section-eyebrow" style={{ marginBottom: 2 }}>
                {!paid
                  ? 'Mock Payment Failed'
                  : createdBooking.status === 'Confirmed'
                  ? 'Booking Confirmed'
                  : 'Booking Request Submitted'}
              </p>
              <h1 style={{ fontSize: '1.85rem' }}>
                Reference: {createdBooking.bookingRef}
              </h1>
            </div>
          </div>

          <p className="text-muted">{createdBooking.statusNote}</p>

          <div
            style={{
              backgroundColor: 'var(--color-beige)',
              padding: 18,
              borderRadius: 'var(--radius-sm)',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 14,
            }}
          >
            <div>
              <div className="text-sm text-muted">Package</div>
              <strong>{pkg.title}</strong>
            </div>
            <div>
              <div className="text-sm text-muted">Destination</div>
              <strong>
                {pkg.destinationId?.name}
                {pkg.destinationId?.country ? `, ${pkg.destinationId.country}` : ''}
              </strong>
            </div>
            <div>
              <div className="text-sm text-muted">Travel Dates</div>
              <strong>
                {formatDate(createdBooking.startDate)} – {formatDate(createdBooking.endDate)}
              </strong>
            </div>
            <div>
              <div className="text-sm text-muted">Travellers</div>
              <strong>
                {createdBooking.travellers}{' '}
                {createdBooking.travellers === 1 ? 'Traveller' : 'Travellers'}
              </strong>
            </div>
            <div>
              <div className="text-sm text-muted">Booking Status</div>
              <div style={{ marginTop: 4 }}>
                <StatusBadge status={createdBooking.status} />
              </div>
            </div>
            <div>
              <div className="text-sm text-muted">Mock Payment Status</div>
              <div style={{ marginTop: 4 }}>
                <StatusBadge status={createdBooking.paymentStatus} />
              </div>
            </div>
            <div>
              <div className="text-sm text-muted">Transaction ID</div>
              <strong style={{ fontSize: '0.9rem' }}>{createdBooking.transactionId}</strong>
            </div>
            <div>
              <div className="text-sm text-muted">Total Amount</div>
              <strong style={{ fontSize: '1.1rem', color: 'var(--color-navy)' }}>
                {formatCurrency(createdBooking.total)}
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingTop: 8 }}>
            {paid && (
              <Link to={`/planner/booking/${createdBooking._id}`} className="btn btn-teal btn-lg">
                <CalendarPlus size={18} /> Plan This Trip
              </Link>
            )}
            {!paid && (
              <button
                type="button"
                className="btn btn-teal"
                disabled={submitting}
                onClick={handleRetrySuccessPayment}
              >
                {submitting ? 'Retrying...' : 'Retry with Test Payment Success'}
              </button>
            )}
            <Link to={`/bookings/${createdBooking._id}`} className="btn btn-primary">
              View Full Booking Details
            </Link>
            <Link to="/dashboard" className="btn btn-secondary">
              Go to Traveller Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-shell">
      <Link to={`/packages/${pkg._id}`} className="btn btn-ghost btn-sm" style={{ marginBottom: 18 }}>
        <ArrowLeft size={16} /> Back to Package
      </Link>

      <div style={{ marginBottom: 24 }}>
        <p className="section-eyebrow">Booking & Mock Payment</p>
        <h1 className="section-title">Complete Your Reservation Request</h1>
      </div>

      <div
        style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 28, alignItems: 'start' }}
        className="checkout-grid"
      >
        <form onSubmit={handleSubmitBooking} className="stack-lg">
          {/* Dates & Group Size */}
          <div className="card card-body stack-md">
            <h2 style={{ fontSize: '1.3rem' }}>1. Travel Dates & Group Size</h2>
            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="chk-date" className="form-label">Departure Date</label>
                <input
                  id="chk-date"
                  type="date"
                  className="form-control"
                  value={startDate}
                  min={toDateInputValue(new Date())}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="chk-trav" className="form-label">Travellers (Max {pkg.capacity})</label>
                <input
                  id="chk-trav"
                  type="number"
                  min="1"
                  max={pkg.capacity}
                  className="form-control"
                  value={travellers}
                  onChange={(e) => setTravellers(Math.min(pkg.capacity, Math.max(1, Number(e.target.value) || 1)))}
                  required
                />
              </div>
            </div>
          </div>

          {/* Traveller Details */}
          <div className="card card-body stack-md">
            <h2 style={{ fontSize: '1.3rem' }}>2. Traveller Details</h2>
            {travellerDetails.map((trav, idx) => (
              <div
                key={idx}
                style={{
                  padding: 14,
                  backgroundColor: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <div className="text-sm" style={{ fontWeight: 700, color: 'var(--color-navy)', marginBottom: 10 }}>
                  {idx === 0 ? 'Lead Traveller' : `Traveller ${idx + 1}`}
                </div>
                <div className="grid-3" style={{ gap: 10 }}>
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={trav.name}
                      onChange={(e) => updateTravellerField(idx, 'name', e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Age</label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      className="form-control"
                      value={trav.age}
                      onChange={(e) => updateTravellerField(idx, 'age', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-control"
                      value={trav.email}
                      onChange={(e) => updateTravellerField(idx, 'email', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}

            <div className="form-group">
              <label htmlFor="chk-req" className="form-label">Special Requests (Optional)</label>
              <textarea
                id="chk-req"
                rows="2"
                className="form-control"
                placeholder="Dietary preferences, accessibility needs, or room notes..."
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
              />
            </div>
          </div>

          {/* Mock Payment Gateway */}
          <div className="card card-body stack-md" style={{ borderColor: 'var(--color-teal)' }}>
            <div className="flex-between">
              <h2 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <CreditCard size={20} color="var(--color-teal)" /> 3. Mock Payment Sandbox
              </h2>
              <span className="badge badge-teal">Academic Demo Mode</span>
            </div>

            <div
              style={{
                display: 'flex',
                gap: 10,
                padding: '10px 14px',
                backgroundColor: 'var(--color-warning-bg)',
                color: 'var(--color-warning)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.86rem',
              }}
            >
              <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>Mock Payment Notice:</strong> Do not enter real credit card or banking credentials. Choose a test payment method and simulated outcome below.
              </span>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="pay-method" className="form-label">Test Payment Method</label>
                <select
                  id="pay-method"
                  className="form-control"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="Mock Card">Mock Card (Sandbox)</option>
                  <option value="Sandbox UPI">Sandbox UPI</option>
                  <option value="Test Bank Transfer">Test Bank Transfer</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="pay-outcome" className="form-label">Simulated Payment Outcome</label>
                <select
                  id="pay-outcome"
                  className="form-control"
                  value={simulateOutcome}
                  onChange={(e) => setSimulateOutcome(e.target.value)}
                >
                  <option value="success">Simulate Payment Success</option>
                  <option value="failure">Simulate Payment Failure</option>
                </select>
              </div>
            </div>

            <p className="form-helper">
              {travellers === 1
                ? 'Single-traveller bookings are confirmed automatically once mock payment succeeds.'
                : 'Group bookings (2+ travellers) are submitted as a request for Travel Partner confirmation after payment.'}
            </p>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting} style={{ width: '100%' }}>
              {submitting
                ? 'Validating & Submitting Booking...'
                : travellers === 1
                ? `Confirm Booking & Run Mock Payment (${formatCurrency(total)})`
                : `Submit Booking Request & Run Mock Payment (${formatCurrency(total)})`}
            </button>
          </div>
        </form>

        {/* Summary Sidebar */}
        <aside className="card card-body stack-md" style={{ position: 'sticky', top: 'calc(var(--navbar-height) + 24px)' }}>
          <h2 style={{ fontSize: '1.28rem' }}>Booking Summary</h2>
          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: 4 }}>{pkg.title}</h3>
            <p className="text-sm text-muted">
              {pkg.destinationId?.name}, {pkg.destinationId?.country}
            </p>
          </div>

          <div className="stack-sm" style={{ fontSize: '0.9rem', padding: '14px 0', borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)' }}>
            <div className="flex-between">
              <span className="text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={14} /> Dates
              </span>
              <strong>
                {formatDate(startDate)} – {formatDate(endDate)}
              </strong>
            </div>
            <div className="flex-between">
              <span className="text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Users size={14} /> Travellers
              </span>
              <strong>{travellers}</strong>
            </div>
            <div className="flex-between">
              <span className="text-muted">Rate per Traveller</span>
              <strong>{formatCurrency(pkg.price)}</strong>
            </div>
          </div>

          <div className="flex-between" style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--color-navy)' }}>
            <span>Total Due</span>
            <span>{formatCurrency(total)}</span>
          </div>
        </aside>
      </div>

      <style>{`
        @media (max-width: 920px) {
          .checkout-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
