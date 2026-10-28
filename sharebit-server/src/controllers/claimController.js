import Claim from '../models/Claim.js';
import FoodListing from '../models/FoodListing.js';
import User from '../models/User.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { emitToRoom } from '../services/socketService.js';

export const createClaim = async (req, res, next) => {
  try {
    const { foodListingId, quantity = 1, notes } = req.body;
    const requestedQty = Math.max(1, parseInt(quantity, 10));

    // Resolve claimant (logged-in user or default community claimant)
    let claimant = req.user;
    if (!claimant) {
      claimant = await User.findOne({ email: 'claimant@sharebite.org' });
      if (!claimant) {
        claimant = await User.create({
          name: 'Community Beneficiary',
          email: 'claimant@sharebite.org',
          password: 'Password123!',
          role: 'claimant',
          phone: '+91 9876543210',
        });
      }
    }

    // Check if listing exists
    const listing = await FoodListing.findById(foodListingId);
    if (!listing) {
      return errorResponse(res, 404, 'Food listing not found.');
    }

    // Check if listing has expired
    if (new Date() > listing.expiryTime) {
      listing.status = 'expired';
      await listing.save();
      return errorResponse(res, 400, 'This food listing has already expired.');
    }

    // Prevent donor from claiming their own donation
    if (listing.donor && listing.donor.toString() === claimant._id.toString()) {
      return errorResponse(res, 400, 'You cannot reserve your own food listing.');
    }

    // Check for existing active reservation by this claimant for this listing
    const existingClaim = await Claim.findOne({
      foodListing: listing._id,
      claimant: claimant._id,
      status: { $in: ['reserved', 'verified'] },
    });

    if (existingClaim) {
      return errorResponse(
        res,
        400,
        'You already have an active reservation for this food listing.',
        { existingClaimId: existingClaim._id }
      );
    }

    // Atomic findOneAndUpdate to guarantee quantity consistency without race conditions
    const updatedListing = await FoodListing.findOneAndUpdate(
      {
        _id: listing._id,
        status: 'available',
        remainingQuantity: { $gte: requestedQty },
      },
      {
        $inc: { remainingQuantity: -requestedQty },
      },
      { returnDocument: 'after' }
    );

    if (!updatedListing) {
      return errorResponse(
        res,
        400,
        `Requested quantity (${requestedQty}) is no longer available. Available: ${listing.remainingQuantity}`
      );
    }

    // If remaining quantity drops to 0, update listing status to 'reserved'
    if (updatedListing.remainingQuantity === 0) {
      updatedListing.status = 'reserved';
      await updatedListing.save();
    }

    // Create claim record
    const claim = await Claim.create({
      foodListing: listing._id,
      claimant: claimant._id,
      donor: listing.donor,
      quantityClaimed: requestedQty,
      notes: notes || '',
      status: 'reserved',
      reservedAt: new Date(),
    });

    const populatedClaim = await Claim.findById(claim._id)
      .populate('foodListing')
      .populate('claimant', 'name email phone')
      .populate('donor', 'name email phone organization');

    // Notify donor via real-time WebSocket
    emitToRoom(`user:${listing.donor}`, 'claim:new', {
      claim: populatedClaim,
      message: `${claimant.name || 'A community member'} reserved ${requestedQty} portion(s) of "${listing.title}".`,
    });

    // Notify claim room
    emitToRoom(`claim:${claim._id}`, 'claim:status_changed', {
      status: 'reserved',
      claim: populatedClaim,
    });

    return successResponse(res, 201, 'Food reserved successfully. Next, request collection OTP.', {
      claim: populatedClaim,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyClaims = async (req, res, next) => {
  try {
    const claims = await Claim.find({ claimant: req.user._id })
      .sort({ createdAt: -1 })
      .populate('foodListing')
      .populate('donor', 'name email phone organization');

    return successResponse(res, 200, 'Your reservations retrieved.', {
      count: claims.length,
      claims,
    });
  } catch (error) {
    next(error);
  }
};

export const getClaimById = async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id)
      .populate('foodListing')
      .populate('claimant', 'name email phone')
      .populate('donor', 'name email phone organization');

    if (!claim) {
      return errorResponse(res, 404, 'Claim record not found.');
    }

    // Ensure only claimant, donor, or admin can inspect this claim
    const isClaimant = claim.claimant._id.toString() === req.user._id.toString();
    const isDonor = claim.donor._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isClaimant && !isDonor && !isAdmin) {
      return errorResponse(res, 403, 'You are not authorized to view this reservation.');
    }

    return successResponse(res, 200, 'Reservation details retrieved.', { claim });
  } catch (error) {
    next(error);
  }
};

export const cancelClaim = async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) {
      return errorResponse(res, 404, 'Claim record not found.');
    }

    // Only claimant, donor, or admin can cancel
    const isClaimant = claim.claimant.toString() === req.user._id.toString();
    const isDonor = claim.donor.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isClaimant && !isDonor && !isAdmin) {
      return errorResponse(res, 403, 'You are not authorized to cancel this reservation.');
    }

    if (claim.status === 'completed' || claim.status === 'verified') {
      return errorResponse(res, 400, 'Cannot cancel a claim that has already been verified or collected.');
    }

    if (claim.status === 'cancelled') {
      return errorResponse(res, 400, 'This reservation is already cancelled.');
    }

    // Update claim status
    claim.status = 'cancelled';
    claim.cancelledAt = new Date();
    claim.cancelledBy = req.user._id;
    claim.cancellationReason = req.body.cancellationReason || 'Cancelled by user';
    await claim.save();

    // Atomically restore quantity on the food listing
    const listing = await FoodListing.findByIdAndUpdate(
      claim.foodListing,
      {
        $inc: { remainingQuantity: claim.quantityClaimed },
        status: 'available',
      },
      { returnDocument: 'after' }
    );

    // Emit real-time status update
    emitToRoom(`claim:${claim._id}`, 'claim:cancelled', {
      claimId: claim._id,
      cancelledBy: req.user._id,
      reason: claim.cancellationReason,
    });

    return successResponse(res, 200, 'Reservation cancelled successfully. Food quantity restored.', {
      claim,
      foodListing: listing,
    });
  } catch (error) {
    next(error);
  }
};
