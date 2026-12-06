import express from 'express';
import {
  getPackages,
  getMyPackages,
  getPackageById,
  createPackage,
  updatePackage,
  updatePackageAvailability,
  deletePackage,
} from '../controllers/packageController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getPackages);
router.get('/my', protect, authorize('partner', 'admin'), getMyPackages);
router.get('/:id', getPackageById);
router.post('/', protect, authorize('partner', 'admin'), createPackage);
router.put('/:id', protect, authorize('partner', 'admin'), updatePackage);
router.patch('/:id/availability', protect, authorize('partner', 'admin'), updatePackageAvailability);
router.delete('/:id', protect, authorize('partner', 'admin'), deletePackage);

export default router;
