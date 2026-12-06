import Booking from '../models/Booking.js';
import Package from '../models/Package.js';
import Review from '../models/Review.js';
import Trip from '../models/Trip.js';
import ItineraryItem from '../models/ItineraryItem.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { generateBookingRef, generateTransactionId } from '../utils/bookingRef.js';

// @desc    Get bookings scoped by user role
// @route   GET /api/bookings
// @access  Private
const getBookings = asyncHandler(async (req, res) => {
  const { status = '' } = req.query;
  const query = {};

  if (req.user.role === 'traveller') {
    query.userId = req.user._id;
  } else if (req.user.role === 'partner') {
    query.providerId = req.user._id;
  }
  // admin sees all bookings

  if (status && status !== 'All') {
    query.status = status;
  }

  const bookings = await Booking.find(query)
    .populate({
      path: 'packageId',
      select: 'title type durationDays price images destinationId',
      populate: { path: 'destinationId', select: 'name country' },
    })
    .populate('userId', 'name email phone')
    .populate('providerId', 'name companyName email')
    .sort({ createdAt: -1 });

  // Indicate which completed bookings already have a review by this traveller
  let reviewedBookingIds = new Set();
  if (req.user.role === 'traveller') {
    const myReviews = await Review.find({ userId: req.user._id }).select('bookingId');
    reviewedBookingIds = new Set(myReviews.map((r) => r.bookingId.toString()));
  }

  // Indicate which bookings already have a linked trip with saved itinerary items
  const bookingIds = bookings.map((b) => b._id);
  const linkedTrips = await Trip.find({ bookingId: { $in: bookingIds } }).select('_id bookingId');
  const tripIds = linkedTrips.map((t) => t._id);
  const itemCounts =
    tripIds.length > 0
      ? await ItineraryItem.aggregate([
          { $match: { tripId: { $in: tripIds } } },
          { $group: { _id: '$tripId', count: { $sum: 1 } } },
        ])
      : [];
  const tripsWithItems = new Set(itemCounts.map((c) => c._id.toString()));
  const itineraryBookingIds = new Set(
    linkedTrips
      .filter((t) => t.bookingId && tripsWithItems.has(t._id.toString()))
      .map((t) => t.bookingId.toString())
  );

  const enriched = bookings.map((b) => ({
    ...b.toObject(),
    hasReview: reviewedBookingIds.has(b._id.toString()),
    hasItinerary: itineraryBookingIds.has(b._id.toString()),
  }));

  res.status(200).json({
    success: true,
    data: enriched,
  });
});

