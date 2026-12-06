import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../middleware/asyncHandler.js';
import generateToken from '../utils/generateToken.js';

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  profileImage: user.profileImage,
  phone: user.phone,
  bio: user.bio,
  companyName: user.companyName,
  preferences: user.preferences,
  savedDestinations: user.savedDestinations,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

// @desc    Register a new user (traveller or partner)
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, companyName, phone } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required.', 400);
  }

  const allowedSelfRegisterRoles = ['traveller', 'partner'];
  const assignedRole = role && allowedSelfRegisterRoles.includes(role) ? role : 'traveller';

  if (role === 'admin') {
    throw new AppError('Administrator accounts cannot be created via public registration.', 403);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  if (assignedRole === 'partner' && !companyName?.trim()) {
    throw new AppError('Agency or company name is required for Travel Partner accounts.', 400);
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: assignedRole,
    companyName: assignedRole === 'partner' ? companyName.trim() : '',
    phone: phone?.trim() || '',
  });

  const token = generateToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: sanitizeUser(user),
  });
});

// @desc    Authenticate user and issue JWT
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Please enter both email and password.', 400);
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = generateToken(user._id, user.role);

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: sanitizeUser(user),
  });
});

// @desc    Get current authenticated user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('savedDestinations', 'name country category images bestSeason');
  res.status(200).json({
    success: true,
    user: sanitizeUser(user),
  });
});

// @desc    Update authenticated user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, bio, profileImage, companyName, preferences } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (name !== undefined) {
    if (!name.trim() || name.trim().length < 2) {
      throw new AppError('Name must be at least 2 characters.', 400);
    }
    user.name = name.trim();
  }
  if (phone !== undefined) user.phone = phone.trim();
  if (bio !== undefined) user.bio = bio.trim();
  if (profileImage !== undefined) user.profileImage = profileImage.trim();
  if (companyName !== undefined && user.role === 'partner') {
    user.companyName = companyName.trim();
  }
  if (preferences !== undefined) {
    user.preferences = {
      travelStyle: preferences.travelStyle ?? user.preferences?.travelStyle ?? 'Balanced',
      preferredCategories: Array.isArray(preferences.preferredCategories)
        ? preferences.preferredCategories
        : user.preferences?.preferredCategories || [],
      savedTravellers: Array.isArray(preferences.savedTravellers)
        ? preferences.savedTravellers
        : user.preferences?.savedTravellers || [],
    };
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizeUser(user),
  });
});

// @desc    Change authenticated user password
// @route   PUT /api/auth/password
// @access  Private
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required.', 400);
  }

  if (newPassword.length < 6) {
    throw new AppError('New password must be at least 6 characters.', 400);
  }

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 401);
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});

export {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
};
