import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import Package from '../models/Package.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../middleware/asyncHandler.js';

const recalculatePackageRating = async (packageId) => {
  const stats = await Review.aggregate([
    { $match: { packageId } },
    {
      $group: {
        _id: '$packageId',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const ratingAverage = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const ratingCount = stats[0] ? stats[0].count : 0;

  await Package.findByIdAndUpdate(packageId, { ratingAverage, ratingCount });
};

// @desc    Get reviews (filtered by packageId, destinationId, or mine=true)
// @route   GET /api/reviews
// @access  Public (or Private if mine=true)
const getReviews = asyncHandler(async (req, res) => {
  const { packageId, destinationId, mine, limit = 20 } = req.query;
  const query = {};

  if (packageId) query.packageId = packageId;
  if (destinationId) query.destinationId = destinationId;
  if (mine === 'true') {
    if (!req.user) {
      throw new AppError('Authentication required to view your reviews.', 401);
    }
    query.userId = req.user._id;
  }

  const reviews = await Review.find(query)
    .populate('userId', 'name profileImage')
    .populate({
      path: 'packageId',
      select: 'title destinationId',
      populate: { path: 'destinationId', select: 'name country' },
    })
    .sort({ createdAt: -1 })
    .limit(Math.min(50, Number(limit) || 20));

  res.status(200).json({
    success: true,
    data: reviews,
  });
});

// @desc    Create a review for a completed booking
// @route   POST /api/reviews
// @access  Private (Traveller)
const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, title, comment } = req.body;

  if (!bookingId || !rating || !comment) {
    throw new AppError('Booking ID, rating, and review comment are required.', 400);
  }

  const numericRating = Number(rating);
  if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new AppError('Rating must be a number between 1 and 5.', 400);
  }

  const booking = await Booking.findById(bookingId).populate('packageId');
  if (!booking) {
    throw new AppError('Associated booking not found.', 404);
  }

  if (booking.userId.toString() !== req.user._id.toString()) {
    throw new AppError('You can only review your own completed bookings.', 403);
  }

  if (booking.status !== 'Completed') {
    throw new AppError('Reviews can only be submitted after a trip booking is marked Completed.', 400);
  }

  const existing = await Review.findOne({ userId: req.user._id, bookingId: booking._id });
  if (existing) {
    throw new AppError('You have already submitted a review for this booking.', 409);
  }

  const review = await Review.create({
    userId: req.user._id,
    packageId: booking.packageId._id,
    destinationId: booking.packageId.destinationId,
    bookingId: booking._id,
    rating: numericRating,
    title: title?.trim() || '',
    comment: comment.trim(),
  });

  await recalculatePackageRating(booking.packageId._id);

  const populated = await Review.findById(review._id)
    .populate('userId', 'name profileImage')
    .populate('packageId', 'title');

  res.status(201).json({
    success: true,
    message: 'Thank you! Your review has been published.',
    data: populated,
  });
});

// @desc    Delete a review
// @route   DELETE /api/reviews/:id
// @access  Private (author or admin)
const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new AppError('Review not found.', 404);
  }

  if (review.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('You do not have permission to delete this review.', 403);
  }

  const packageId = review.packageId;
  await review.deleteOne();
  await recalculatePackageRating(packageId);

  res.status(200).json({
    success: true,
    message: 'Review deleted.',
  });
});

export {
  getReviews,
  createReview,
  deleteReview,
};
