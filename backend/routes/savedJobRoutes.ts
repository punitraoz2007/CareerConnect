import { Router } from 'express';
import {
  saveJob,
  getSavedJobs,
  removeSavedJob,
} from '../controllers/savedJobController.ts';
import { protect, authorize } from '../middleware/authMiddleware.ts';

const router = Router();

router.use(protect, authorize('jobseeker'));

router.get('/', getSavedJobs);
router.post('/:jobId', saveJob);
router.delete('/:jobId', removeSavedJob);

export default router;
