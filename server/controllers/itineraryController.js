import Trip from '../models/Trip.js';
import ItineraryItem from '../models/ItineraryItem.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../middleware/asyncHandler.js';

const verifyTripOwnership = async (tripId, user) => {
  const trip = await Trip.findById(tripId);
  if (!trip) {
    throw new AppError('Trip not found.', 404);
  }
  if (trip.userId.toString() !== user._id.toString() && user.role !== 'admin') {
    throw new AppError('You do not have permission to access this trip itinerary.', 403);
  }
  return trip;
};

// @desc    Get day-wise itinerary items for a trip
// @route   GET /api/trips/:tripId/itinerary
// @access  Private (trip owner)
const getTripItinerary = asyncHandler(async (req, res) => {
  await verifyTripOwnership(req.params.tripId, req.user);
  const items = await ItineraryItem.find({ tripId: req.params.tripId }).sort({
    dayNumber: 1,
    order: 1,
    time: 1,
  });

  res.status(200).json({
    success: true,
    data: items,
  });
});

// @desc    Add an activity to a trip itinerary
// @route   POST /api/trips/:tripId/itinerary
// @access  Private (trip owner)
const addItineraryItem = asyncHandler(async (req, res) => {
  await verifyTripOwnership(req.params.tripId, req.user);

  const { dayNumber, title, location, category, description, notes, time } = req.body;
  if (!title || !dayNumber) {
    throw new AppError('Activity title and day number are required.', 400);
  }

  const dayCount = await ItineraryItem.countDocuments({
    tripId: req.params.tripId,
    dayNumber: Number(dayNumber),
  });

  const item = await ItineraryItem.create({
    tripId: req.params.tripId,
    dayNumber: Number(dayNumber),
    title: title.trim(),
    location: location?.trim() || '',
    category: category || 'Sightseeing',
    description: description?.trim() || '',
    notes: notes?.trim() || '',
    time: time || '09:00',
    order: dayCount,
  });

  res.status(201).json({
    success: true,
    message: 'Activity added to itinerary.',
    data: item,
  });
});

// @desc    Update an itinerary activity
// @route   PUT /api/itinerary/:id
// @access  Private (trip owner)
const updateItineraryItem = asyncHandler(async (req, res) => {
  const item = await ItineraryItem.findById(req.params.id);
  if (!item) {
    throw new AppError('Itinerary activity not found.', 404);
  }

  await verifyTripOwnership(item.tripId, req.user);

  const fields = ['dayNumber', 'title', 'location', 'category', 'description', 'notes', 'time', 'order'];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      item[field] = req.body[field];
    }
  });

  await item.save();

  res.status(200).json({
    success: true,
    message: 'Activity updated.',
    data: item,
  });
});

// @desc    Reorder activities within a trip day
// @route   PUT /api/trips/:tripId/itinerary/reorder
// @access  Private (trip owner)
const reorderItineraryItems = asyncHandler(async (req, res) => {
  await verifyTripOwnership(req.params.tripId, req.user);
  const { items } = req.body; // [{ id, dayNumber, order }]

  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('Items array is required for reordering.', 400);
  }

  const bulkOps = items.map((entry, idx) => ({
    updateOne: {
      filter: { _id: entry.id, tripId: req.params.tripId },
      update: {
        $set: {
          order: entry.order !== undefined ? Number(entry.order) : idx,
          ...(entry.dayNumber !== undefined ? { dayNumber: Number(entry.dayNumber) } : {}),
        },
      },
    },
  }));

  await ItineraryItem.bulkWrite(bulkOps);

  const updated = await ItineraryItem.find({ tripId: req.params.tripId }).sort({
    dayNumber: 1,
    order: 1,
    time: 1,
  });

  res.status(200).json({
    success: true,
    message: 'Itinerary order updated.',
    data: updated,
  });
});

// @desc    Delete an itinerary activity
// @route   DELETE /api/itinerary/:id
// @access  Private (trip owner)
const deleteItineraryItem = asyncHandler(async (req, res) => {
  const item = await ItineraryItem.findById(req.params.id);
  if (!item) {
    throw new AppError('Itinerary activity not found.', 404);
  }

  await verifyTripOwnership(item.tripId, req.user);
  await item.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Activity removed from itinerary.',
  });
});

export {
  getTripItinerary,
  addItineraryItem,
  updateItineraryItem,
  reorderItineraryItems,
  deleteItineraryItem,
};
