import Trip from '../models/Trip.js';
import Booking from '../models/Booking.js';
import Package from '../models/Package.js';
import Destination from '../models/Destination.js';
import ItineraryItem from '../models/ItineraryItem.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    Get all trips for logged-in user
// @route   GET /api/trips
// @access  Private
const getTrips = asyncHandler(async (req, res) => {
  const trips = await Trip.find({ userId: req.user._id })
    .populate('destinationId', 'name country category bestSeason images')
    .populate('bookingId', 'bookingRef startDate endDate travellers status paymentStatus total')
    .sort({ startDate: 1 });

  // Attach item counts per trip
  const tripIds = trips.map((t) => t._id);
  const counts = await ItineraryItem.aggregate([
    { $match: { tripId: { $in: tripIds } } },
    { $group: { _id: '$tripId', count: { $sum: 1 } } },
  ]);

  const countMap = {};
  counts.forEach((c) => {
    countMap[c._id.toString()] = c.count;
  });

  const data = trips.map((t) => ({
    ...t.toObject(),
    itineraryCount: countMap[t._id.toString()] || 0,
  }));

  res.status(200).json({
    success: true,
    data,
  });
});

// @desc    Create a new trip
// @route   POST /api/trips
// @access  Private
const createTrip = asyncHandler(async (req, res) => {
  const { title, destinationId, startDate, endDate, travellers, budget, preferences, status } =
    req.body;

  if (!title || !destinationId || !startDate || !endDate) {
    throw new AppError('Trip title, destination, start date, and end date are required.', 400);
  }

  const destination = await Destination.findById(destinationId);
  if (!destination) {
    throw new AppError('Selected destination was not found.', 404);
  }

  const trip = await Trip.create({
    userId: req.user._id,
    title: title.trim(),
    destinationId,
    startDate,
    endDate,
    travellers: Number(travellers) || 1,
    budget: Number(budget) || 0,
    preferences: preferences || {},
    status: status || 'Planning',
  });

  const populated = await Trip.findById(trip._id).populate(
    'destinationId',
    'name country category bestSeason images'
  );

  res.status(201).json({
    success: true,
    message: 'Trip created successfully.',
    data: populated,
  });
});

// @desc    Get single trip with its itinerary items
// @route   GET /api/trips/:id
// @access  Private (owner or admin)
const getTripById = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id)
    .populate(
      'destinationId',
      'name country region category bestSeason bestMonths images attractions'
    )
    .populate({
      path: 'bookingId',
      select: 'bookingRef startDate endDate travellers status paymentStatus total packageId',
      populate: { path: 'packageId', select: 'title type durationDays' },
    });

  if (!trip) {
    throw new AppError('Trip not found.', 404);
  }

  if (trip.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('You are not authorized to view this trip.', 403);
  }

  const itinerary = await ItineraryItem.find({ tripId: trip._id }).sort({
    dayNumber: 1,
    order: 1,
    time: 1,
  });

  res.status(200).json({
    success: true,
    data: {
      trip,
      itinerary,
    },
  });
});

// @desc    Update a trip
// @route   PUT /api/trips/:id
// @access  Private (owner)
const updateTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) {
    throw new AppError('Trip not found.', 404);
  }

  if (trip.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('You are not authorized to edit this trip.', 403);
  }

  const fields = ['title', 'destinationId', 'startDate', 'endDate', 'travellers', 'budget', 'preferences', 'status'];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      trip[field] = req.body[field];
    }
  });

  await trip.save();

  const populated = await Trip.findById(trip._id).populate(
    'destinationId',
    'name country category bestSeason images'
  );

  res.status(200).json({
    success: true,
    message: 'Trip updated successfully.',
    data: populated,
  });
});

// @desc    Delete a trip and its itinerary items
// @route   DELETE /api/trips/:id
// @access  Private (owner)
const deleteTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) {
    throw new AppError('Trip not found.', 404);
  }

  if (trip.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('You are not authorized to delete this trip.', 403);
  }

  await ItineraryItem.deleteMany({ tripId: trip._id });
  await trip.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Trip and itinerary deleted successfully.',
  });
});

