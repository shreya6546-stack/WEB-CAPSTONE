import User from '../models/User.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import Trip from '../models/Trip.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    Get real database statistics for Admin dashboard
// @route   GET /api/admin/stats
// @access  Private/Admin
const getAdminStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    travellersCount,
    partnersCount,
    totalDestinations,
    totalPackages,
    totalBookings,
    pendingBookings,
    totalReviews,
    totalTrips,
    statusBreakdownAgg,
    categoryBreakdownAgg,
    revenueAgg,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'traveller' }),
    User.countDocuments({ role: 'partner' }),
    Destination.countDocuments(),
    Package.countDocuments(),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'Pending' }),
    Review.countDocuments(),
    Trip.countDocuments(),
    Booking.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Destination.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { paymentStatus: 'Successful' } },
      { $group: { _id: null, totalRevenue: { $sum: '$total' } } },
    ]),
  ]);

  const statusOrder = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'];
  const statusMap = {};
  statusBreakdownAgg.forEach((s) => {
    statusMap[s._id] = s.count;
  });

  const bookingStatusDistribution = statusOrder.map((status) => ({
    status,
    count: statusMap[status] || 0,
  }));

  const destinationCategories = categoryBreakdownAgg.map((c) => ({
    category: c._id,
    count: c.count,
  }));

  res.status(200).json({
    success: true,
    data: {
      totalUsers,
      travellersCount,
      partnersCount,
      totalDestinations,
      totalPackages,
      totalBookings,
      pendingBookings,
      totalReviews,
      totalTrips,
      totalSimulatedRevenue: revenueAgg[0]?.totalRevenue || 0,
      bookingStatusDistribution,
      destinationCategories,
    },
  });
});

// @desc    Get real database statistics for Travel Partner dashboard
// @route   GET /api/partner/stats
// @access  Private/Partner/Admin
const getPartnerStats = asyncHandler(async (req, res) => {
  const providerFilter = req.user.role === 'admin' ? {} : { providerId: req.user._id };

  const [
    totalPackages,
    availablePackages,
    totalBookings,
    pendingBookings,
    confirmedBookings,
    completedBookings,
    revenueAgg,
  ] = await Promise.all([
    Package.countDocuments(providerFilter),
    Package.countDocuments({ ...providerFilter, status: 'Available' }),
    Booking.countDocuments(providerFilter),
    Booking.countDocuments({ ...providerFilter, status: 'Pending', travellers: { $gt: 1 } }),
    Booking.countDocuments({ ...providerFilter, status: 'Confirmed' }),
    Booking.countDocuments({ ...providerFilter, status: 'Completed' }),
    Booking.aggregate([
      {
        $match: {
          ...providerFilter,
          paymentStatus: 'Successful',
          status: { $in: ['Confirmed', 'Completed'] },
        },
      },
      { $group: { _id: null, totalRevenue: { $sum: '$total' } } },
    ]),
  ]);

  res.status(200).json({
    success: true,
    data: {
      totalPackages,
      availablePackages,
      totalBookings,
      pendingBookings,
      confirmedBookings,
      completedBookings,
      totalSimulatedRevenue: revenueAgg[0]?.totalRevenue || 0,
    },
  });
});

// @desc    List all registered users (with optional role filter)
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsers = asyncHandler(async (req, res) => {
  const { role = '', search = '' } = req.query;
  const query = {};
  if (role && role !== 'All') query.role = role;
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { email: regex }, { companyName: regex }];
  }

  const users = await User.find(query).select('-password').sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    data: users,
  });
});

// @desc    Update user active status or role
// @route   PATCH /api/admin/users/:id
// @access  Private/Admin
const updateUserByAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (user._id.toString() === req.user._id.toString() && req.body.isActive === false) {
    throw new AppError('You cannot deactivate your own administrator account.', 400);
  }

  if (req.body.isActive !== undefined) {
    user.isActive = Boolean(req.body.isActive);
  }
  if (req.body.role && ['traveller', 'partner', 'admin'].includes(req.body.role)) {
    user.role = req.body.role;
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'User account updated.',
    data: user,
  });
});

export {
  getAdminStats,
  getPartnerStats,
  getAllUsers,
  updateUserByAdmin,
};
