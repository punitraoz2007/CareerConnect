import { Router } from 'express';
import {
  applyToJob,
  getMyApplications,
  getEmployerApplications,
  getApplicationById,
  downloadApplicationResume,
  updateApplicationStatus,
  withdrawApplication,
} from '../controllers/applicationController.ts';
import { protect, authorize } from '../middleware/authMiddleware.ts';
import { uploadResume, verifyUploadedPdf } from '../middleware/uploadMiddleware.ts';

const router = Router();

router.post(
  '/',
  protect,
  authorize('jobseeker'),
  uploadResume.single('resume'),
  verifyUploadedPdf,
  applyToJob
);
router.get('/my-applications', protect, authorize('jobseeker'), getMyApplications);
router.get('/employer', protect, authorize('employer', 'admin'), getEmployerApplications);
router.get('/:id/resume', protect, downloadApplicationResume);
router.get('/:id', protect, getApplicationById);
router.put('/:id/status', protect, authorize('employer', 'admin'), updateApplicationStatus);
router.delete('/:id', protect, authorize('jobseeker', 'admin'), withdrawApplication);

export default router;
