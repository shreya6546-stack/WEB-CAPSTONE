import express from 'express';
import {
  getReviews,
  createReview,
  deleteReview,
} from '../controllers/reviewController.js';
import { protect, optionalAuth, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', optionalAuth, getReviews);
router.post('/', protect, authorize('traveller'), createReview);
router.delete('/:id', protect, deleteReview);

export default router;
