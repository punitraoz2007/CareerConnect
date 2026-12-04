import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  downloadProfileResume,
  getAllUsers,
  getUserById,
  deleteUser,
} from '../controllers/userController.ts';
import { protect, authorize } from '../middleware/authMiddleware.ts';
import { uploadResume, verifyUploadedPdf } from '../middleware/uploadMiddleware.ts';

const router = Router();

router.get('/profile', protect, getProfile);
router.put(
  '/profile',
  protect,
  uploadResume.single('resume'),
  verifyUploadedPdf,
  updateProfile
);
router.get('/profile/resume', protect, downloadProfileResume);

router.get('/', protect, authorize('admin'), getAllUsers);
router.get('/:id', protect, getUserById);
router.delete('/:id', protect, authorize('admin'), deleteUser);

export default router;
