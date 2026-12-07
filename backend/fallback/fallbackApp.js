import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getFallbackStore, nextId } from './fallbackStore.js';
import generateToken, { getJwtSecret } from '../utils/generateToken.js';
import { generateBookingRef, generateTransactionId } from '../utils/bookingRef.js';

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

const sanitizeUser = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  profileImage: u.profileImage || '',
  phone: u.phone || '',
  bio: u.bio || '',
  companyName: u.companyName || '',
  preferences: u.preferences || { travelStyle: 'Balanced', preferredCategories: [], savedTravellers: [] },
  savedDestinations: u.savedDestinations || [],
  isActive: u.isActive !== false,
  createdAt: u.createdAt,
});

const resolveUserFromToken = (req) => {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.split(' ')[1];
  const decoded = jwt.verify(token, getJwtSecret());
  const store = getFallbackStore();
  let user = store.users.find((u) => u._id === decoded.id);
  if (!user) {
    user = {
      _id: decoded.id,
      name: decoded.name || 'Tripora User',
      email: decoded.email || '',
      passwordHash: '',
      role: decoded.role || 'traveller',
      companyName: '',
      phone: '',
      bio: '',
      profileImage: '',
      preferences: { travelStyle: 'Balanced', preferredCategories: [], savedTravellers: [] },
      savedDestinations: [],
      isActive: true,
      createdAt: new Date().toISOString(),
    };
  }
  return user;
};

const protect = (req, res, next) => {
  try {
    const user = resolveUserFromToken(req);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Authentication required. Please sign in to continue.' });
    }
    if (user.isActive === false) {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
  }
};

const optionalAuth = (req, res, next) => {
  try {
    req.user = resolveUserFromToken(req);
  } catch {
    req.user = null;
  }
  next();
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: `Access denied. Requires role: ${roles.join(', ')}.` });
  }
  next();
};

const populatePackage = (pkg, store) => {
  if (!pkg) return null;
  const dest = store.destinations.find((d) => d._id === pkg.destinationId);
  const prov = store.users.find((u) => u._id === pkg.providerId);
  return {
    ...pkg,
    destinationId: dest
      ? { _id: dest._id, name: dest.name, country: dest.country, region: dest.region, category: dest.category, bestSeason: dest.bestSeason, bestMonths: dest.bestMonths, images: dest.images }
      : pkg.destinationId,
    providerId: prov
      ? { _id: prov._id, name: prov.name, companyName: prov.companyName, email: prov.email, bio: prov.bio }
      : pkg.providerId,
  };
};

const populateBooking = (b, store, currentUserId = null) => {
  const pkg = store.packages.find((p) => p._id === b.packageId);
  const dest = pkg ? store.destinations.find((d) => d._id === pkg.destinationId) : null;
  const user = store.users.find((u) => u._id === b.userId);
  const provider = store.users.find((u) => u._id === b.providerId);
  const linkedTrip = store.trips.find((t) => t.bookingId === b._id);
  const itineraryCount = linkedTrip ? store.itineraryItems.filter((i) => i.tripId === linkedTrip._id).length : 0;
  const hasReview = currentUserId
    ? store.reviews.some((r) => r.bookingId === b._id && r.userId === currentUserId)
    : false;
  return {
    ...b,
    packageId: pkg
      ? {
          _id: pkg._id,
          title: pkg.title,
          type: pkg.type,
          durationDays: pkg.durationDays,
          price: pkg.price,
          images: pkg.images,
          inclusions: pkg.inclusions,
          destinationId: dest
            ? { _id: dest._id, name: dest.name, country: dest.country, bestSeason: dest.bestSeason }
            : null,
        }
      : null,
    userId: user ? { _id: user._id, name: user.name, email: user.email, phone: user.phone } : null,
    providerId: provider
      ? { _id: provider._id, name: provider.name, companyName: provider.companyName, email: provider.email, phone: provider.phone }
      : null,
    hasReview,
    hasItinerary: itineraryCount > 0,
  };
};

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'Tripora Travel Planning & Booking API',
    database: 'fallback-memory',
    timestamp: new Date().toISOString(),
  });
});

// AUTH
app.post('/api/auth/register', (req, res) => {
  const store = getFallbackStore();
  const { name, email, password, role, companyName, phone } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
  }
  const assignedRole = role === 'partner' ? 'partner' : 'traveller';
  if (role === 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator accounts cannot be created via public registration.' });
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (store.users.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ success: false, message: 'An account with this email address already exists.' });
  }
  if (assignedRole === 'partner' && !companyName?.trim()) {
    return res.status(400).json({ success: false, message: 'Agency or company name is required for Travel Partner accounts.' });
  }
  const user = {
    _id: nextId('65f0'),
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: bcrypt.hashSync(password, 8),
    role: assignedRole,
    companyName: assignedRole === 'partner' ? companyName.trim() : '',
    phone: phone?.trim() || '',
    bio: '',
    profileImage: '',
    preferences: { travelStyle: 'Balanced', preferredCategories: [], savedTravellers: [] },
    savedDestinations: [],
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  store.users.push(user);
  const token = generateToken(user._id, user.role, { name: user.name, email: user.email });
  return res.status(201).json({ success: true, message: 'Account created successfully.', token, user: sanitizeUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const store = getFallbackStore();
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please enter both email and password.' });
  }
  const user = store.users.find((u) => u.email === email.trim().toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }
  if (user.isActive === false) {
    return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact an administrator.' });
  }
  const token = generateToken(user._id, user.role, { name: user.name, email: user.email });
  return res.status(200).json({ success: true, message: 'Signed in successfully.', token, user: sanitizeUser(user) });
});

