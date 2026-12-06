import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Review from '../models/Review.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    List destinations with search, category, season, sort & pagination
// @route   GET /api/destinations
// @access  Public
const getDestinations = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    season = '',
    featured = '',
    sort = 'featured',
    page = 1,
    limit = 12,
  } = req.query;

  const query = {};

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { country: regex }, { region: regex }, { description: regex }];
  }

  if (category && category !== 'All') {
    query.category = category;
  }

  if (season && season !== 'All') {
    query.bestSeason = season;
  }

  if (featured === 'true') {
    query.featured = true;
  }

  let sortOption = { featured: -1, createdAt: -1 };
  if (sort === 'name-asc') sortOption = { name: 1 };
  if (sort === 'name-desc') sortOption = { name: -1 };
  if (sort === 'budget-asc') sortOption = { averageBudget: 1 };
  if (sort === 'budget-desc') sortOption = { averageBudget: -1 };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [destinations, total] = await Promise.all([
    Destination.find(query).sort(sortOption).skip(skip).limit(limitNum),
    Destination.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: destinations,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

// @desc    Get single destination with packages and reviews
// @route   GET /api/destinations/:id
// @access  Public
const getDestinationById = asyncHandler(async (req, res) => {
  const destination = await Destination.findById(req.params.id);
  if (!destination) {
    throw new AppError('Destination not found.', 404);
  }

  const [packages, reviews] = await Promise.all([
    Package.find({ destinationId: destination._id, status: { $ne: 'Unavailable' } })
      .populate('providerId', 'name companyName')
      .sort({ price: 1 }),
    Review.find({ destinationId: destination._id })
      .populate('userId', 'name profileImage')
      .populate('packageId', 'title')
      .sort({ createdAt: -1 })
      .limit(10),
  ]);

  res.status(200).json({
    success: true,
    data: {
      destination,
      packages,
      reviews,
    },
  });
});

// @desc    Create destination
// @route   POST /api/destinations
// @access  Private/Admin
const createDestination = asyncHandler(async (req, res) => {
  const {
    name,
    country,
    region,
    description,
    images,
    category,
    bestSeason,
    bestMonths,
    attractions,
    averageBudget,
    featured,
  } = req.body;

  const destination = await Destination.create({
    name,
    country,
    region,
    description,
    images: Array.isArray(images) && images.length > 0 ? images : [],
    category,
    bestSeason,
    bestMonths,
    attractions: Array.isArray(attractions) ? attractions : [],
    averageBudget: Number(averageBudget) || 1200,
    featured: Boolean(featured),
  });

  res.status(201).json({
    success: true,
    message: 'Destination created successfully.',
    data: destination,
  });
});

// @desc    Update destination
// @route   PUT /api/destinations/:id
// @access  Private/Admin
const updateDestination = asyncHandler(async (req, res) => {
  const destination = await Destination.findById(req.params.id);
  if (!destination) {
    throw new AppError('Destination not found.', 404);
  }

  const fields = [
    'name',
    'country',
    'region',
    'description',
    'images',
    'category',
    'bestSeason',
    'bestMonths',
    'attractions',
    'averageBudget',
    'featured',
  ];

  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      destination[field] = req.body[field];
    }
  });

  await destination.save();

  res.status(200).json({
    success: true,
    message: 'Destination updated successfully.',
    data: destination,
  });
});

// @desc    Delete destination
// @route   DELETE /api/destinations/:id
// @access  Private/Admin
const deleteDestination = asyncHandler(async (req, res) => {
  const destination = await Destination.findById(req.params.id);
  if (!destination) {
    throw new AppError('Destination not found.', 404);
  }

  const linkedPackages = await Package.countDocuments({ destinationId: destination._id });
  if (linkedPackages > 0) {
    throw new AppError(
      `Cannot delete destination while ${linkedPackages} active package(s) reference it.`,
      400
    );
  }

  await destination.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Destination deleted successfully.',
  });
});

export {
  getDestinations,
  getDestinationById,
  createDestination,
  updateDestination,
  deleteDestination,
};
