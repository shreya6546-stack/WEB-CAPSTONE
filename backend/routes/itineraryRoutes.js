import express from 'express';
import {
  updateItineraryItem,
  deleteItineraryItem,
} from '../controllers/itineraryController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.put('/:id', updateItineraryItem);
router.delete('/:id', deleteItineraryItem);

export default router;