app.get('/api/auth/me', protect, (req, res) => {
  const store = getFallbackStore();
  const saved = (req.user.savedDestinations || [])
    .map((id) => store.destinations.find((d) => d._id === (typeof id === 'string' ? id : id._id)))
    .filter(Boolean)
    .map((d) => ({ _id: d._id, name: d.name, country: d.country, category: d.category, images: d.images, bestSeason: d.bestSeason }));
  res.status(200).json({ success: true, user: { ...sanitizeUser(req.user), savedDestinations: saved } });
});

app.put('/api/auth/profile', protect, (req, res) => {
  const { name, phone, bio, profileImage, companyName, preferences } = req.body;
  if (name !== undefined) req.user.name = name.trim();
  if (phone !== undefined) req.user.phone = phone.trim();
  if (bio !== undefined) req.user.bio = bio.trim();
  if (profileImage !== undefined) req.user.profileImage = profileImage.trim();
  if (companyName !== undefined && req.user.role === 'partner') req.user.companyName = companyName.trim();
  if (preferences !== undefined) req.user.preferences = { ...req.user.preferences, ...preferences };
  res.status(200).json({ success: true, message: 'Profile updated successfully.', user: sanitizeUser(req.user) });
});

app.put('/api/auth/password', protect, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'Valid current and new password (6+ chars) required.' });
  }
  if (req.user.passwordHash && !bcrypt.compareSync(currentPassword, req.user.passwordHash)) {
    return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
  }
  req.user.passwordHash = bcrypt.hashSync(newPassword, 8);
  res.status(200).json({ success: true, message: 'Password updated successfully.' });
});

// DESTINATIONS
app.get('/api/destinations', (req, res) => {
  const store = getFallbackStore();
  const { search = '', category = '', season = '', featured = '', sort = 'featured', page = 1, limit = 12 } = req.query;
  let items = [...store.destinations];
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter((d) => [d.name, d.country, d.region, d.description].some((f) => f?.toLowerCase().includes(q)));
  }
  if (category && category !== 'All') items = items.filter((d) => d.category === category);
  if (season && season !== 'All') items = items.filter((d) => d.bestSeason === season);
  if (featured === 'true') items = items.filter((d) => d.featured);

  if (sort === 'name-asc') items.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === 'name-desc') items.sort((a, b) => b.name.localeCompare(a.name));
  else if (sort === 'budget-asc') items.sort((a, b) => a.averageBudget - b.averageBudget);
  else if (sort === 'budget-desc') items.sort((a, b) => b.averageBudget - a.averageBudget);
  else items.sort((a, b) => Number(b.featured) - Number(a.featured));

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const total = items.length;
  const paged = items.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  res.status(200).json({
    success: true,
    data: paged,
    pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
  });
});

app.get('/api/destinations/:id', (req, res) => {
  const store = getFallbackStore();
  const destination = store.destinations.find((d) => d._id === req.params.id);
  if (!destination) return res.status(404).json({ success: false, message: 'Destination not found.' });
  const packages = store.packages
    .filter((p) => p.destinationId === destination._id && p.status !== 'Unavailable')
    .map((p) => populatePackage(p, store))
    .sort((a, b) => a.price - b.price);
  const reviews = store.reviews
    .filter((r) => r.destinationId === destination._id)
    .map((r) => {
      const u = store.users.find((usr) => usr._id === r.userId);
      const p = store.packages.find((pkg) => pkg._id === r.packageId);
      return { ...r, userId: u ? { _id: u._id, name: u.name, profileImage: u.profileImage } : null, packageId: p ? { _id: p._id, title: p.title } : null };
    });
  res.status(200).json({ success: true, data: { destination, packages, reviews } });
});

