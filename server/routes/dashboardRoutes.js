import express from 'express';
import {
  getAdminStats,
  getPartnerStats,
  getAllUsers,
  updateUserByAdmin,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/partner/stats', protect, authorize('partner', 'admin'), getPartnerStats);

router.get('/admin/stats', protect, authorize('admin'), getAdminStats);
router.get('/admin/users', protect, authorize('admin'), getAllUsers);
router.patch('/admin/users/:id', protect, authorize('admin'), updateUserByAdmin);

export default router;
