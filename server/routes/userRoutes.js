import express from 'express';
import {
  getSavedDestinations,
  saveDestination,
  removeSavedDestination,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/saved-destinations', getSavedDestinations);
router.post('/saved-destinations/:destinationId', saveDestination);
router.delete('/saved-destinations/:destinationId', removeSavedDestination);

export default router;
