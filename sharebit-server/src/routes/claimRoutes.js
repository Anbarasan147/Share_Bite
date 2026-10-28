import { Router } from 'express';
import {
  createClaim,
  getMyClaims,
  getClaimById,
  cancelClaim,
} from '../controllers/claimController.js';
import { requestOtp, verifyOtp } from '../controllers/otpController.js';
import {
  createClaimValidator,
  cancelClaimValidator,
  otpVerifyValidator,
} from '../validators/claimValidator.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { otpLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Create claim (supports logged-in and guest claimants)
router.post('/', optionalAuth, createClaimValidator, createClaim);

// Protected claim management
router.use(protect);
router.get('/mine', getMyClaims);
router.get('/:id', getClaimById);
router.patch('/:id/cancel', cancelClaimValidator, cancelClaim);

// Phase 8 - OTP verification endpoints
router.post('/:id/otp/request', otpLimiter, requestOtp);
router.post('/:id/otp/verify', otpLimiter, otpVerifyValidator, verifyOtp);

export default router;
