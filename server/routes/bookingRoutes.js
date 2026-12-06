import express from 'express';
import {
  getBookings,
  createBooking,
  getBookingById,
  retryMockPayment,
  updateBookingStatus,
  cancelBooking,
} from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getBookings);
router.post('/', authorize('traveller', 'admin'), createBooking);
router.get('/:id', getBookingById);
router.post('/:id/pay', retryMockPayment);
router.patch('/:id/status', authorize('partner', 'admin'), updateBookingStatus);
router.patch('/:id/cancel', cancelBooking);

export default router;
