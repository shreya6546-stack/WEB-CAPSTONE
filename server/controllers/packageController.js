import Package from '../models/Package.js';
import Destination from '../models/Destination.js';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    List packages with filters, search, sort & pagination
// @route   GET /api/packages
// @access  Public
const getPackages = asyncHandler(async (req, res) => {
  const {
    search = '',
    destinationId = '',
    type = '',
    minPrice = '',
    maxPrice = '',
    status = '',
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const query = {};

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { description: regex }];
  }

  if (destinationId) {
    query.destinationId = destinationId;
  }

  if (type && type !== 'All') {
    query.type = type;
  }

  if (status && status !== 'All') {
    query.status = status;
  } else {
    query.status = { $ne: 'Unavailable' };
  }

  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'price-asc') sortOption = { price: 1 };
  if (sort === 'price-desc') sortOption = { price: -1 };
  if (sort === 'rating') sortOption = { ratingAverage: -1, ratingCount: -1 };
  if (sort === 'duration') sortOption = { durationDays: 1 };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [packages, total] = await Promise.all([
    Package.find(query)
      .populate('destinationId', 'name country category bestSeason images')
      .populate('providerId', 'name companyName')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum),
    Package.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: packages,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

// @desc    Get packages owned by logged-in Travel Partner
// @route   GET /api/packages/my
// @access  Private/Partner/Admin
const getMyPackages = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { providerId: req.user._id };
  const packages = await Package.find(filter)
    .populate('destinationId', 'name country category')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: packages,
  });
});

// @desc    Get single package with reviews
// @route   GET /api/packages/:id
// @access  Public
const getPackageById = asyncHandler(async (req, res) => {
  const pkg = await Package.findById(req.params.id)
    .populate('destinationId', 'name country region category bestSeason bestMonths images')
    .populate('providerId', 'name companyName email bio');

  if (!pkg) {
    throw new AppError('Package not found.', 404);
  }

  const reviews = await Review.find({ packageId: pkg._id })
    .populate('userId', 'name profileImage')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: {
      package: pkg,
      reviews,
    },
  });
});

// @desc    Create a new package
// @route   POST /api/packages
// @access  Private/Partner/Admin
const createPackage = asyncHandler(async (req, res) => {
  const {
    destinationId,
    title,
    type,
    description,
    durationDays,
    inclusions,
    exclusions,
    price,
    capacity,
    availableDates,
    images,
    status,
  } = req.body;

  const destination = await Destination.findById(destinationId);
  if (!destination) {
    throw new AppError('Selected destination does not exist.', 404);
  }

  const pkg = await Package.create({
    providerId: req.user._id,
    destinationId,
    title,
    type: type || 'Tour Package',
    description,
    durationDays: Number(durationDays) || 3,
    inclusions: Array.isArray(inclusions) ? inclusions : [],
    exclusions: Array.isArray(exclusions) ? exclusions : [],
    price: Number(price),
    capacity: Number(capacity) || 12,
    availableDates: Array.isArray(availableDates) ? availableDates : [],
    images:
      Array.isArray(images) && images.length > 0
        ? images
        : destination.images.slice(0, 2),
    status: status || 'Available',
  });

  const populated = await Package.findById(pkg._id)
    .populate('destinationId', 'name country category')
    .populate('providerId', 'name companyName');

  res.status(201).json({
    success: true,
    message: 'Package published successfully.',
    data: populated,
  });
});

// @desc    Update a package
// @route   PUT /api/packages/:id
// @access  Private/Partner(owner)/Admin
const updatePackage = asyncHandler(async (req, res) => {
  const pkg = await Package.findById(req.params.id);
  if (!pkg) {
    throw new AppError('Package not found.', 404);
  }

  if (req.user.role !== 'admin' && pkg.providerId.toString() !== req.user._id.toString()) {
    throw new AppError('You do not have permission to edit this package.', 403);
  }

  if (req.body.destinationId) {
    const dest = await Destination.findById(req.body.destinationId);
    if (!dest) {
      throw new AppError('Selected destination not found.', 404);
    }
  }

  const fields = [
    'destinationId',
    'title',
    'type',
    'description',
    'durationDays',
    'inclusions',
    'exclusions',
    'price',
    'capacity',
    'availableDates',
    'images',
    'status',
  ];

  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      pkg[field] = req.body[field];
    }
  });

  await pkg.save();

  const populated = await Package.findById(pkg._id)
    .populate('destinationId', 'name country category')
    .populate('providerId', 'name companyName');

  res.status(200).json({
    success: true,
    message: 'Package updated successfully.',
    data: populated,
  });
});

// @desc    Update package availability status / capacity
// @route   PATCH /api/packages/:id/availability
// @access  Private/Partner(owner)/Admin
const updatePackageAvailability = asyncHandler(async (req, res) => {
  const pkg = await Package.findById(req.params.id);
  if (!pkg) {
    throw new AppError('Package not found.', 404);
  }

  if (req.user.role !== 'admin' && pkg.providerId.toString() !== req.user._id.toString()) {
    throw new AppError('You do not have permission to update availability for this package.', 403);
  }

  if (req.body.status !== undefined) pkg.status = req.body.status;
  if (req.body.capacity !== undefined) pkg.capacity = Number(req.body.capacity);
  if (req.body.availableDates !== undefined) pkg.availableDates = req.body.availableDates;

  await pkg.save();

  res.status(200).json({
    success: true,
    message: 'Package availability updated.',
    data: pkg,
  });
});

// @desc    Delete package
// @route   DELETE /api/packages/:id
// @access  Private/Partner(owner)/Admin
const deletePackage = asyncHandler(async (req, res) => {
  const pkg = await Package.findById(req.params.id);
  if (!pkg) {
    throw new AppError('Package not found.', 404);
  }

  if (req.user.role !== 'admin' && pkg.providerId.toString() !== req.user._id.toString()) {
    throw new AppError('You do not have permission to delete this package.', 403);
  }

  const activeBookings = await Booking.countDocuments({
    packageId: pkg._id,
    status: { $in: ['Pending', 'Confirmed'] },
  });

  if (activeBookings > 0) {
    throw new AppError(
      `Cannot delete package with ${activeBookings} active booking(s). Mark it Unavailable instead.`,
      400
    );
  }

  await pkg.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Package deleted successfully.',
  });
});

export {
  getPackages,
  getMyPackages,
  getPackageById,
  createPackage,
  updatePackage,
  updatePackageAvailability,
  deletePackage,
};
