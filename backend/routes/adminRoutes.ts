import { Router } from 'express';
import {
  getDashboardStats,
  getAdminUsers,
  getAdminJobs,
  getAdminApplications,
  updateEmployerApproval,
  deleteJobByAdmin,
} from '../controllers/adminController.ts';
import { protect, authorize } from '../middleware/authMiddleware.ts';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/users', getAdminUsers);
router.get('/jobs', getAdminJobs);
router.get('/applications', getAdminApplications);
router.put('/users/:id/approval', updateEmployerApproval);
router.delete('/jobs/:id', deleteJobByAdmin);

export default router;
