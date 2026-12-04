import { Router } from 'express';
import {
  createCompany,
  getCompanies,
  getMyCompany,
  getCompanyById,
  updateCompany,
  deleteCompany,
} from '../controllers/companyController.ts';
import { protect, authorize } from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/employer/me', protect, authorize('employer', 'admin'), getMyCompany);
router.post('/', protect, authorize('employer', 'admin'), createCompany);
router.get('/', getCompanies);
router.get('/:id', getCompanyById);
router.put('/:id', protect, authorize('employer', 'admin'), updateCompany);
router.delete('/:id', protect, authorize('employer', 'admin'), deleteCompany);

export default router;