// @desc    Create a booking & run mock payment simulation
// @route   POST /api/bookings
// @access  Private (Traveller or Admin)
const createBooking = asyncHandler(async (req, res) => {
  const {
    packageId,
    startDate,
    endDate,
    travellers,
    travellerDetails,
    specialRequests,
    paymentMethod = 'Mock Card',
    simulateOutcome = 'success',
  } = req.body;

  if (!packageId || !startDate || !travellers) {
    throw new AppError('Package, travel start date, and traveller count are required.', 400);
  }

  const pkg = await Package.findById(packageId).populate('destinationId', 'name country');
  if (!pkg) {
    throw new AppError('Selected package was not found.', 404);
  }

  if (pkg.status === 'Unavailable') {
    throw new AppError('This package is currently unavailable for booking.', 400);
  }

  const travellerCount = Number(travellers);
  if (!Number.isInteger(travellerCount) || travellerCount < 1) {
    throw new AppError('Travellers count must be at least 1.', 400);
  }

  if (travellerCount > pkg.capacity) {
    throw new AppError(
      `Requested ${travellerCount} travellers exceeds package capacity of ${pkg.capacity}.`,
      400
    );
  }

  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) {
    throw new AppError('Invalid start date provided.', 400);
  }

  const computedEnd = endDate
    ? new Date(endDate)
    : new Date(start.getTime() + (pkg.durationDays - 1) * 24 * 60 * 60 * 1000);

  if (computedEnd < start) {
    throw new AppError('End date cannot be earlier than start date.', 400);
  }

  // Prevent duplicate active bookings for the same package & overlapping dates
  const duplicate = await Booking.findOne({
    userId: req.user._id,
    packageId: pkg._id,
    status: { $in: ['Pending', 'Confirmed'] },
    startDate: { $lte: computedEnd },
    endDate: { $gte: start },
  });

  if (duplicate) {
    throw new AppError(
      `You already have an active booking (${duplicate.bookingRef}) for this package on overlapping dates.`,
      409
    );
  }

  // Validate capacity against existing confirmed/pending bookings on overlapping dates
  const overlappingBookings = await Booking.aggregate([
    {
      $match: {
        packageId: pkg._id,
        status: { $in: ['Pending', 'Confirmed'] },
        startDate: { $lte: computedEnd },
        endDate: { $gte: start },
      },
    },
    { $group: { _id: null, bookedSpots: { $sum: '$travellers' } } },
  ]);

  const alreadyBooked = overlappingBookings[0]?.bookedSpots || 0;
  const remainingSpots = pkg.capacity - alreadyBooked;
  if (travellerCount > remainingSpots) {
    throw new AppError(
      `Only ${Math.max(0, remainingSpots)} spot(s) remain for the selected dates.`,
      400
    );
  }

  if (!Array.isArray(travellerDetails) || travellerDetails.length === 0) {
    throw new AppError('Please provide details for at least the lead traveller.', 400);
  }

  // Server-side authoritative total price calculation
  const unitPrice = pkg.price;
  const total = unitPrice * travellerCount;

  // Mock Payment Simulation (no real card info stored)
  const paymentSucceeded = simulateOutcome !== 'failure';
  const paymentStatus = paymentSucceeded ? 'Successful' : 'Failed';
  const transactionId = generateTransactionId(paymentSucceeded ? 'PAY' : 'FAIL');

  // Single-traveller bookings are automatically confirmed after successful payment;
  // multiple-traveller bookings remain Pending for Travel Partner approval.
  const isSingleTraveller = travellerCount === 1;
  const bookingStatus = paymentSucceeded && isSingleTraveller ? 'Confirmed' : 'Pending';

  let statusNote = 'Mock payment failed. Retry payment to complete your booking.';
  if (paymentSucceeded && isSingleTraveller) {
    statusNote = 'Single-traveller booking automatically confirmed after successful mock payment.';
  } else if (paymentSucceeded) {
    statusNote = 'Mock payment successful. Awaiting Travel Partner confirmation.';
  }

  const booking = await Booking.create({
    userId: req.user._id,
    packageId: pkg._id,
    providerId: pkg.providerId,
    startDate: start,
    endDate: computedEnd,
    travellers: travellerCount,
    travellerDetails: travellerDetails.map((t) => ({
      name: t.name?.trim(),
      age: t.age ? Number(t.age) : undefined,
      email: t.email?.trim() || '',
    })),
    specialRequests: specialRequests?.trim() || '',
    unitPrice,
    total,
    status: bookingStatus,
    paymentStatus,
    paymentMethod,
    transactionId,
    bookingRef: generateBookingRef(),
    statusNote,
  });

  const populated = await Booking.findById(booking._id)
    .populate({
      path: 'packageId',
      select: 'title type durationDays price images destinationId',
      populate: { path: 'destinationId', select: 'name country' },
    })
    .populate('providerId', 'name companyName email');

  let responseMessage = `Booking ${booking.bookingRef} created, but mock payment failed. You can retry payment from booking details.`;
  if (paymentSucceeded && isSingleTraveller) {
    responseMessage = `Booking ${booking.bookingRef} confirmed automatically after successful test payment.`;
  } else if (paymentSucceeded) {
    responseMessage = `Booking request ${booking.bookingRef} submitted with successful test payment. Awaiting Travel Partner confirmation.`;
  }

  res.status(201).json({
    success: true,
    message: responseMessage,
    data: populated,
  });
});

// @desc    Get single booking details
// @route   GET /api/bookings/:id
// @access  Private (owner, package provider, or admin)
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate({
      path: 'packageId',
      select: 'title type durationDays price images inclusions destinationId',
      populate: { path: 'destinationId', select: 'name country bestSeason' },
    })
    .populate('userId', 'name email phone')
    .populate('providerId', 'name companyName email phone');

  if (!booking) {
    throw new AppError('Booking not found.', 404);
  }

  const isOwner = booking.userId._id.toString() === req.user._id.toString();
  const isProvider = booking.providerId._id.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isProvider && !isAdmin) {
    throw new AppError('You do not have permission to view this booking.', 403);
  }

  const existingReview = await Review.findOne({
    bookingId: booking._id,
    userId: booking.userId._id,
  });

  const linkedTrip = await Trip.findOne({ bookingId: booking._id }).select('_id');
  const itineraryCount = linkedTrip
    ? await ItineraryItem.countDocuments({ tripId: linkedTrip._id })
    : 0;

  res.status(200).json({
    success: true,
    data: {
      ...booking.toObject(),
      hasReview: Boolean(existingReview),
      review: existingReview,
      hasItinerary: itineraryCount > 0,
    },
  });
});

