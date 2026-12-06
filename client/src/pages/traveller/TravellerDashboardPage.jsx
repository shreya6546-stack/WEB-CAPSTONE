import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarRange,
  Ticket,
  Bookmark,
  Star,
  User,
  Trash2,
  Plus,
  ExternalLink,
} from 'lucide-react';
import {
  bookingService,
  reviewService,
  tripService,
  userService,
} from '../../services/voyageServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { LoadingState, EmptyState } from '../../components/StateViews';
import ImageWithFallback from '../../components/ImageWithFallback';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function TravellerDashboardPage() {
  const { user, toggleSaveDestination } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [savedDestinations, setSavedDestinations] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [tripsRes, bookingsRes, savedRes, revRes] = await Promise.all([
        tripService.list(),
        bookingService.list(),
        userService.getSavedDestinations(),
        reviewService.list({ mine: 'true' }),
      ]);
      setTrips(tripsRes.data || []);
      setBookings(bookingsRes.data || []);
      setSavedDestinations(savedRes.data || []);
      setReviews(revRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRemoveSaved = async (destId) => {
    try {
      const res = await toggleSaveDestination(destId);
      setSavedDestinations((prev) => prev.filter((d) => d._id !== destId));
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await bookingService.cancel(cancelTarget._id);
      showToast('Booking cancelled.', 'success');
      setCancelTarget(null);
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  const upcomingTrips = trips.filter((t) => t.status !== 'Completed');
  const pastTrips = trips.filter((t) => t.status === 'Completed');

  if (loading) {
    return (
      <div className="container page-shell">
        <LoadingState message="Loading your traveller workspace..." />
      </div>
    );
  }

  return (
    <div className="container page-shell">
      <div className="dashboard-layout">
        {/* Sidebar */}
        <aside className="dashboard-sidebar">
          <div style={{ paddingBottom: 14, borderBottom: '1px solid var(--color-border)' }}>
            <div className="text-sm text-muted">Traveller Account</div>
            <h2 style={{ fontSize: '1.28rem', marginTop: 2 }}>{user?.name}</h2>
            <div className="text-sm text-muted">{user?.email}</div>
          </div>

          <nav className="sidebar-nav">
            <button type="button" className={`sidebar-tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
              <LayoutDashboard size={17} /> Overview
            </button>
            <button type="button" className={`sidebar-tab ${tab === 'bookings' ? 'active' : ''}`} onClick={() => setTab('bookings')}>
              <Ticket size={17} /> My Bookings ({bookings.length})
            </button>
            <button type="button" className={`sidebar-tab ${tab === 'trips' ? 'active' : ''}`} onClick={() => setTab('trips')}>
              <CalendarRange size={17} /> Trips & History ({trips.length})
            </button>
            <button type="button" className={`sidebar-tab ${tab === 'saved' ? 'active' : ''}`} onClick={() => setTab('saved')}>
              <Bookmark size={17} /> Saved Places ({savedDestinations.length})
            </button>
            <button type="button" className={`sidebar-tab ${tab === 'reviews' ? 'active' : ''}`} onClick={() => setTab('reviews')}>
              <Star size={17} /> My Reviews ({reviews.length})
            </button>
            <Link to="/profile" className="sidebar-tab">
              <User size={17} /> Profile Settings
            </Link>
          </nav>
        </aside>

        {/* Main Content */}
        <div className="stack-lg">
          {tab === 'overview' && (
            <>
              <div className="card card-body" style={{ backgroundColor: 'var(--color-beige)' }}>
                <div className="flex-between flex-wrap">
                  <div>
                    <p className="section-eyebrow">Welcome Back</p>
                    <h1 style={{ fontSize: '1.9rem' }}>Ready for your next departure, {user?.name.split(' ')[0]}?</h1>
                    <p className="text-muted text-sm" style={{ marginTop: 4 }}>
                      Track bookings, update day-wise itineraries, and revisit saved destinations.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <Link to="/planner" className="btn btn-primary btn-sm">
                      <Plus size={15} /> Plan a Trip
                    </Link>
                    <Link to="/packages" className="btn btn-secondary btn-sm">
                      Browse Packages
                    </Link>
                  </div>
                </div>
              </div>

              <div className="grid-4">
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{upcomingTrips.length}</div>
                    <div className="stat-label">Active Trips</div>
                  </div>
                  <div className="stat-icon"><CalendarRange size={20} /></div>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{bookings.length}</div>
                    <div className="stat-label">Total Bookings</div>
                  </div>
                  <div className="stat-icon"><Ticket size={20} /></div>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{savedDestinations.length}</div>
                    <div className="stat-label">Saved Places</div>
                  </div>
                  <div className="stat-icon"><Bookmark size={20} /></div>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-value">{reviews.length}</div>
                    <div className="stat-label">Reviews Written</div>
                  </div>
                  <div className="stat-icon"><Star size={20} /></div>
                </div>
              </div>

              {/* Recent Bookings Preview */}
              <div className="card card-body">
                <div className="flex-between" style={{ marginBottom: 14 }}>
                  <h2 style={{ fontSize: '1.3rem' }}>Recent Bookings</h2>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('bookings')}>
                    View All
                  </button>
                </div>
                {bookings.length === 0 ? (
                  <p className="text-sm text-muted">You haven’t made any package bookings yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Reference</th>
                          <th>Package</th>
                          <th>Dates</th>
                          <th>Status</th>
                          <th>Payment</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.slice(0, 4).map((b) => (
                          <tr key={b._id}>
                            <td><strong>{b.bookingRef}</strong></td>
                            <td>{b.packageId?.title}</td>
                            <td className="text-sm text-muted">{formatDate(b.startDate)}</td>
                            <td><StatusBadge status={b.status} /></td>
                            <td><StatusBadge status={b.paymentStatus} /></td>
                            <td>
                              <Link to={`/bookings/${b._id}`} className="btn btn-secondary btn-sm">
                                Details
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'bookings' && (
            <div className="stack-md">
              <div className="flex-between">
                <h1 style={{ fontSize: '1.7rem' }}>My Bookings</h1>
                <Link to="/packages" className="btn btn-primary btn-sm">Book a Package</Link>
              </div>
              {bookings.length === 0 ? (
                <EmptyState
                  icon={Ticket}
                  title="No bookings yet"
                  description="Explore curated tour packages and submit a booking request."
                  action={<Link to="/packages" className="btn btn-teal btn-sm">Explore Packages</Link>}
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Booking Ref</th>
                        <th>Package</th>
                        <th>Dates</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Payment</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map((b) => (
                        <tr key={b._id}>
                          <td><strong>{b.bookingRef}</strong></td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{b.packageId?.title}</div>
                            <div className="text-sm text-muted">{b.packageId?.destinationId?.name}</div>
                          </td>
                          <td className="text-sm">{formatDate(b.startDate)}</td>
                          <td><strong>{formatCurrency(b.total)}</strong></td>
                          <td><StatusBadge status={b.status} /></td>
                          <td><StatusBadge status={b.paymentStatus} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <Link to={`/bookings/${b._id}`} className="btn btn-secondary btn-sm">
                                {b.status === 'Completed' && !b.hasReview ? 'Review' : 'View'}
                              </Link>
                              {['Pending', 'Confirmed'].includes(b.status) && (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => setCancelTarget(b)}
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'trips' && (
            <div className="stack-md">
              <div className="flex-between">
                <h1 style={{ fontSize: '1.7rem' }}>Trips & History</h1>
                <Link to="/planner" className="btn btn-primary btn-sm">
                  <Plus size={15} /> Open Trip Planner
                </Link>
              </div>

              {trips.length === 0 ? (
                <EmptyState
                  icon={CalendarRange}
                  title="No trips created yet"
                  description="Create a trip and organize your day-by-day itinerary."
                  action={<Link to="/planner" className="btn btn-teal btn-sm">Create Trip</Link>}
                />
              ) : (
                <>
                  <h2 style={{ fontSize: '1.25rem' }}>Upcoming & Planning ({upcomingTrips.length})</h2>
                  <div className="grid-2">
                    {upcomingTrips.map((t) => (
                      <div key={t._id} className="card card-body stack-sm">
                        <div className="flex-between">
                          <StatusBadge status={t.status} />
                          <span className="text-sm text-muted">{t.itineraryCount || 0} activities</span>
                        </div>
                        <h3 style={{ fontSize: '1.2rem' }}>{t.title}</h3>
                        <p className="text-sm text-muted">
                          {t.destinationId?.name}, {t.destinationId?.country} · {formatDate(t.startDate)} – {formatDate(t.endDate)}
                        </p>
                        <Link
                          to={
                            t.bookingId?._id
                              ? `/planner/booking/${t.bookingId._id}`
                              : `/planner?tripId=${t._id}`
                          }
                          className="btn btn-secondary btn-sm"
                          style={{ alignSelf: 'flex-start' }}
                        >
                          Open Itinerary <ExternalLink size={14} />
                        </Link>
                      </div>
                    ))}
                  </div>

                  {pastTrips.length > 0 && (
                    <>
                      <h2 style={{ fontSize: '1.25rem', marginTop: 12 }}>Completed Trip History ({pastTrips.length})</h2>
                      <div className="grid-2">
                        {pastTrips.map((t) => (
                          <div key={t._id} className="card card-body stack-sm">
                            <StatusBadge status={t.status} />
                            <h3 style={{ fontSize: '1.15rem' }}>{t.title}</h3>
                            <p className="text-sm text-muted">{formatDate(t.startDate)} – {formatDate(t.endDate)}</p>
                            <Link to={`/planner?tripId=${t._id}`} className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }}>
                              View Itinerary
                            </Link>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {tab === 'saved' && (
            <div className="stack-md">
              <div className="flex-between">
                <h1 style={{ fontSize: '1.7rem' }}>Saved Destinations</h1>
                <Link to="/destinations" className="btn btn-secondary btn-sm">Explore More</Link>
              </div>
              {savedDestinations.length === 0 ? (
                <EmptyState
                  icon={Bookmark}
                  title="No saved destinations"
                  description="Bookmark destinations while browsing to keep them handy for future trips."
                  action={<Link to="/destinations" className="btn btn-primary btn-sm">Browse Destinations</Link>}
                />
              ) : (
                <div className="grid-3">
                  {savedDestinations.map((dest) => (
                    <div key={dest._id} className="card">
                      <Link to={`/destinations/${dest._id}`} style={{ display: 'block', aspectRatio: '16 / 10', overflow: 'hidden' }}>
                        <ImageWithFallback
                          src={dest.images?.[0]}
                          alt={dest.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </Link>
                      <div className="card-body stack-sm">
                        <h3 style={{ fontSize: '1.18rem' }}>{dest.name}</h3>
                        <p className="text-sm text-muted">{dest.country} · {dest.category}</p>
                        <div className="flex-between" style={{ paddingTop: 8 }}>
                          <Link to={`/planner?destinationId=${dest._id}`} className="btn btn-teal btn-sm">
                            Plan Trip
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleRemoveSaved(dest._id)}
                            aria-label="Remove saved destination"
                          >
                            <Trash2 size={15} color="var(--color-danger)" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'reviews' && (
            <div className="stack-md">
              <h1 style={{ fontSize: '1.7rem' }}>My Submitted Reviews</h1>
              {reviews.length === 0 ? (
                <EmptyState
                  icon={Star}
                  title="No reviews submitted yet"
                  description="Once a package booking is marked Completed, you can leave a verified review from its booking page."
                />
              ) : (
                <div className="stack-md">
                  {reviews.map((rev) => (
                    <div key={rev._id} className="card card-body stack-sm">
                      <div className="flex-between">
                        <strong>{rev.packageId?.title}</strong>
                        <span className="badge badge-teal">{rev.rating} / 5 Stars</span>
                      </div>
                      {rev.title && <h4>{rev.title}</h4>}
                      <p className="text-sm text-muted">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Booking?"
        message={`Are you sure you want to cancel booking ${cancelTarget?.bookingRef}?`}
        confirmText="Cancel Booking"
        loading={cancelling}
        onConfirm={handleCancelBooking}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