// @desc    Get or create a trip & itinerary linked to a successful booking
// @route   POST /api/trips/booking/:bookingId
// @access  Private (Booking owner or Admin)
const getOrCreateTripFromBooking = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;

  const booking = await Booking.findById(bookingId)
    .populate({
      path: 'packageId',
      select: 'title type durationDays price images destinationId',
      populate: {
        path: 'destinationId',
        select: 'name country region category bestSeason bestMonths images attractions',
      },
    })
    .populate('providerId', 'name companyName');

  if (!booking) {
    throw new AppError('Booking not found.', 404);
  }

  const isOwner = booking.userId.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to access or plan this booking itinerary.', 403);
  }

  if (booking.paymentStatus !== 'Successful') {
    throw new AppError(
      'Itinerary planning is only available after successful payment.',
      400
    );
  }

  if (['Cancelled', 'Rejected'].includes(booking.status)) {
    throw new AppError(
      `Cannot plan an itinerary for a ${booking.status.toLowerCase()} booking.`,
      400
    );
  }

  const pkg = booking.packageId;
  const destinationId = pkg?.destinationId?._id || pkg?.destinationId;
  if (!destinationId) {
    throw new AppError('Destination details for this booking could not be found.', 400);
  }

  let trip = await Trip.findOne({ bookingId: booking._id });

  if (!trip) {
    try {
      trip = await Trip.create({
        userId: booking.userId,
        bookingId: booking._id,
        title: pkg.title,
        destinationId,
        startDate: booking.startDate,
        endDate: booking.endDate,
        travellers: booking.travellers,
        budget: booking.total,
        status: booking.status === 'Completed' ? 'Completed' : 'Upcoming',
      });
    } catch (err) {
      if (err.code === 11000) {
        trip = await Trip.findOne({ bookingId: booking._id });
      } else {
        throw err;
      }
    }
  }

  const populatedTrip = await Trip.findById(trip._id)
    .populate('destinationId', 'name country region category bestSeason bestMonths images attractions')
    .populate({
      path: 'bookingId',
      select: 'bookingRef startDate endDate travellers status paymentStatus total packageId',
      populate: { path: 'packageId', select: 'title type durationDays' },
    });

  const itinerary = await ItineraryItem.find({ tripId: trip._id }).sort({
    dayNumber: 1,
    order: 1,
    time: 1,
  });

  res.status(200).json({
    success: true,
    data: {
      trip: populatedTrip,
      booking,
      itinerary,
    },
  });
});

// @desc    Get logged-in traveller's eligible paid bookings for a destination
// @route   GET /api/trips/destination/:destinationId/bookings
// @access  Private
const getEligibleBookingsForDestination = asyncHandler(async (req, res) => {
  const { destinationId } = req.params;

  const destination = await Destination.findById(destinationId).select('_id name country');
  if (!destination) {
    throw new AppError('Destination not found.', 404);
  }

  const packages = await Package.find({ destinationId: destination._id }).select('_id');
  const packageIds = packages.map((p) => p._id);

  if (packageIds.length === 0) {
    return res.status(200).json({
      success: true,
      data: [],
    });
  }

  const bookings = await Booking.find({
    userId: req.user._id,
    packageId: { $in: packageIds },
    paymentStatus: 'Successful',
    status: { $nin: ['Cancelled', 'Rejected'] },
  })
    .populate('packageId', 'title type durationDays')
    .sort({ startDate: 1, createdAt: -1 });

  const bookingIds = bookings.map((b) => b._id);
  const linkedTrips =
    bookingIds.length > 0
      ? await Trip.find({ bookingId: { $in: bookingIds }, userId: req.user._id }).select('_id bookingId')
      : [];

  const tripIds = linkedTrips.map((t) => t._id);
  const itemCounts =
    tripIds.length > 0
      ? await ItineraryItem.aggregate([
          { $match: { tripId: { $in: tripIds } } },
          { $group: { _id: '$tripId', count: { $sum: 1 } } },
        ])
      : [];

  const countByTripId = new Map(itemCounts.map((c) => [c._id.toString(), c.count]));
  const tripByBookingId = new Map(
    linkedTrips.map((t) => [t.bookingId.toString(), t._id.toString()])
  );

  const enriched = bookings.map((b) => {
    const tripId = tripByBookingId.get(b._id.toString()) || null;
    const itineraryCount = tripId ? countByTripId.get(tripId) || 0 : 0;
    return {
      ...b.toObject(),
      tripId,
      itineraryCount,
      hasItinerary: itineraryCount > 0,
    };
  });

  res.status(200).json({
    success: true,
    data: enriched,
  });
});

export {
  getTrips,
  createTrip,
  getTripById,
  updateTrip,
  deleteTrip,
  getOrCreateTripFromBooking,
  getEligibleBookingsForDestination,
};
