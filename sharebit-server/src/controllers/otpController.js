import Claim from '../models/Claim.js';
import User from '../models/User.js';
import FoodListing from '../models/FoodListing.js';
import { createClaimOtp, verifyClaimOtp } from '../services/otpService.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { emitToRoom, broadcastEvent } from '../services/socketService.js';

export const requestOtp = async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) {
      return errorResponse(res, 404, 'Claim record not found.');
    }

    // Only claimant, donor, or admin can trigger OTP generation
    const isClaimant = claim.claimant.toString() === req.user._id.toString();
    const isDonor = claim.donor.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isClaimant && !isDonor && !isAdmin) {
      return errorResponse(res, 403, 'You are not authorized to request OTP for this reservation.');
    }

    if (claim.status === 'completed' || claim.status === 'verified') {
      return errorResponse(res, 400, 'This food donation has already been verified and collected.');
    }

    if (claim.status === 'cancelled') {
      return errorResponse(res, 400, 'Cannot generate OTP for a cancelled reservation.');
    }

    const [recipient, donor] = await Promise.all([
      User.findById(claim.claimant),
      User.findById(claim.donor),
    ]);

    const { plainOtp, expiresAt } = await createClaimOtp({
      claim,
      recipient,
      donor,
    });

    const isDev = process.env.NODE_ENV !== 'production';

    return successResponse(res, 200, 'Verification OTP generated and sent to claimant.', {
      claimId: claim._id,
      expiresAt,
      // Provide OTP in dev/test environment for easy verification
      ...(isDev && { devOtp: plainOtp }),
    });
  } catch (error) {
    next(error);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const { otp } = req.body;
    const claim = await Claim.findById(req.params.id);

    if (!claim) {
      return errorResponse(res, 404, 'Claim record not found.');
    }

    if (claim.status === 'completed' || claim.status === 'verified') {
      return errorResponse(res, 400, 'This food donation has already been verified and collected.');
    }

    if (claim.status === 'cancelled') {
      return errorResponse(res, 400, 'Cannot verify OTP for a cancelled reservation.');
    }

    // Verify OTP against hashed record in MongoDB
    const result = await verifyClaimOtp({
      claimId: claim._id,
      plainOtp: otp,
    });

    if (!result.success) {
      return errorResponse(res, result.status || 400, result.message);
    }

    // Mark claim as verified and completed
    claim.status = 'completed';
    claim.verifiedAt = new Date();
    claim.completedAt = new Date();
    await claim.save();

    // Check if food listing is fully claimed
    const foodListing = await FoodListing.findById(claim.foodListing);
    if (foodListing && foodListing.remainingQuantity === 0) {
      foodListing.status = 'claimed';
      await foodListing.save();
    }

    const populatedClaim = await Claim.findById(claim._id)
      .populate('foodListing')
      .populate('claimant', 'name email phone')
      .populate('donor', 'name email phone organization');

    // Real-time notification to claim room and both parties
    emitToRoom(`claim:${claim._id}`, 'claim:verified', {
      claimId: claim._id,
      status: 'completed',
      message: 'Collection verified successfully! Food handed over.',
      claim: populatedClaim,
    });

    emitToRoom(`user:${claim.claimant}`, 'claim:completed', {
      claimId: claim._id,
      status: 'completed',
      message: 'Your pickup was verified and completed. Enjoy your meal!',
    });

    emitToRoom(`user:${claim.donor}`, 'claim:completed', {
      claimId: claim._id,
      status: 'completed',
      message: 'Food handover verified successfully. Thank you for your contribution!',
    });

    return successResponse(
      res,
      200,
      'OTP verified successfully! Food collection completed.',
      {
        claim: populatedClaim,
        isCompleted: true,
      }
    );
  } catch (error) {
    next(error);
  }
};
