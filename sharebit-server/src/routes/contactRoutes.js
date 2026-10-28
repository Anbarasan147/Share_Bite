import { Router } from 'express';
import { submitContact, getContactMessages } from '../controllers/contactController.js';
import { contactValidator } from '../validators/contactValidator.js';
import { contactLimiter } from '../middleware/rateLimiter.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

// Public submission
router.post('/', contactLimiter, contactValidator, submitContact);

// Admin retrieval
router.get('/', protect, authorize('admin'), getContactMessages);

export default router;
