import { Router } from 'express';
import {
  requestVolunteerOtp,
  verifyVolunteerOtpController,
  registerVolunteer,
  getVolunteers,
} from '../controllers/volunteerController.js';
import { otpLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/otp/send', otpLimiter, requestVolunteerOtp);
router.post('/otp/verify', otpLimiter, verifyVolunteerOtpController);
router.post('/register', registerVolunteer);
router.get('/', getVolunteers);

export default router;
