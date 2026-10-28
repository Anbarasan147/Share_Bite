import mongoose from 'mongoose';

const volunteerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    role: {
      type: String,
      required: [true, 'Preferred role is required'],
      enum: ['Food Pickup & Delivery', 'Community Kitchen Helper', 'Quality Check & Packaging', 'Event Coordinator', 'General Volunteer'],
      default: 'Food Pickup & Delivery',
    },
    availability: {
      type: String,
      required: [true, 'Availability is required'],
      enum: ['Weekdays', 'Weekends', 'Evenings', 'Flexible / On-call', 'Full-time volunteer'],
      default: 'Flexible / On-call',
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [1000, 'Reason cannot exceed 1000 characters'],
    },
    isPhoneVerified: {
      type: Boolean,
      default: true,
    },
    verifiedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const Volunteer = mongoose.model('Volunteer', volunteerSchema);
export default Volunteer;
