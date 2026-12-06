import User from '../models/User.js';
import Destination from '../models/Destination.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    Get logged-in user's saved destinations
// @route   GET /api/users/saved-destinations
// @access  Private
const getSavedDestinations = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('savedDestinations');
  res.status(200).json({
    success: true,
    data: user?.savedDestinations || [],
  });
});

// @desc    Save a destination to user profile
// @route   POST /api/users/saved-destinations/:destinationId
// @access  Private
const saveDestination = asyncHandler(async (req, res) => {
  const { destinationId } = req.params;
  const destination = await Destination.findById(destinationId);
  if (!destination) {
    throw new AppError('Destination not found.', 404);
  }

  const user = await User.findById(req.user._id);
  const alreadySaved = user.savedDestinations.some(
    (id) => id.toString() === destinationId
  );

  if (!alreadySaved) {
    user.savedDestinations.push(destinationId);
    await user.save();
  }

  const populated = await User.findById(req.user._id).populate('savedDestinations');
  res.status(200).json({
    success: true,
    message: `${destination.name} saved to your travel wishlist.`,
    data: populated.savedDestinations,
  });
});

// @desc    Remove a saved destination
// @route   DELETE /api/users/saved-destinations/:destinationId
// @access  Private
const removeSavedDestination = asyncHandler(async (req, res) => {
  const { destinationId } = req.params;
  const user = await User.findById(req.user._id);
  user.savedDestinations = user.savedDestinations.filter(
    (id) => id.toString() !== destinationId
  );
  await user.save();

  const populated = await User.findById(req.user._id).populate('savedDestinations');
  res.status(200).json({
    success: true,
    message: 'Destination removed from saved list.',
    data: populated.savedDestinations,
  });
});

export {
  getSavedDestinations,
  saveDestination,
  removeSavedDestination,
};
