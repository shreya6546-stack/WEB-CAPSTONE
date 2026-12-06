import express from 'express';
import {
  getTrips,
  createTrip,
  getTripById,
  updateTrip,
  deleteTrip,
  getOrCreateTripFromBooking,
  getEligibleBookingsForDestination,
} from '../controllers/tripController.js';
import {
  getTripItinerary,
  addItineraryItem,
  reorderItineraryItems,
} from '../controllers/itineraryController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getTrips);
router.post('/', createTrip);
router.get('/destination/:destinationId/bookings', getEligibleBookingsForDestination);
router.post('/booking/:bookingId', getOrCreateTripFromBooking);
router.get('/:id', getTripById);
router.put('/:id', updateTrip);
router.delete('/:id', deleteTrip);

router.get('/:tripId/itinerary', getTripItinerary);
router.post('/:tripId/itinerary', addItineraryItem);
router.put('/:tripId/itinerary/reorder', reorderItineraryItems);

export default router;
