import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const otpVerificationSchema = new mongoose.Schema(
  {
    claim: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Claim',
      required: false,
      index: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    phone: {
      type: String,
      trim: true,
      index: true,
      default: null,
    },
    purpose: {
      type: String,
      enum: ['volunteer', 'claim', 'login', 'general'],
      default: 'volunteer',
    },
    hashedOtp: {
      type: String,
      required: [true, 'Hashed OTP is required'],
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 5,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: '1h' }, // Automatic TTL cleanup after 1 hour past expiration
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

otpVerificationSchema.methods.verifyOtp = async function (plainOtp) {
  return bcrypt.compare(String(plainOtp), this.hashedOtp);
};

const OtpVerification = mongoose.model('OtpVerification', otpVerificationSchema);
export default OtpVerification;
