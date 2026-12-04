import { Router } from 'express';
import { submitContactMessage } from '../controllers/contactController.ts';

const router = Router();

router.post('/', submitContactMessage);

export default router;
