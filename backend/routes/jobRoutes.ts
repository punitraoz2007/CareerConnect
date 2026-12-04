import { Router } from 'express';
import {
  createJob,
  getJobs,
  getMyJobs,
  getJobById,
  updateJob,
  deleteJob,
  reportJob,
} from '../controllers/jobController.ts';
import {
  protect,
  authorize,
  requireApprovedEmployer,
} from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/employer/my-jobs', protect, authorize('employer', 'admin'), getMyJobs);
router.post('/', protect, authorize('employer', 'admin'), requireApprovedEmployer, createJob);
router.get('/', getJobs);
router.get('/:id', getJobById);
router.put('/:id', protect, authorize('employer', 'admin'), updateJob);
router.delete('/:id', protect, authorize('employer', 'admin'), deleteJob);
router.post('/:id/report', protect, reportJob);

export default router;
