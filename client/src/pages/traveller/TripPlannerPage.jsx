import { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams, useParams, useNavigate, Link } from 'react-router-dom';
import {
  Plus,
  Calendar,
  MapPin,
  Users,
  Clock,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  Compass,
  StickyNote,
  Ticket,
} from 'lucide-react';
import { destinationService, tripService } from '../../services/voyageServices';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { LoadingState, EmptyState, ErrorState } from '../../components/StateViews';
import { formatDate, getDayCount, toDateInputValue, formatCurrency } from '../../utils/formatters';

const ACTIVITY_CATEGORIES = ['Sightseeing', 'Dining', 'Transport', 'Stay', 'Activity'];

const initialTripForm = {
  title: '',
  destinationId: '',
  startDate: toDateInputValue(new Date(Date.now() + 14 * 86400000)),
  endDate: toDateInputValue(new Date(Date.now() + 18 * 86400000)),
  travellers: 2,
  budget: 1800,
  pace: 'Balanced',
  accommodation: 'Boutique Hotel',
  notes: '',
  status: 'Planning',
};

const initialActivityForm = {
  title: '',
  location: '',
  category: 'Sightseeing',
  time: '09:00',
  description: '',
  notes: '',
};

export default function TripPlannerPage() {
  const { bookingId: routeBookingId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const bookingIdParam = routeBookingId || searchParams.get('bookingId') || '';

  const [trips, setTrips] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState(searchParams.get('tripId') || '');
  const [activeTrip, setActiveTrip] = useState(null);
  const [activeBooking, setActiveBooking] = useState(null);
  const [itinerary, setItinerary] = useState([]);
  const [activeDay, setActiveDay] = useState(1);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingTrip, setLoadingTrip] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const skipNextTripFetchRef = useRef(null);

  // Trip modal state
  const [showTripModal, setShowTripModal] = useState(false);
  const [editingTripId, setEditingTripId] = useState(null);
  const [tripForm, setTripForm] = useState(initialTripForm);
  const [savingTrip, setSavingTrip] = useState(false);

  // Activity modal state
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [editingActivityId, setEditingActivityId] = useState(null);
  const [activityForm, setActivityForm] = useState(initialActivityForm);
  const [savingActivity, setSavingActivity] = useState(false);

  // Delete confirmation modal
  const [confirmDelete, setConfirmDelete] = useState({ open: false, type: null, id: null, label: '' });
  const [deleting, setDeleting] = useState(false);

  const loadTripsAndDestinations = useCallback(async () => {
    setLoadingList(true);
    setBookingError('');
    try {
      if (bookingIdParam) {
        const [bookingRes, listRes, destRes] = await Promise.allSettled([
          tripService.getOrCreateByBooking(bookingIdParam),
          tripService.list(),
          destinationService.list({ limit: 50, sort: 'name-asc' }),
        ]);

        const destList = destRes.status === 'fulfilled' ? destRes.value.data || [] : [];
        const existingTrips = listRes.status === 'fulfilled' ? listRes.value.data || [] : [];
        setDestinations(destList);

        if (bookingRes.status === 'rejected') {
          setTrips(existingTrips);
          setActiveTrip(null);
          setActiveBooking(null);
          setItinerary([]);
          setBookingError(bookingRes.reason?.message || 'Unable to load booking itinerary.');
          return;
        }

        const { trip, booking, itinerary: loadedItems } = bookingRes.value.data;
        const mergedTrips = existingTrips.some((t) => t._id === trip._id)
          ? existingTrips.map((t) => (t._id === trip._id ? trip : t))
          : [trip, ...existingTrips];

        setTrips(mergedTrips);
        skipNextTripFetchRef.current = trip._id;
        setSelectedTripId(trip._id);
        setActiveTrip(trip);
        setActiveBooking(booking);
        setItinerary(loadedItems || []);
        setActiveDay(1);
        setShowTripModal(false);
        return;
      }

      const [tripsRes, destRes] = await Promise.all([
        tripService.list(),
        destinationService.list({ limit: 50, sort: 'name-asc' }),
      ]);
      const tripList = tripsRes.data || [];
      setTrips(tripList);
      setDestinations(destRes.data || []);

      const paramDest = searchParams.get('destinationId');
      const paramTrip = searchParams.get('tripId');

      if (paramDest) {
        const destMatch = (destRes.data || []).find((d) => d._id === paramDest);
        setTripForm({
          ...initialTripForm,
          destinationId: paramDest,
          title: destMatch ? `${destMatch.name} Escape` : '',
        });
        setEditingTripId(null);
        setShowTripModal(true);
      }

      if (paramTrip && tripList.some((t) => t._id === paramTrip)) {
        setSelectedTripId(paramTrip);
      } else if (tripList.length > 0) {
        setSelectedTripId((prev) =>
          prev && tripList.some((t) => t._id === prev) ? prev : tripList[0]._id
        );
      } else {
        setSelectedTripId('');
        setActiveTrip(null);
        setActiveBooking(null);
        setItinerary([]);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingList(false);
    }
  }, [bookingIdParam, searchParams, showToast]);

  useEffect(() => {
    loadTripsAndDestinations();
  }, [loadTripsAndDestinations]);

  const loadTripDetail = useCallback(
    async (tripId) => {
      if (!tripId) {
        setActiveTrip(null);
        setActiveBooking(null);
        setItinerary([]);
        return;
      }
      setLoadingTrip(true);
      try {
        const res = await tripService.getById(tripId);
        setActiveTrip(res.data.trip);
        setActiveBooking(
          res.data.trip?.bookingId && typeof res.data.trip.bookingId === 'object'
            ? res.data.trip.bookingId
            : null
        );
        setItinerary(res.data.itinerary || []);
        setActiveDay(1);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoadingTrip(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (selectedTripId) {
      if (skipNextTripFetchRef.current === selectedTripId) {
        skipNextTripFetchRef.current = null;
        return;
      }
      loadTripDetail(selectedTripId);
    }
  }, [selectedTripId, loadTripDetail]);

  const openNewTripModal = () => {
    setEditingTripId(null);
    setTripForm({
      ...initialTripForm,
      destinationId: destinations[0]?._id || '',
    });
    setShowTripModal(true);
  };

  const openEditTripModal = (trip) => {
    setEditingTripId(trip._id);
    setTripForm({
      title: trip.title,
      destinationId: trip.destinationId?._id || trip.destinationId,
      startDate: toDateInputValue(trip.startDate),
      endDate: toDateInputValue(trip.endDate),
      travellers: trip.travellers,
      budget: trip.budget || 0,
      pace: trip.preferences?.pace || 'Balanced',
      accommodation: trip.preferences?.accommodation || 'Boutique Hotel',
      notes: trip.preferences?.notes || '',
      status: trip.status || 'Planning',
    });
    setShowTripModal(true);
  };

  const handleSaveTrip = async (e) => {
    e.preventDefault();
    if (new Date(tripForm.endDate) < new Date(tripForm.startDate)) {
      showToast('End date must be on or after the start date.', 'error');
      return;
    }

    setSavingTrip(true);
    try {
      const payload = {
        title: tripForm.title,
        destinationId: tripForm.destinationId,
        startDate: tripForm.startDate,
        endDate: tripForm.endDate,
        travellers: Number(tripForm.travellers),
        budget: Number(tripForm.budget),
        status: tripForm.status,
        preferences: {
          pace: tripForm.pace,
          accommodation: tripForm.accommodation,
          notes: tripForm.notes,
        },
      };

      if (editingTripId) {
        const res = await tripService.update(editingTripId, payload);
        setTrips((prev) => prev.map((t) => (t._id === editingTripId ? res.data : t)));
        if (selectedTripId === editingTripId) {
          loadTripDetail(editingTripId);
        }
        showToast('Trip details updated.', 'success');
      } else {
        const res = await tripService.create(payload);
        setTrips((prev) => [res.data, ...prev]);
        setSelectedTripId(res.data._id);
        setSearchParams({ tripId: res.data._id });
        showToast('New trip created! Start adding day-wise activities.', 'success');
      }
      setShowTripModal(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingTrip(false);
    }
  };

  const openAddActivityModal = () => {
    setEditingActivityId(null);
    setActivityForm({ ...initialActivityForm });
    setShowActivityModal(true);
  };

  const openEditActivityModal = (item) => {
    setEditingActivityId(item._id);
    setActivityForm({
      title: item.title,
      location: item.location || '',
      category: item.category || 'Sightseeing',
      time: item.time || '09:00',
      description: item.description || '',
      notes: item.notes || '',
    });
    setShowActivityModal(true);
  };

  const handleSaveActivity = async (e) => {
    e.preventDefault();
    if (!activeTrip) return;
    setSavingActivity(true);
    try {
      if (editingActivityId) {
        const res = await tripService.updateItineraryItem(editingActivityId, {
          ...activityForm,
          dayNumber: activeDay,
        });
        setItinerary((prev) => prev.map((i) => (i._id === editingActivityId ? res.data : i)));
        showToast('Activity updated.', 'success');
      } else {
        const res = await tripService.addItineraryItem(activeTrip._id, {
          ...activityForm,
          dayNumber: activeDay,
        });
        setItinerary((prev) => [...prev, res.data]);
        showToast(`Activity added to Day ${activeDay}.`, 'success');
      }
      setShowActivityModal(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingActivity(false);
    }
  };

  const dayItems = itinerary
    .filter((item) => item.dayNumber === activeDay)
    .sort((a, b) => a.order - b.order);

  const handleMoveActivity = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= dayItems.length) return;

    const reorderedDay = [...dayItems];
    const [moved] = reorderedDay.splice(index, 1);
    reorderedDay.splice(targetIndex, 0, moved);

    const payload = reorderedDay.map((item, idx) => ({
      id: item._id,
      dayNumber: activeDay,
      order: idx,
    }));

    try {
      const res = await tripService.reorderItinerary(activeTrip._id, payload);
      setItinerary(res.data);
      showToast('Itinerary order saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const executeDelete = async () => {
    setDeleting(true);
    try {
      if (confirmDelete.type === 'trip') {
        await tripService.remove(confirmDelete.id);
        const remaining = trips.filter((t) => t._id !== confirmDelete.id);
        setTrips(remaining);
        if (selectedTripId === confirmDelete.id) {
          setSelectedTripId(remaining[0]?._id || '');
          setActiveTrip(null);
          setItinerary([]);
        }
        showToast('Trip deleted.', 'success');
      } else if (confirmDelete.type === 'activity') {
        await tripService.deleteItineraryItem(confirmDelete.id);
        setItinerary((prev) => prev.filter((i) => i._id !== confirmDelete.id));
        showToast('Activity removed.', 'success');
      }
      setConfirmDelete({ open: false, type: null, id: null, label: '' });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const bookingInfo =
    activeBooking ||
    (activeTrip?.bookingId && typeof activeTrip.bookingId === 'object' ? activeTrip.bookingId : null);
  const effectiveStartDate = bookingInfo?.startDate || activeTrip?.startDate;
  const effectiveEndDate = bookingInfo?.endDate || activeTrip?.endDate;
  const effectiveTravellers = bookingInfo?.travellers ?? activeTrip?.travellers ?? 1;
  const totalDays = activeTrip ? getDayCount(effectiveStartDate, effectiveEndDate) : 1;

  const getDayDateLabel = (dayNum) => {
    if (!effectiveStartDate) return '';
    const d = new Date(effectiveStartDate);
    if (Number.isNaN(d.getTime())) return '';
    const dayDate = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + dayNum - 1)
    );
    return formatDate(dayDate.toISOString());
  };

  const handleSelectTrip = (tripItem) => {
    const linkedBookingId =
      typeof tripItem.bookingId === 'object' ? tripItem.bookingId?._id : tripItem.bookingId;
    if (linkedBookingId) {
      navigate(`/planner/booking/${linkedBookingId}`);
    } else if (routeBookingId || searchParams.get('bookingId')) {
      navigate(`/planner?tripId=${tripItem._id}`);
    } else {
      setSelectedTripId(tripItem._id);
      setSearchParams({ tripId: tripItem._id });
    }
  };

  if (loadingList) {
    return (
      <div className="container page-shell">
        <LoadingState message="Loading your trips and itinerary workspace..." />
      </div>
    );
  }

  if (bookingError) {
    return (
      <div className="container page-shell">
        <ErrorState
          message={bookingError}
          onRetry={loadTripsAndDestinations}
        />
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 16 }}>
          <Link to={`/bookings/${bookingIdParam}`} className="btn btn-secondary btn-sm">
            View Booking Details
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-shell">
      <div className="section-header" style={{ marginBottom: 24 }}>
        <div>
          <p className="section-eyebrow">
            {bookingInfo ? 'Booked Trip Itinerary' : 'Trip Planner & Itinerary Studio'}
          </p>
          <h1 className="section-title">
            {bookingInfo ? 'Plan Your Trip' : 'My Trips & Day-Wise Plans'}
          </h1>
          <p className="section-subtitle">
            {bookingInfo
              ? 'Organize day-by-day activities, places to visit, timings, and personal notes for your booked trip.'
              : 'Build structured multi-day itineraries with timed stops, places to visit, and personal notes.'}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNewTripModal}>
          <Plus size={17} /> Create New Trip
        </button>
      </div>

      {trips.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No trips planned yet"
          description="Create your first trip by picking a destination, travel dates, and group size."
          action={
            <button type="button" className="btn btn-teal" onClick={openNewTripModal}>
              <Plus size={16} /> Plan Your First Trip
            </button>
          }
        />
      ) : (
        <div className="dashboard-layout">
          {/* Left Trip List */}
          <aside className="dashboard-sidebar">
            <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>Your Saved Trips ({trips.length})</h2>
            <div className="stack-sm">
              {trips.map((t) => {
                const isSelected = t._id === selectedTripId;
                const tRef = typeof t.bookingId === 'object' ? t.bookingId?.bookingRef : '';
                return (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => handleSelectTrip(t)}
                    style={{
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-sm)',
                      border: isSelected ? '1px solid var(--color-navy)' : '1px solid var(--color-border)',
                      backgroundColor: isSelected ? 'var(--color-navy)' : 'var(--color-bg)',
                      color: isSelected ? '#ffffff' : 'var(--color-text)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: '0.94rem', marginBottom: 4 }}>{t.title}</div>
                    <div style={{ fontSize: '0.8rem', opacity: isSelected ? 0.85 : 0.72 }}>
                      {t.destinationId?.name || 'Destination'} · {formatDate(t.startDate)}
                    </div>
                    {tRef && (
                      <div style={{ fontSize: '0.74rem', marginTop: 4, opacity: isSelected ? 0.9 : 0.75 }}>
                        Booking: {tRef}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Active Trip & Timeline */}
          <div>
            {loadingTrip || !activeTrip ? (
              <LoadingState message="Loading itinerary..." />
            ) : (
              <div className="stack-lg">
                {/* Trip Summary Card */}
                <div className="card card-body">
                  <div className="flex-between flex-wrap" style={{ marginBottom: 14 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
                        <StatusBadge status={activeTrip.status} />
                        {bookingInfo ? (
                          <span className="badge badge-teal">
                            <Ticket size={12} /> Ref: {bookingInfo.bookingRef}
                          </span>
                        ) : (
                          <span className="badge badge-neutral">{activeTrip.preferences?.pace || 'Balanced'} Pace</span>
                        )}
                      </div>
                      <h2 style={{ fontSize: '1.75rem' }}>{activeTrip.title}</h2>
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      {bookingInfo && (
                        <Link to={`/bookings/${bookingInfo._id}`} className="btn btn-secondary btn-sm">
                          View Booking
                        </Link>
                      )}
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditTripModal(activeTrip)}>
                        <Pencil size={14} /> Edit Trip
                      </button>
                      {!bookingInfo && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            setConfirmDelete({
                              open: true,
                              type: 'trip',
                              id: activeTrip._id,
                              label: activeTrip.title,
                            })
                          }
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {bookingInfo ? (
                    <div
                      style={{
                        backgroundColor: 'var(--color-beige)',
                        padding: 16,
                        borderRadius: 'var(--radius-sm)',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                        gap: 14,
                      }}
                    >
                      <div>
                        <div className="text-sm text-muted">Booked Destination</div>
                        <Link
                          to={`/destinations/${activeTrip.destinationId?._id}`}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--color-teal)', fontWeight: 700, marginTop: 2 }}
                        >
                          <MapPin size={14} /> {activeTrip.destinationId?.name}
                          {activeTrip.destinationId?.country ? `, ${activeTrip.destinationId.country}` : ''}
                        </Link>
                      </div>
                      <div>
                        <div className="text-sm text-muted">Booking Reference</div>
                        <strong style={{ display: 'block', marginTop: 2 }}>{bookingInfo.bookingRef}</strong>
                      </div>
                      <div>
                        <div className="text-sm text-muted">Travel Dates</div>
                        <strong style={{ display: 'block', marginTop: 2 }}>
                          {formatDate(effectiveStartDate)} – {formatDate(effectiveEndDate)} ({totalDays}{' '}
                          {totalDays === 1 ? 'day' : 'days'})
                        </strong>
                      </div>
                      <div>
                        <div className="text-sm text-muted">Travellers</div>
                        <strong style={{ display: 'block', marginTop: 2 }}>
                          {effectiveTravellers} {effectiveTravellers === 1 ? 'Traveller' : 'Travellers'}
                        </strong>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-wrap" style={{ display: 'flex', gap: 20, fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                      <Link
                        to={`/destinations/${activeTrip.destinationId?._id}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--color-teal)', fontWeight: 600 }}
                      >
                        <MapPin size={15} /> {activeTrip.destinationId?.name}, {activeTrip.destinationId?.country}
                      </Link>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Calendar size={15} /> {formatDate(activeTrip.startDate)} – {formatDate(activeTrip.endDate)} ({totalDays} days)
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Users size={15} /> {activeTrip.travellers} {activeTrip.travellers === 1 ? 'Traveller' : 'Travellers'}
                      </span>
                      {activeTrip.budget > 0 && <span>Budget: {formatCurrency(activeTrip.budget)}</span>}
                    </div>
                  )}

                  {activeTrip.preferences?.notes && (
                    <div
                      style={{
                        marginTop: 14,
                        padding: '10px 14px',
                        backgroundColor: 'var(--color-beige)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.88rem',
                      }}
                    >
                      <strong>Trip Notes:</strong> {activeTrip.preferences.notes}
                    </div>
                  )}
                </div>

                {/* Day Navigation & Add Activity */}
                <div className="card card-body">
                  <div className="flex-between flex-wrap" style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {Array.from({ length: totalDays }, (_, i) => i + 1).map((dayNum) => {
                        const count = itinerary.filter((item) => item.dayNumber === dayNum).length;
                        return (
                          <button
                            key={dayNum}
                            type="button"
                            className={`btn btn-sm ${activeDay === dayNum ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setActiveDay(dayNum)}
                          >
                            Day {dayNum} {count > 0 ? `(${count})` : ''}
                          </button>
                        );
                      })}
                    </div>

                    <button type="button" className="btn btn-teal btn-sm" onClick={openAddActivityModal}>
                      <Plus size={15} /> Add Activity to Day {activeDay}
                    </button>
                  </div>

                  <div className="text-sm text-muted" style={{ marginBottom: 18 }}>
                    <strong>Day {activeDay}</strong>
                    {getDayDateLabel(activeDay) ? ` · ${getDayDateLabel(activeDay)}` : ''}
                  </div>

                  {/* Timeline View */}
                  {dayItems.length === 0 ? (
                    <EmptyState
                      icon={Calendar}
                      title={`Day ${activeDay} has no activities yet`}
                      description="Add sightseeing stops, dining reservations, transport, or notes to structure this day."
                      action={
                        <button type="button" className="btn btn-primary btn-sm" onClick={openAddActivityModal}>
                          <Plus size={15} /> Add First Activity
                        </button>
                      }
                    />
                  ) : (
                    <div style={{ position: 'relative', paddingLeft: 26, borderLeft: '2px solid var(--color-border-strong)', marginLeft: 10 }}>
                      <div className="stack-md">
                        {dayItems.map((item, idx) => (
                          <div
                            key={item._id}
                            className="card"
                            style={{ padding: 16, position: 'relative', backgroundColor: '#fdfcfa' }}
                          >
                            <span
                              style={{
                                position: 'absolute',
                                left: -34,
                                top: 20,
                                width: 14,
                                height: 14,
                                borderRadius: '50%',
                                backgroundColor: 'var(--color-teal)',
                                border: '3px solid var(--color-bg)',
                              }}
                            />

                            <div className="flex-between flex-wrap" style={{ marginBottom: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span className="badge badge-neutral">
                                  <Clock size={12} /> {item.time || '09:00'}
                                </span>
                                <span className="badge badge-teal">{item.category}</span>
                                <h3 style={{ fontSize: '1.12rem', fontFamily: 'var(--font-sans)', fontWeight: 600 }}>
                                  {item.title}
                                </h3>
                              </div>

                              <div style={{ display: 'flex', gap: 4 }}>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveActivity(idx, -1)}
                                  title="Move earlier"
                                  aria-label="Move activity up"
                                >
                                  <ArrowUp size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  disabled={idx === dayItems.length - 1}
                                  onClick={() => handleMoveActivity(idx, 1)}
                                  title="Move later"
                                  aria-label="Move activity down"
                                >
                                  <ArrowDown size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => openEditActivityModal(item)}
                                  title="Edit activity"
                                  aria-label="Edit activity"
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() =>
                                    setConfirmDelete({
                                      open: true,
                                      type: 'activity',
                                      id: item._id,
                                      label: item.title,
                                    })
                                  }
                                  title="Delete activity"
                                  aria-label="Delete activity"
                                >
                                  <Trash2 size={15} color="var(--color-danger)" />
                                </button>
                              </div>
                            </div>

                            {item.location && (
                              <div className="text-sm text-muted" style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
                                <MapPin size={14} /> {item.location}
                              </div>
                            )}

                            {item.description && <p className="text-sm" style={{ marginBottom: 6 }}>{item.description}</p>}

                            {item.notes && (
                              <div className="text-sm text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                                <StickyNote size={14} /> <em>{item.notes}</em>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Trip Modal */}
      {showTripModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h2 style={{ fontSize: '1.45rem', marginBottom: 16 }}>
              {editingTripId ? 'Edit Trip Details' : 'Create a New Trip'}
            </h2>
            <form onSubmit={handleSaveTrip} className="stack-md">
              <div className="form-group">
                <label className="form-label" htmlFor="trip-title">Trip Name</label>
                <input
                  id="trip-title"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Autumn in Kyoto"
                  value={tripForm.title}
                  onChange={(e) => setTripForm((f) => ({ ...f, title: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="trip-dest">Destination</label>
                <select
                  id="trip-dest"
                  className="form-control"
                  value={tripForm.destinationId}
                  onChange={(e) => setTripForm((f) => ({ ...f, destinationId: e.target.value }))}
                  required
                >
                  <option value="">Select destination...</option>
                  {destinations.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name}, {d.country}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="trip-start">Start Date</label>
                  <input
                    id="trip-start"
                    type="date"
                    className="form-control"
                    value={tripForm.startDate}
                    onChange={(e) => setTripForm((f) => ({ ...f, startDate: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="trip-end">End Date</label>
                  <input
                    id="trip-end"
                    type="date"
                    className="form-control"
                    value={tripForm.endDate}
                    min={tripForm.startDate}
                    onChange={(e) => setTripForm((f) => ({ ...f, endDate: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="grid-3">
                <div className="form-group">
                  <label className="form-label" htmlFor="trip-trav">Travellers</label>
                  <input
                    id="trip-trav"
                    type="number"
                    min="1"
                    max="30"
                    className="form-control"
                    value={tripForm.travellers}
                    onChange={(e) => setTripForm((f) => ({ ...f, travellers: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="trip-budget">Budget ($)</label>
                  <input
                    id="trip-budget"
                    type="number"
                    min="0"
                    className="form-control"
                    value={tripForm.budget}
                    onChange={(e) => setTripForm((f) => ({ ...f, budget: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="trip-pace">Pace</label>
                  <select
                    id="trip-pace"
                    className="form-control"
                    value={tripForm.pace}
                    onChange={(e) => setTripForm((f) => ({ ...f, pace: e.target.value }))}
                  >
                    <option value="Relaxed">Relaxed</option>
                    <option value="Balanced">Balanced</option>
                    <option value="Packed">Packed</option>
                  </select>
                </div>
              </div>

              {editingTripId && (
                <div className="form-group">
                  <label className="form-label" htmlFor="trip-status">Trip Status</label>
                  <select
                    id="trip-status"
                    className="form-control"
                    value={tripForm.status}
                    onChange={(e) => setTripForm((f) => ({ ...f, status: e.target.value }))}
                  >
                    <option value="Planning">Planning</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="trip-notes">Trip Preferences & Notes</label>
                <textarea
                  id="trip-notes"
                  rows="2"
                  className="form-control"
                  placeholder="Accommodation preferences, dietary needs, photography goals..."
                  value={tripForm.notes}
                  onChange={(e) => setTripForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowTripModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingTrip}>
                  {savingTrip ? 'Saving...' : editingTripId ? 'Update Trip' : 'Save Trip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Activity Modal */}
      {showActivityModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h2 style={{ fontSize: '1.45rem', marginBottom: 16 }}>
              {editingActivityId ? `Edit Activity (Day ${activeDay})` : `Add Activity to Day ${activeDay}`}
            </h2>
            <form onSubmit={handleSaveActivity} className="stack-md">
              <div className="form-group">
                <label className="form-label" htmlFor="act-title">Activity Title</label>
                <input
                  id="act-title"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Sunset walk along Piazzale"
                  value={activityForm.title}
                  onChange={(e) => setActivityForm((f) => ({ ...f, title: e.target.value }))}
                  required
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="act-time">Time</label>
                  <input
                    id="act-time"
                    type="time"
                    className="form-control"
                    value={activityForm.time}
                    onChange={(e) => setActivityForm((f) => ({ ...f, time: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="act-cat">Category</label>
                  <select
                    id="act-cat"
                    className="form-control"
                    value={activityForm.category}
                    onChange={(e) => setActivityForm((f) => ({ ...f, category: e.target.value }))}
                  >
                    {ACTIVITY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="act-loc">Place / Location</label>
                <input
                  id="act-loc"
                  type="text"
                  className="form-control"
                  placeholder="District, landmark, or address"
                  value={activityForm.location}
                  onChange={(e) => setActivityForm((f) => ({ ...f, location: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="act-desc">Description</label>
                <textarea
                  id="act-desc"
                  rows="2"
                  className="form-control"
                  placeholder="What do you plan to do here?"
                  value={activityForm.description}
                  onChange={(e) => setActivityForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="act-notes">Notes / Reminders</label>
                <input
                  id="act-notes"
                  type="text"
                  className="form-control"
                  placeholder="Tickets, dress code, or transit tips"
                  value={activityForm.notes}
                  onChange={(e) => setActivityForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowActivityModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-teal" disabled={savingActivity}>
                  {savingActivity ? 'Saving...' : editingActivityId ? 'Update Activity' : 'Add to Itinerary'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmDelete.open}
        title={confirmDelete.type === 'trip' ? 'Delete Trip?' : 'Remove Activity?'}
        message={`Are you sure you want to delete "${confirmDelete.label}"? This action cannot be undone.`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete({ open: false, type: null, id: null, label: '' })}
      />
    </div>
  );
}
