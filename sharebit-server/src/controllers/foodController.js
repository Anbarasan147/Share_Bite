import FoodListing from '../models/FoodListing.js';
import Claim from '../models/Claim.js';
import User from '../models/User.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { formatUploadedImages } from '../middleware/upload.js';
import { broadcastEvent } from '../services/socketService.js';
import { calculateDistanceKm } from '../utils/geoUtils.js';

export const createFood = async (req, res, next) => {
  try {
    const {
      title,
      category,
      description,
      quantity,
      unit,
      preparedTime,
      expiryTime,
      storageInstructions,
      pickupLocation,
      safetyConfirmation,
    } = req.body;

    // Handle parsed or JSON strings for multipart form submissions
    let parsedLocation = pickupLocation;
    if (typeof pickupLocation === 'string') {
      try {
        parsedLocation = JSON.parse(pickupLocation);
      } catch (e) {
        parsedLocation = {};
      }
    }

    let parsedSafety = safetyConfirmation;
    if (typeof safetyConfirmation === 'string') {
      try {
        parsedSafety = JSON.parse(safetyConfirmation);
      } catch (e) {
        parsedSafety = {};
      }
    }

    // Process coordinates
    let coordinates = [79.1325, 12.9165]; // Default: Vellore
    if (
      parsedLocation &&
      parsedLocation.location &&
      Array.isArray(parsedLocation.location.coordinates)
    ) {
      coordinates = [
        Number(parsedLocation.location.coordinates[0]),
        Number(parsedLocation.location.coordinates[1]),
      ];
    } else if (
      parsedLocation &&
      parsedLocation.longitude !== undefined &&
      parsedLocation.latitude !== undefined
    ) {
      coordinates = [Number(parsedLocation.longitude), Number(parsedLocation.latitude)];
    }

    // Process uploaded images
    const uploadedImages = await formatUploadedImages(req);

    // If client supplied image URLs directly as array or string
    let finalImages = [...uploadedImages];
    if (req.body.images) {
      const directImages = Array.isArray(req.body.images) ? req.body.images : [req.body.images];
      directImages.forEach((img) => {
        if (typeof img === 'string') {
          finalImages.push({ url: img, originalName: 'image.jpg' });
        } else if (img && img.url) {
          finalImages.push(img);
        }
      });
    }

    // Default placeholder if none provided
    if (finalImages.length === 0) {
      finalImages.push({
        url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop',
        originalName: 'default-food.jpg',
      });
    }

    // Resolve donor
    let donorId = req.user ? req.user._id : null;
    let contactPhone = (parsedLocation && parsedLocation.contactPhone) || (req.user && req.user.phone) || '';
    if (!donorId) {
      let communityDonor = await User.findOne({ email: 'donor@sharebite.org' });
      if (!communityDonor) {
        communityDonor = await User.findOne({ role: 'donor' });
      }
      if (!communityDonor) {
        communityDonor = await User.create({
          name: 'ShareBite Community Donor',
          email: 'community@sharebite.org',
          password: 'Password123!',
          role: 'donor',
          phone: '+91 9443210987',
        });
      }
      donorId = communityDonor._id;
      if (!contactPhone) contactPhone = communityDonor.phone || '+91 9443210987';
    }

    const calculatedExpiry = expiryTime
      ? new Date(expiryTime)
      : new Date(Date.now() + 18 * 60 * 60 * 1000);

    const listing = await FoodListing.create({
      title,
      category,
      description: description || '',
      quantity: Number(quantity),
      remainingQuantity: Number(quantity),
      unit: unit || 'portions',
      preparedTime: preparedTime ? new Date(preparedTime) : new Date(),
      expiryTime: calculatedExpiry,
      storageInstructions: storageInstructions || 'Keep refrigerated or consume immediately',
      pickupLocation: {
        address: (parsedLocation && parsedLocation.address) || 'Vellore Center',
        city: (parsedLocation && parsedLocation.city) || 'Vellore',
        landmark: (parsedLocation && parsedLocation.landmark) || '',
        contactPhone,
        location: {
          type: 'Point',
          coordinates,
        },
      },
      images: finalImages,
      safetyConfirmation: parsedSafety || {
        hygienic: true,
        allergensChecked: true,
        accurate: true,
        notSpoiled: true,
      },
      status: 'available',
      donor: donorId,
    });

    const populatedListing = await FoodListing.findById(listing._id).populate(
      'donor',
      'name email phone organization'
    );

    // Real-time broadcast to all connected clients
    broadcastEvent('food:new', {
      listing: populatedListing,
      message: `New food donation available: ${listing.title} (${listing.quantity} ${listing.unit})`,
    });

    return successResponse(res, 201, 'Food donation created successfully.', {
      listing: populatedListing,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyDonations = async (req, res, next) => {
  try {
    const listings = await FoodListing.find({ donor: req.user._id })
      .sort({ createdAt: -1 })
      .populate('donor', 'name email phone');

    return successResponse(res, 200, 'Your donations retrieved.', {
      count: listings.length,
      listings,
    });
  } catch (error) {
    next(error);
  }
};

export const getFoodById = async (req, res, next) => {
  try {
    const listing = await FoodListing.findById(req.params.id).populate(
      'donor',
      'name email phone organization'
    );

    if (!listing) {
      return errorResponse(res, 404, 'Food listing not found.');
    }

    return successResponse(res, 200, 'Food listing details retrieved.', { listing });
  } catch (error) {
    next(error);
  }
};

export const searchFood = async (req, res, next) => {
  try {
    const {
      category,
      city,
      search,
      status = 'available',
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      order = 'desc',
    } = req.query;

    const query = {};

    // Filter by status (default 'available', exclude expired/cancelled)
    if (status === 'available') {
      query.status = 'available';
      query.expiryTime = { $gt: new Date() };
      query.remainingQuantity = { $gt: 0 };
    } else if (status !== 'all') {
      query.status = status;
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (city) {
      query['pickupLocation.city'] = new RegExp(city, 'i');
    }

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { 'pickupLocation.address': searchRegex },
        { 'pickupLocation.city': searchRegex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const sortOption = {};
    sortOption[sortBy] = order === 'asc' ? 1 : -1;

    const [listings, total] = await Promise.all([
      FoodListing.find(query)
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .populate('donor', 'name email phone organization'),
      FoodListing.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limitNum);

    return successResponse(
      res,
      200,
      'Food listings retrieved successfully.',
      { listings },
      {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
        hasMore: pageNum < totalPages,
      }
    );
  } catch (error) {
    next(error);
  }
};

export const getNearbyFood = async (req, res, next) => {
  try {
    const { longitude, latitude, maxDistanceKm = 10, category } = req.query;

    const lng = parseFloat(longitude);
    const lat = parseFloat(latitude);
    const radiusMeters = parseFloat(maxDistanceKm) * 1000;

    const matchQuery = {
      status: 'available',
      expiryTime: { $gt: new Date() },
      remainingQuantity: { $gt: 0 },
      'pickupLocation.location': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat],
          },
          $maxDistance: radiusMeters,
        },
      },
    };

    if (category && category !== 'All') {
      matchQuery.category = category;
    }

    const listings = await FoodListing.find(matchQuery)
      .populate('donor', 'name email phone organization')
      .limit(50);

    // Add calculated distance in km to each listing
    const listingsWithDistance = listings.map((item) => {
      const doc = item.toObject();
      if (
        doc.pickupLocation &&
        doc.pickupLocation.location &&
        doc.pickupLocation.location.coordinates
      ) {
        const itemLng = doc.pickupLocation.location.coordinates[0];
        const itemLat = doc.pickupLocation.location.coordinates[1];
        doc.distanceKm = calculateDistanceKm(lat, lng, itemLat, itemLng);
      }
      return doc;
    });

    return successResponse(res, 200, 'Nearby food listings retrieved.', {
      count: listingsWithDistance.length,
      listings: listingsWithDistance,
    });
  } catch (error) {
    next(error);
  }
};

export const updateFood = async (req, res, next) => {
  try {
    const listing = await FoodListing.findById(req.params.id);
    if (!listing) {
      return errorResponse(res, 404, 'Food listing not found.');
    }

    // Ownership check
    if (listing.donor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return errorResponse(res, 403, 'You are not authorized to update this food listing.');
    }

    const allowedUpdates = [
      'title',
      'category',
      'description',
      'quantity',
      'remainingQuantity',
      'unit',
      'expiryTime',
      'storageInstructions',
      'pickupLocation',
      'status',
      'safetyConfirmation',
    ];

    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        listing[field] = req.body[field];
      }
    });

    // Check if new images were uploaded
    const uploadedImages = await formatUploadedImages(req);
    if (uploadedImages.length > 0) {
      listing.images.push(...uploadedImages);
    }

    await listing.save();

    const updated = await FoodListing.findById(listing._id).populate(
      'donor',
      'name email phone organization'
    );

    return successResponse(res, 200, 'Food listing updated successfully.', { listing: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteFood = async (req, res, next) => {
  try {
    const listing = await FoodListing.findById(req.params.id);
    if (!listing) {
      return errorResponse(res, 404, 'Food listing not found.');
    }

    // Ownership check
    if (listing.donor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return errorResponse(res, 403, 'You are not authorized to delete this food listing.');
    }

    // Check for active claims
    const activeClaim = await Claim.findOne({
      foodListing: listing._id,
      status: { $in: ['reserved', 'verified'] },
    });

    if (activeClaim) {
      return errorResponse(
        res,
        400,
        'Cannot remove food listing with an active reservation. Please resolve or cancel existing claims first.'
      );
    }

    listing.status = 'cancelled';
    await listing.save();

    return successResponse(res, 200, 'Food listing removed / cancelled successfully.');
  } catch (error) {
    next(error);
  }
};
