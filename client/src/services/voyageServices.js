import api from './api';

export const authService = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),
  changePassword: (payload) => api.put('/auth/password', payload).then((r) => r.data),
};

export const destinationService = {
  list: (params) => api.get('/destinations', { params }).then((r) => r.data),
  getById: (id) => api.get(`/destinations/${id}`).then((r) => r.data),
  create: (payload) => api.post('/destinations', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/destinations/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/destinations/${id}`).then((r) => r.data),
};

export const userService = {
  getSavedDestinations: () => api.get('/users/saved-destinations').then((r) => r.data),
  saveDestination: (destinationId) =>
    api.post(`/users/saved-destinations/${destinationId}`).then((r) => r.data),
  removeSavedDestination: (destinationId) =>
    api.delete(`/users/saved-destinations/${destinationId}`).then((r) => r.data),
};

export const packageService = {
  list: (params) => api.get('/packages', { params }).then((r) => r.data),
  listMine: () => api.get('/packages/my').then((r) => r.data),
  getById: (id) => api.get(`/packages/${id}`).then((r) => r.data),
  create: (payload) => api.post('/packages', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/packages/${id}`, payload).then((r) => r.data),
  updateAvailability: (id, payload) =>
    api.patch(`/packages/${id}/availability`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/packages/${id}`).then((r) => r.data),
};

export const tripService = {
  list: () => api.get('/trips').then((r) => r.data),
  create: (payload) => api.post('/trips', payload).then((r) => r.data),
  getEligibleBookingsByDestination: (destinationId) =>
    api.get(`/trips/destination/${destinationId}/bookings`).then((r) => r.data),
  getOrCreateByBooking: (bookingId) =>
    api.post(`/trips/booking/${bookingId}`).then((r) => r.data),
  getById: (id) => api.get(`/trips/${id}`).then((r) => r.data),
  update: (id, payload) => api.put(`/trips/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/trips/${id}`).then((r) => r.data),
  getItinerary: (tripId) => api.get(`/trips/${tripId}/itinerary`).then((r) => r.data),
  addItineraryItem: (tripId, payload) =>
    api.post(`/trips/${tripId}/itinerary`, payload).then((r) => r.data),
  reorderItinerary: (tripId, items) =>
    api.put(`/trips/${tripId}/itinerary/reorder`, { items }).then((r) => r.data),
  updateItineraryItem: (itemId, payload) =>
    api.put(`/itinerary/${itemId}`, payload).then((r) => r.data),
  deleteItineraryItem: (itemId) => api.delete(`/itinerary/${itemId}`).then((r) => r.data),
};

export const bookingService = {
  list: (params) => api.get('/bookings', { params }).then((r) => r.data),
  create: (payload) => api.post('/bookings', payload).then((r) => r.data),
  getById: (id) => api.get(`/bookings/${id}`).then((r) => r.data),
  retryPayment: (id, payload) => api.post(`/bookings/${id}/pay`, payload).then((r) => r.data),
  updateStatus: (id, payload) => api.patch(`/bookings/${id}/status`, payload).then((r) => r.data),
  cancel: (id) => api.patch(`/bookings/${id}/cancel`).then((r) => r.data),
};

export const reviewService = {
  list: (params) => api.get('/reviews', { params }).then((r) => r.data),
  create: (payload) => api.post('/reviews', payload).then((r) => r.data),
  remove: (id) => api.delete(`/reviews/${id}`).then((r) => r.data),
};

export const dashboardService = {
  getPartnerStats: () => api.get('/partner/stats').then((r) => r.data),
  getAdminStats: () => api.get('/admin/stats').then((r) => r.data),
  getAdminUsers: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  updateAdminUser: (id, payload) => api.patch(`/admin/users/${id}`, payload).then((r) => r.data),
};
