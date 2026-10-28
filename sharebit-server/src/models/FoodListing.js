import mongoose from 'mongoose';

const foodListingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Food title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['Meals', 'Rice', 'Snacks', 'Produce', 'Bakery', 'Dairy', 'Beverages', 'Other'],
      default: 'Meals',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    remainingQuantity: {
      type: Number,
      default: function () {
        return this.quantity;
      },
      min: [0, 'Remaining quantity cannot be negative'],
    },
    unit: {
      type: String,
      default: 'portions',
      enum: ['portions', 'meals', 'kg', 'boxes', 'packets', 'items'],
    },
    preparedTime: {
      type: Date,
      default: Date.now,
    },
    expiryTime: {
      type: Date,
      required: [true, 'Expiry date/time is required'],
    },
    storageInstructions: {
      type: String,
      trim: true,
      maxlength: [300, 'Storage instructions cannot exceed 300 characters'],
      default: 'Keep refrigerated or consume immediately',
    },
    pickupLocation: {
      address: {
        type: String,
        required: [true, 'Pickup address is required'],
        trim: true,
      },
      city: {
        type: String,
        required: [true, 'City is required'],
        trim: true,
        default: 'Vellore',
      },
      landmark: {
        type: String,
        trim: true,
        default: '',
      },
      contactPhone: {
        type: String,
        trim: true,
        default: '',
      },
      location: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point',
        },
        coordinates: {
          type: [Number], // [longitude, latitude]
          required: true,
          default: [79.1325, 12.9165],
        },
      },
    },
    images: [
      {
        url: { type: String, required: true },
        originalName: { type: String, default: '' },
        size: { type: Number, default: 0 },
        mimeType: { type: String, default: 'image/jpeg' },
      },
    ],
    safetyConfirmation: {
      hygienic: { type: Boolean, default: true },
      allergensChecked: { type: Boolean, default: true },
      accurate: { type: Boolean, default: true },
      notSpoiled: { type: Boolean, default: true },
    },
    status: {
      type: String,
      enum: ['available', 'reserved', 'claimed', 'expired', 'cancelled'],
      default: 'available',
      index: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Donor is required'],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
foodListingSchema.index({ 'pickupLocation.location': '2dsphere' });
foodListingSchema.index({ status: 1, expiryTime: 1 });
foodListingSchema.index({ category: 1, status: 1 });
foodListingSchema.index({ createdAt: -1 });

// Helper to check whether listing has expired
foodListingSchema.methods.isExpired = function () {
  return new Date() > this.expiryTime;
};

const FoodListing = mongoose.model('FoodListing', foodListingSchema);
export default FoodListing;