// @desc    Retry mock payment on a Pending/Failed booking
// @route   POST /api/bookings/:id/pay
// @access  Private (booking owner)
const retryMockPayment = asyncHandler(async (req, res) => {
  const { paymentMethod = 'Mock Card', simulateOutcome = 'success' } = req.body;
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    throw new AppError('Booking not found.', 404);
  }

  if (booking.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('You are not authorized to pay for this booking.', 403);
  }

  if (['Cancelled', 'Rejected'].includes(booking.status)) {
    throw new AppError(`Cannot process payment for a ${booking.status.toLowerCase()} booking.`, 400);
  }

  if (booking.paymentStatus === 'Successful') {
    throw new AppError('Payment has already been completed for this booking.', 400);
  }

  const succeeded = simulateOutcome !== 'failure';
  booking.paymentMethod = paymentMethod;
  booking.paymentStatus = succeeded ? 'Successful' : 'Failed';
  booking.transactionId = generateTransactionId(succeeded ? 'PAY' : 'FAIL');

  if (succeeded && booking.travellers === 1) {
    booking.status = 'Confirmed';
    booking.statusNote = 'Mock payment succeeded. Single-traveller booking automatically confirmed.';
  } else if (succeeded) {
    booking.status = 'Pending';
    booking.statusNote = 'Mock payment successful. Awaiting Travel Partner confirmation.';
  } else {
    booking.status = 'Pending';
    booking.statusNote = 'Mock payment failed again. Please retry.';
  }

  await booking.save();

  res.status(200).json({
    success: true,
    message: succeeded ? 'Mock payment succeeded.' : 'Mock payment simulated failure.',
    data: booking,
  });
});

// @desc    Update booking status (Partner confirms/rejects/completes; Admin manages all)
// @route   PATCH /api/bookings/:id/status
// @access  Private (Partner owner or Admin)
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, statusNote } = req.body;
  const allowedStatuses = ['Confirmed', 'Rejected', 'Completed', 'Pending', 'Cancelled'];

  if (!allowedStatuses.includes(status)) {
    throw new AppError('Invalid booking status.', 400);
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new AppError('Booking not found.', 404);
  }

  const isProvider = booking.providerId.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isProvider && !isAdmin) {
    throw new AppError('You do not have permission to update this booking status.', 403);
  }

  if (status === 'Confirmed' && booking.paymentStatus !== 'Successful') {
    throw new AppError(
      'Cannot confirm booking until mock payment status is Successful.',
      400
    );
  }

  if (status === 'Completed' && booking.status !== 'Confirmed') {
    throw new AppError('Only confirmed bookings can be marked as Completed.', 400);
  }

  booking.status = status;
  if (status === 'Rejected' && booking.paymentStatus === 'Successful') {
    booking.paymentStatus = 'Refunded';
  }
  if (statusNote !== undefined) {
    booking.statusNote = statusNote.trim();
  }

  await booking.save();

  const populated = await Booking.findById(booking._id)
    .populate({
      path: 'packageId',
      select: 'title type durationDays price images destinationId',
      populate: { path: 'destinationId', select: 'name country' },
    })
    .populate('userId', 'name email phone')
    .populate('providerId', 'name companyName email');

  res.status(200).json({
    success: true,
    message: `Booking marked as ${status}.`,
    data: populated,
  });
});

// @desc    Cancel an eligible booking (Traveller owner)
// @route   PATCH /api/bookings/:id/cancel
// @access  Private (Booking owner or Admin)
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new AppError('Booking not found.', 404);
  }

  if (booking.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('You do not have permission to cancel this booking.', 403);
  }

  if (!['Pending', 'Confirmed'].includes(booking.status)) {
    throw new AppError(`Cannot cancel a booking that is already ${booking.status}.`, 400);
  }

  booking.status = 'Cancelled';
  if (booking.paymentStatus === 'Successful') {
    booking.paymentStatus = 'Refunded';
    booking.statusNote = 'Booking cancelled by traveller. Mock refund issued.';
  } else {
    booking.statusNote = 'Booking cancelled by traveller.';
  }

  await booking.save();

  res.status(200).json({
    success: true,
    message: 'Booking cancelled successfully.',
    data: booking,
  });
});

export {
  getBookings,
  createBooking,
  getBookingById,
  retryMockPayment,
  updateBookingStatus,
  cancelBooking,
};