app.post('/api/destinations', protect, authorize('admin'), (req, res) => {
  const store = getFallbackStore();
  const d = {
    _id: nextId('65f1'),
    name: req.body.name,
    slug: `${req.body.name}-${req.body.country || ''}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    country: req.body.country,
    region: req.body.region || '',
    description: req.body.description,
    images: Array.isArray(req.body.images) && req.body.images.length ? req.body.images : [],
    category: req.body.category,
    bestSeason: req.body.bestSeason,
    bestMonths: req.body.bestMonths || 'April – October',
    attractions: Array.isArray(req.body.attractions) ? req.body.attractions : [],
    averageBudget: Number(req.body.averageBudget) || 1200,
    featured: Boolean(req.body.featured),
    createdAt: new Date().toISOString(),
  };
  store.destinations.push(d);
  res.status(201).json({ success: true, message: 'Destination created successfully.', data: d });
});

app.put('/api/destinations/:id', protect, authorize('admin'), (req, res) => {
  const store = getFallbackStore();
  const d = store.destinations.find((item) => item._id === req.params.id);
  if (!d) return res.status(404).json({ success: false, message: 'Destination not found.' });
  Object.assign(d, req.body);
  res.status(200).json({ success: true, message: 'Destination updated successfully.', data: d });
});

app.delete('/api/destinations/:id', protect, authorize('admin'), (req, res) => {
  const store = getFallbackStore();
  const idx = store.destinations.findIndex((d) => d._id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Destination not found.' });
  const linked = store.packages.filter((p) => p.destinationId === req.params.id).length;
  if (linked > 0) return res.status(400).json({ success: false, message: `Cannot delete destination while ${linked} active package(s) reference it.` });
  store.destinations.splice(idx, 1);
  res.status(200).json({ success: true, message: 'Destination deleted successfully.' });
});

// SAVED DESTINATIONS
app.get('/api/users/saved-destinations', protect, (req, res) => {
  const store = getFallbackStore();
  const list = (req.user.savedDestinations || []).map((id) => store.destinations.find((d) => d._id === id)).filter(Boolean);
  res.status(200).json({ success: true, data: list });
});

app.post('/api/users/saved-destinations/:destinationId', protect, (req, res) => {
  const store = getFallbackStore();
  const dest = store.destinations.find((d) => d._id === req.params.destinationId);
  if (!dest) return res.status(404).json({ success: false, message: 'Destination not found.' });
  req.user.savedDestinations = req.user.savedDestinations || [];
  if (!req.user.savedDestinations.includes(dest._id)) req.user.savedDestinations.push(dest._id);
  const list = req.user.savedDestinations.map((id) => store.destinations.find((d) => d._id === id)).filter(Boolean);
  res.status(200).json({ success: true, message: `${dest.name} saved to your travel wishlist.`, data: list });
});

app.delete('/api/users/saved-destinations/:destinationId', protect, (req, res) => {
  const store = getFallbackStore();
  req.user.savedDestinations = (req.user.savedDestinations || []).filter((id) => id !== req.params.destinationId);
  const list = req.user.savedDestinations.map((id) => store.destinations.find((d) => d._id === id)).filter(Boolean);
  res.status(200).json({ success: true, message: 'Destination removed from saved list.', data: list });
});

// PACKAGES
app.get('/api/packages', (req, res) => {
  const store = getFallbackStore();
  const { search = '', destinationId = '', type = '', minPrice = '', maxPrice = '', status = '', sort = 'newest', page = 1, limit = 12 } = req.query;
  let items = [...store.packages];
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter((p) => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }
  if (destinationId) items = items.filter((p) => p.destinationId === destinationId);
  if (type && type !== 'All') items = items.filter((p) => p.type === type);
  if (status && status !== 'All') items = items.filter((p) => p.status === status);
  else items = items.filter((p) => p.status !== 'Unavailable');
  if (minPrice) items = items.filter((p) => p.price >= Number(minPrice));
  if (maxPrice) items = items.filter((p) => p.price <= Number(maxPrice));

  if (sort === 'price-asc') items.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') items.sort((a, b) => b.price - a.price);
  else if (sort === 'rating') items.sort((a, b) => b.ratingAverage - a.ratingAverage || b.ratingCount - a.ratingCount);
  else if (sort === 'duration') items.sort((a, b) => a.durationDays - b.durationDays);

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const total = items.length;
  const paged = items.slice((pageNum - 1) * limitNum, pageNum * limitNum).map((p) => populatePackage(p, store));
  res.status(200).json({
    success: true,
    data: paged,
    pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
  });
});

app.get('/api/packages/my', protect, authorize('partner', 'admin'), (req, res) => {
  const store = getFallbackStore();
  const items = store.packages
    .filter((p) => req.user.role === 'admin' || p.providerId === req.user._id)
    .map((p) => populatePackage(p, store));
  res.status(200).json({ success: true, data: items });
});

app.get('/api/packages/:id', (req, res) => {
  const store = getFallbackStore();
  const pkg = store.packages.find((p) => p._id === req.params.id);
  if (!pkg) return res.status(404).json({ success: false, message: 'Package not found.' });
  const reviews = store.reviews
    .filter((r) => r.packageId === pkg._id)
    .map((r) => {
      const u = store.users.find((usr) => usr._id === r.userId);
      return { ...r, userId: u ? { _id: u._id, name: u.name, profileImage: u.profileImage } : null };
    });
  res.status(200).json({ success: true, data: { package: populatePackage(pkg, store), reviews } });
});

app.post('/api/packages', protect, authorize('partner', 'admin'), (req, res) => {
  const store = getFallbackStore();
  const dest = store.destinations.find((d) => d._id === req.body.destinationId);
  if (!dest) return res.status(404).json({ success: false, message: 'Selected destination does not exist.' });
  const pkg = {
    _id: nextId('65f2'),
    providerId: req.user._id,
    destinationId: req.body.destinationId,
    title: req.body.title,
    type: req.body.type || 'Tour Package',
    description: req.body.description,
    durationDays: Number(req.body.durationDays) || 3,
    inclusions: Array.isArray(req.body.inclusions) ? req.body.inclusions : [],
    exclusions: Array.isArray(req.body.exclusions) ? req.body.exclusions : [],
    price: Number(req.body.price),
    capacity: Number(req.body.capacity) || 12,
    availableDates: Array.isArray(req.body.availableDates) ? req.body.availableDates : [],
    images: Array.isArray(req.body.images) && req.body.images.length ? req.body.images : dest.images.slice(0, 2),
    status: req.body.status || 'Available',
    ratingAverage: 0,
    ratingCount: 0,
    createdAt: new Date().toISOString(),
  };
  store.packages.push(pkg);
  res.status(201).json({ success: true, message: 'Package published successfully.', data: populatePackage(pkg, store) });
});

app.put('/api/packages/:id', protect, authorize('partner', 'admin'), (req, res) => {
  const store = getFallbackStore();
  const pkg = store.packages.find((p) => p._id === req.params.id);
  if (!pkg) return res.status(404).json({ success: false, message: 'Package not found.' });
  if (req.user.role !== 'admin' && pkg.providerId !== req.user._id) {
    return res.status(403).json({ success: false, message: 'You do not have permission to edit this package.' });
  }
  Object.assign(pkg, req.body);
  res.status(200).json({ success: true, message: 'Package updated successfully.', data: populatePackage(pkg, store) });
});

app.patch('/api/packages/:id/availability', protect, authorize('partner', 'admin'), (req, res) => {
  const store = getFallbackStore();
  const pkg = store.packages.find((p) => p._id === req.params.id);
  if (!pkg) return res.status(404).json({ success: false, message: 'Package not found.' });
  if (req.user.role !== 'admin' && pkg.providerId !== req.user._id) {
    return res.status(403).json({ success: false, message: 'You do not have permission to update availability.' });
  }
  if (req.body.status !== undefined) pkg.status = req.body.status;
  if (req.body.capacity !== undefined) pkg.capacity = Number(req.body.capacity);
  res.status(200).json({ success: true, message: 'Package availability updated.', data: pkg });
});

app.delete('/api/packages/:id', protect, authorize('partner', 'admin'), (req, res) => {
  const store = getFallbackStore();
  const idx = store.packages.findIndex((p) => p._id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Package not found.' });
  if (req.user.role !== 'admin' && store.packages[idx].providerId !== req.user._id) {
    return res.status(403).json({ success: false, message: 'You do not have permission to delete this package.' });
  }
  store.packages.splice(idx, 1);
  res.status(200).json({ success: true, message: 'Package deleted successfully.' });
});

// TRIPS & ITINERARY
const populateTrip = (t, store) => {
  const dest = store.destinations.find((d) => d._id === t.destinationId);
  const b = t.bookingId ? store.bookings.find((bk) => bk._id === t.bookingId) : null;
  const pkg = b ? store.packages.find((p) => p._id === b.packageId) : null;
  return {
    ...t,
    destinationId: dest || null,
    bookingId: b
      ? {
          _id: b._id,
          bookingRef: b.bookingRef,
          startDate: b.startDate,
          endDate: b.endDate,
          travellers: b.travellers,
          status: b.status,
          paymentStatus: b.paymentStatus,
          total: b.total,
          packageId: pkg ? { _id: pkg._id, title: pkg.title, type: pkg.type, durationDays: pkg.durationDays } : null,
        }
      : null,
  };
};

app.get('/api/trips', protect, (req, res) => {
  const store = getFallbackStore();
  const trips = store.trips
    .filter((t) => t.userId === req.user._id)
    .map((t) => ({
      ...populateTrip(t, store),
      itineraryCount: store.itineraryItems.filter((i) => i.tripId === t._id).length,
    }));
  res.status(200).json({ success: true, data: trips });
});

app.post('/api/trips', protect, (req, res) => {
  const store = getFallbackStore();
  const dest = store.destinations.find((d) => d._id === req.body.destinationId);
  if (!dest) return res.status(404).json({ success: false, message: 'Selected destination was not found.' });
  const trip = {
    _id: nextId('65f3'),
    userId: req.user._id,
    bookingId: null,
    title: req.body.title.trim(),
    destinationId: req.body.destinationId,
    startDate: req.body.startDate,
    endDate: req.body.endDate,
    travellers: Number(req.body.travellers) || 1,
    budget: Number(req.body.budget) || 0,
    preferences: req.body.preferences || { pace: 'Balanced', accommodation: 'Boutique Hotel', notes: '' },
    status: req.body.status || 'Planning',
    createdAt: new Date().toISOString(),
  };
  store.trips.push(trip);
  res.status(201).json({ success: true, message: 'Trip created successfully.', data: populateTrip(trip, store) });
});

app.get('/api/trips/destination/:destinationId/bookings', protect, (req, res) => {
  const store = getFallbackStore();
  const dest = store.destinations.find((d) => d._id === req.params.destinationId);
  if (!dest) return res.status(404).json({ success: false, message: 'Destination not found.' });
  const pkgIds = new Set(store.packages.filter((p) => p.destinationId === dest._id).map((p) => p._id));
  const matches = store.bookings
    .filter(
      (b) =>
        b.userId === req.user._id &&
        pkgIds.has(b.packageId) &&
        b.paymentStatus === 'Successful' &&
        !['Cancelled', 'Rejected'].includes(b.status)
    )
    .map((b) => {
      const pkg = store.packages.find((p) => p._id === b.packageId);
      const linkedTrip = store.trips.find((t) => t.bookingId === b._id && t.userId === req.user._id);
      const itineraryCount = linkedTrip ? store.itineraryItems.filter((i) => i.tripId === linkedTrip._id).length : 0;
      return {
        ...b,
        packageId: pkg ? { _id: pkg._id, title: pkg.title, type: pkg.type, durationDays: pkg.durationDays } : null,
        tripId: linkedTrip?._id || null,
        itineraryCount,
        hasItinerary: itineraryCount > 0,
      };
    });
  res.status(200).json({ success: true, data: matches });
});

app.post('/api/trips/booking/:bookingId', protect, (req, res) => {
  const store = getFallbackStore();
  const booking = store.bookings.find((b) => b._id === req.params.bookingId);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
  if (booking.userId !== req.user._id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'You do not have permission to access or plan this booking itinerary.' });
  }
  if (booking.paymentStatus !== 'Successful') {
    return res.status(400).json({ success: false, message: 'Itinerary planning is only available after successful payment.' });
  }
  if (['Cancelled', 'Rejected'].includes(booking.status)) {
    return res.status(400).json({ success: false, message: `Cannot plan an itinerary for a ${booking.status.toLowerCase()} booking.` });
  }
  const pkg = store.packages.find((p) => p._id === booking.packageId);
  let trip = store.trips.find((t) => t.bookingId === booking._id);
  if (!trip) {
    trip = {
      _id: nextId('65f3'),
      userId: booking.userId,
      bookingId: booking._id,
      title: pkg?.title || 'Booked Trip',
      destinationId: pkg?.destinationId,
      startDate: booking.startDate,
      endDate: booking.endDate,
      travellers: booking.travellers,
      budget: booking.total,
      preferences: { pace: 'Balanced', accommodation: 'Boutique Hotel', notes: '' },
      status: booking.status === 'Completed' ? 'Completed' : 'Upcoming',
      createdAt: new Date().toISOString(),
    };
    store.trips.push(trip);
  }
  const itinerary = store.itineraryItems
    .filter((i) => i.tripId === trip._id)
    .sort((a, b) => a.dayNumber - b.dayNumber || a.order - b.order);
  res.status(200).json({
    success: true,
    data: { trip: populateTrip(trip, store), booking: populateBooking(booking, store, req.user._id), itinerary },
  });
});

app.get('/api/trips/:id', protect, (req, res) => {
  const store = getFallbackStore();
  const trip = store.trips.find((t) => t._id === req.params.id);
  if (!trip) return res.status(404).json({ success: false, message: 'Trip not found.' });
  if (trip.userId !== req.user._id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'You are not authorized to view this trip.' });
  }
  const itinerary = store.itineraryItems
    .filter((i) => i.tripId === trip._id)
    .sort((a, b) => a.dayNumber - b.dayNumber || a.order - b.order);
  res.status(200).json({ success: true, data: { trip: populateTrip(trip, store), itinerary } });
});

app.put('/api/trips/:id', protect, (req, res) => {
  const store = getFallbackStore();
  const trip = store.trips.find((t) => t._id === req.params.id);
  if (!trip) return res.status(404).json({ success: false, message: 'Trip not found.' });
  if (trip.userId !== req.user._id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'You are not authorized to edit this trip.' });
  }
  Object.assign(trip, req.body);
  res.status(200).json({ success: true, message: 'Trip updated successfully.', data: populateTrip(trip, store) });
});

app.delete('/api/trips/:id', protect, (req, res) => {
  const store = getFallbackStore();
  const idx = store.trips.findIndex((t) => t._id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Trip not found.' });
  if (store.trips[idx].userId !== req.user._id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'You are not authorized to delete this trip.' });
  }
  store.itineraryItems = store.itineraryItems.filter((i) => i.tripId !== req.params.id);
  store.trips.splice(idx, 1);
  res.status(200).json({ success: true, message: 'Trip and itinerary deleted successfully.' });
});

app.get('/api/trips/:tripId/itinerary', protect, (req, res) => {
  const store = getFallbackStore();
  const trip = store.trips.find((t) => t._id === req.params.tripId);
  if (!trip) return res.status(404).json({ success: false, message: 'Trip not found.' });
  if (trip.userId !== req.user._id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'You do not have permission to access this trip itinerary.' });
  }
  const items = store.itineraryItems
    .filter((i) => i.tripId === trip._id)
    .sort((a, b) => a.dayNumber - b.dayNumber || a.order - b.order);
  res.status(200).json({ success: true, data: items });
});

app.post('/api/trips/:tripId/itinerary', protect, (req, res) => {
  const store = getFallbackStore();
  const trip = store.trips.find((t) => t._id === req.params.tripId);
  if (!trip) return res.status(404).json({ success: false, message: 'Trip not found.' });
  if (trip.userId !== req.user._id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'You do not have permission to access this trip itinerary.' });
  }
  const { dayNumber, title, location, category, description, notes, time } = req.body;
  const count = store.itineraryItems.filter((i) => i.tripId === trip._id && i.dayNumber === Number(dayNumber)).length;
  const item = {
    _id: nextId('65f5'),
    tripId: trip._id,
    dayNumber: Number(dayNumber),
    title: title.trim(),
    location: location?.trim() || '',
    category: category || 'Sightseeing',
    description: description?.trim() || '',
    notes: notes?.trim() || '',
    time: time || '09:00',
    order: count,
  };
  store.itineraryItems.push(item);
  res.status(201).json({ success: true, message: 'Activity added to itinerary.', data: item });
});

app.put('/api/trips/:tripId/itinerary/reorder', protect, (req, res) => {
  const store = getFallbackStore();
  const trip = store.trips.find((t) => t._id === req.params.tripId);
  if (!trip) return res.status(404).json({ success: false, message: 'Trip not found.' });
  if (trip.userId !== req.user._id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }
  const { items = [] } = req.body;
  items.forEach((entry, idx) => {
    const it = store.itineraryItems.find((i) => i._id === entry.id && i.tripId === trip._id);
    if (it) {
      it.order = entry.order !== undefined ? Number(entry.order) : idx;
      if (entry.dayNumber !== undefined) it.dayNumber = Number(entry.dayNumber);
    }
  });
  const updated = store.itineraryItems
    .filter((i) => i.tripId === trip._id)
    .sort((a, b) => a.dayNumber - b.dayNumber || a.order - b.order);
  res.status(200).json({ success: true, message: 'Itinerary order updated.', data: updated });
});

app.put('/api/itinerary/:id', protect, (req, res) => {
  const store = getFallbackStore();
  const item = store.itineraryItems.find((i) => i._id === req.params.id);
  if (!item) return res.status(404).json({ success: false, message: 'Itinerary activity not found.' });
  const trip = store.trips.find((t) => t._id === item.tripId);
  if (!trip || (trip.userId !== req.user._id && req.user.role !== 'admin')) {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }
  Object.assign(item, req.body);
  res.status(200).json({ success: true, message: 'Activity updated.', data: item });
});

app.delete('/api/itinerary/:id', protect, (req, res) => {
  const store = getFallbackStore();
  const idx = store.itineraryItems.findIndex((i) => i._id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Itinerary activity not found.' });
  const trip = store.trips.find((t) => t._id === store.itineraryItems[idx].tripId);
  if (!trip || (trip.userId !== req.user._id && req.user.role !== 'admin')) {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }
  store.itineraryItems.splice(idx, 1);
  res.status(200).json({ success: true, message: 'Activity removed from itinerary.' });
});

// BOOKINGS
app.get('/api/bookings', protect, (req, res) => {
  const store = getFallbackStore();
  let list = [...store.bookings];
  if (req.user.role === 'traveller') list = list.filter((b) => b.userId === req.user._id);
  else if (req.user.role === 'partner') list = list.filter((b) => b.providerId === req.user._id);
  if (req.query.status && req.query.status !== 'All') list = list.filter((b) => b.status === req.query.status);
  res.status(200).json({ success: true, data: list.map((b) => populateBooking(b, store, req.user._id)) });
});

app.post('/api/bookings', protect, authorize('traveller', 'admin'), (req, res) => {
  const store = getFallbackStore();
  const { packageId, startDate, endDate, travellers, travellerDetails = [], specialRequests = '', paymentMethod = 'Mock Card', simulateOutcome = 'success' } = req.body;
  const pkg = store.packages.find((p) => p._id === packageId);
  if (!pkg) return res.status(404).json({ success: false, message: 'Selected package was not found.' });
  const count = Number(travellers) || 1;
  const start = new Date(startDate);
  const computedEnd = endDate ? new Date(endDate) : new Date(start.getTime() + (pkg.durationDays - 1) * 86400000);
  const paid = simulateOutcome !== 'failure';
  const status = paid && count === 1 ? 'Confirmed' : 'Pending';
  const booking = {
    _id: nextId('65f4'),
    userId: req.user._id,
    packageId: pkg._id,
    providerId: pkg.providerId,
    startDate: start.toISOString(),
    endDate: computedEnd.toISOString(),
    travellers: count,
    travellerDetails,
    specialRequests,
    unitPrice: pkg.price,
    total: pkg.price * count,
    status,
    paymentStatus: paid ? 'Successful' : 'Failed',
    paymentMethod,
    transactionId: generateTransactionId(paid ? 'PAY' : 'FAIL'),
    bookingRef: generateBookingRef(),
    statusNote: paid
      ? count === 1
        ? 'Single-traveller booking automatically confirmed after successful mock payment.'
        : 'Mock payment successful. Awaiting Travel Partner confirmation.'
      : 'Mock payment failed. Retry payment to complete your booking.',
    createdAt: new Date().toISOString(),
  };
  store.bookings.unshift(booking);
  res.status(201).json({ success: true, message: `Booking ${booking.bookingRef} created.`, data: populateBooking(booking, store, req.user._id) });
});

app.get('/api/bookings/:id', protect, (req, res) => {
  const store = getFallbackStore();
  const b = store.bookings.find((item) => item._id === req.params.id);
  if (!b) return res.status(404).json({ success: false, message: 'Booking not found.' });
  if (b.userId !== req.user._id && b.providerId !== req.user._id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'You do not have permission to view this booking.' });
  }
  const existingReview = store.reviews.find((r) => r.bookingId === b._id && r.userId === b.userId) || null;
  res.status(200).json({ success: true, data: { ...populateBooking(b, store, req.user._id), review: existingReview } });
});

app.post('/api/bookings/:id/pay', protect, (req, res) => {
  const store = getFallbackStore();
  const b = store.bookings.find((item) => item._id === req.params.id);
  if (!b) return res.status(404).json({ success: false, message: 'Booking not found.' });
  if (b.userId !== req.user._id && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Not authorized.' });
  const succeeded = req.body.simulateOutcome !== 'failure';
  b.paymentMethod = req.body.paymentMethod || b.paymentMethod;
  b.paymentStatus = succeeded ? 'Successful' : 'Failed';
  b.transactionId = generateTransactionId(succeeded ? 'PAY' : 'FAIL');
  if (succeeded && b.travellers === 1) b.status = 'Confirmed';
  res.status(200).json({ success: true, message: succeeded ? 'Mock payment succeeded.' : 'Mock payment failed.', data: b });
});

app.patch('/api/bookings/:id/status', protect, authorize('partner', 'admin'), (req, res) => {
  const store = getFallbackStore();
  const b = store.bookings.find((item) => item._id === req.params.id);
  if (!b) return res.status(404).json({ success: false, message: 'Booking not found.' });
  b.status = req.body.status;
  if (req.body.status === 'Rejected' && b.paymentStatus === 'Successful') b.paymentStatus = 'Refunded';
  if (req.body.statusNote !== undefined) b.statusNote = req.body.statusNote;
  res.status(200).json({ success: true, message: `Booking marked as ${b.status}.`, data: populateBooking(b, store, req.user._id) });
});

app.patch('/api/bookings/:id/cancel', protect, (req, res) => {
  const store = getFallbackStore();
  const b = store.bookings.find((item) => item._id === req.params.id);
  if (!b) return res.status(404).json({ success: false, message: 'Booking not found.' });
  if (b.userId !== req.user._id && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Not authorized.' });
  b.status = 'Cancelled';
  if (b.paymentStatus === 'Successful') b.paymentStatus = 'Refunded';
  res.status(200).json({ success: true, message: 'Booking cancelled successfully.', data: b });
});

// REVIEWS
app.get('/api/reviews', optionalAuth, (req, res) => {
  const store = getFallbackStore();
  let items = [...store.reviews];
  if (req.query.packageId) items = items.filter((r) => r.packageId === req.query.packageId);
  if (req.query.destinationId) items = items.filter((r) => r.destinationId === req.query.destinationId);
  if (req.query.mine === 'true') {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required.' });
    items = items.filter((r) => r.userId === req.user._id);
  }
  const populated = items.slice(0, Math.min(50, Number(req.query.limit) || 20)).map((r) => {
    const u = store.users.find((usr) => usr._id === r.userId);
    const pkg = store.packages.find((p) => p._id === r.packageId);
    const dest = pkg ? store.destinations.find((d) => d._id === pkg.destinationId) : null;
    return {
      ...r,
      userId: u ? { _id: u._id, name: u.name, profileImage: u.profileImage } : null,
      packageId: pkg ? { _id: pkg._id, title: pkg.title, destinationId: dest ? { _id: dest._id, name: dest.name, country: dest.country } : null } : null,
    };
  });
  res.status(200).json({ success: true, data: populated });
});

app.post('/api/reviews', protect, authorize('traveller'), (req, res) => {
  const store = getFallbackStore();
  const { bookingId, rating, title, comment } = req.body;
  const b = store.bookings.find((item) => item._id === bookingId);
  if (!b || b.userId !== req.user._id || b.status !== 'Completed') {
    return res.status(400).json({ success: false, message: 'Only your completed bookings can be reviewed.' });
  }
  const pkg = store.packages.find((p) => p._id === b.packageId);
  const rev = {
    _id: nextId('65f6'),
    userId: req.user._id,
    packageId: b.packageId,
    destinationId: pkg?.destinationId,
    bookingId: b._id,
    rating: Number(rating),
    title: title?.trim() || '',
    comment: comment.trim(),
    createdAt: new Date().toISOString(),
  };
  store.reviews.unshift(rev);
  res.status(201).json({ success: true, message: 'Thank you! Your review has been published.', data: rev });
});

app.delete('/api/reviews/:id', protect, (req, res) => {
  const store = getFallbackStore();
  const idx = store.reviews.findIndex((r) => r._id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Review not found.' });
  if (store.reviews[idx].userId !== req.user._id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }
  store.reviews.splice(idx, 1);
  res.status(200).json({ success: true, message: 'Review deleted.' });
});

// DASHBOARDS (ADMIN & PARTNER)
app.get('/api/admin/stats', protect, authorize('admin'), (req, res) => {
  const store = getFallbackStore();
  const statusOrder = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'];
  const bookingStatusDistribution = statusOrder.map((status) => ({
    status,
    count: store.bookings.filter((b) => b.status === status).length,
  }));
  const catMap = {};
  store.destinations.forEach((d) => {
    catMap[d.category] = (catMap[d.category] || 0) + 1;
  });
  const destinationCategories = Object.entries(catMap).map(([category, count]) => ({ category, count }));
  const totalSimulatedRevenue = store.bookings
    .filter((b) => b.paymentStatus === 'Successful')
    .reduce((sum, b) => sum + (b.total || 0), 0);

  res.status(200).json({
    success: true,
    data: {
      totalUsers: store.users.length,
      travellersCount: store.users.filter((u) => u.role === 'traveller').length,
      partnersCount: store.users.filter((u) => u.role === 'partner').length,
      totalDestinations: store.destinations.length,
      totalPackages: store.packages.length,
      totalBookings: store.bookings.length,
      pendingBookings: store.bookings.filter((b) => b.status === 'Pending').length,
      totalReviews: store.reviews.length,
      totalTrips: store.trips.length,
      totalSimulatedRevenue,
      bookingStatusDistribution,
      destinationCategories,
    },
  });
});

app.get('/api/partner/stats', protect, authorize('partner', 'admin'), (req, res) => {
  const store = getFallbackStore();
  const pkgs = store.packages.filter((p) => req.user.role === 'admin' || p.providerId === req.user._id);
  const bks = store.bookings.filter((b) => req.user.role === 'admin' || b.providerId === req.user._id);
  res.status(200).json({
    success: true,
    data: {
      totalPackages: pkgs.length,
      availablePackages: pkgs.filter((p) => p.status === 'Available').length,
      totalBookings: bks.length,
      pendingBookings: bks.filter((b) => b.status === 'Pending' && b.travellers > 1).length,
      confirmedBookings: bks.filter((b) => b.status === 'Confirmed').length,
      completedBookings: bks.filter((b) => b.status === 'Completed').length,
      totalSimulatedRevenue: bks
        .filter((b) => b.paymentStatus === 'Successful' && ['Confirmed', 'Completed'].includes(b.status))
        .reduce((sum, b) => sum + (b.total || 0), 0),
    },
  });
});

app.get('/api/admin/users', protect, authorize('admin'), (req, res) => {
  const store = getFallbackStore();
  const { role = '', search = '' } = req.query;
  let users = [...store.users];
  if (role && role !== 'All') users = users.filter((u) => u.role === role);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    users = users.filter((u) => [u.name, u.email, u.companyName].some((f) => f?.toLowerCase().includes(q)));
  }
  res.status(200).json({ success: true, data: users.map(sanitizeUser) });
});

app.patch('/api/admin/users/:id', protect, authorize('admin'), (req, res) => {
  const store = getFallbackStore();
  const user = store.users.find((u) => u._id === req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  if (user._id === req.user._id && req.body.isActive === false) {
    return res.status(400).json({ success: false, message: 'You cannot deactivate your own administrator account.' });
  }
  if (req.body.isActive !== undefined) user.isActive = Boolean(req.body.isActive);
  if (req.body.role && ['traveller', 'partner', 'admin'].includes(req.body.role)) user.role = req.body.role;
  res.status(200).json({ success: true, message: 'User account updated.', data: sanitizeUser(user) });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
});

export default app;
