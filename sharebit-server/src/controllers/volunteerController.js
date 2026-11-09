import Volunteer from '../models/Volunteer.js';
import OtpVerification from '../models/OtpVerification.js';
import { createPhoneOtp, verifyPhoneOtp } from '../services/otpService.js';
import { formatPhoneNumber } from '../services/smsService.js';
import logger from '../utils/logger.js';

/**
 * @desc    Request a real-time mobile OTP via Twilio SMS
 * @route   POST /api/volunteer/otp/send
 * @access  Public
 */
export const requestVolunteerOtp = async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required.',
      });
    }

    const cleaned = String(phone).replace(/[\s()-]/g, '');
    if (!/^(?:[6-9]\d{9}|\+[1-9]\d{7,14})$/.test(cleaned)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit mobile number or international phone with country code (e.g. +919876543210).',
      });
    }

    const result = await createPhoneOtp({
      phone: cleaned,
      purpose: 'volunteer',
    });

    const isDev = process.env.NODE_ENV !== 'production';

    res.status(200).json({
      success: true,
      message: result.sent
        ? `A 6-digit verification OTP has been sent via SMS to ${result.formattedPhone}.`
        : `OTP generated for ${result.formattedPhone}. ${isDev ? 'Dev mode: code shown below.' : 'Check server logs.'}`,
      data: {
        phone: result.formattedPhone,
        expiresAt: result.expiresAt,
        sent: result.sent,
        // Expose OTP directly in development so it can be shown in the UI
        ...(isDev && result.plainOtp && { devOtp: result.plainOtp }),
      },
    });
  } catch (err) {
    logger.error(`Error requesting volunteer OTP: ${err.message}`);
    next(err);
  }
};

/**
 * @desc    Verify mobile OTP
 * @route   POST /api/volunteer/otp/verify
 * @access  Public
 */
export const verifyVolunteerOtpController = async (req, res, next) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Both phone number and 6-digit OTP code are required.',
      });
    }

    const result = await verifyPhoneOtp({
      phone,
      plainOtp: otp,
      purpose: 'volunteer',
    });

    if (!result.success) {
      return res.status(result.status || 400).json({
        success: false,
        message: result.message,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Mobile number verified successfully!',
      data: {
        phone: result.formattedPhone,
        verifiedAt: result.verifiedAt,
      },
    });
  } catch (err) {
    logger.error(`Error verifying volunteer OTP: ${err.message}`);
    next(err);
  }
};

/**
 * @desc    Submit volunteer registration (persisted in MongoDB)
 * @route   POST /api/volunteer/register
 * @access  Public (requires prior phone verification)
 */
export const registerVolunteer = async (req, res, next) => {
  try {
    const { name, email, phone, location, role, availability, reason } = req.body;

    if (!name || !email || !phone || !location) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, phone number, and location.',
      });
    }

    const formattedPhone = formatPhoneNumber(phone);

    // Verify that this phone was successfully verified
    const verifiedRecord = await OtpVerification.findOne({
      phone: formattedPhone,
      purpose: 'volunteer',
      isVerified: true,
    }).sort({ verifiedAt: -1 });

    if (!verifiedRecord) {
      return res.status(400).json({
        success: false,
        message: 'Phone number has not been verified. Please verify your phone number via OTP first.',
      });
    }

    const volunteer = await Volunteer.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: formattedPhone,
      location: location.trim(),
      role: role || 'Food Pickup & Delivery',
      availability: availability || 'Flexible / On-call',
      reason: reason ? reason.trim() : '',
      isPhoneVerified: true,
      verifiedAt: verifiedRecord.verifiedAt || new Date(),
    });

    logger.info(`✨ [Volunteer] New volunteer registered: ${volunteer.name} (${volunteer.phone})`);

    res.status(201).json({
      success: true,
      message: 'Volunteer application submitted successfully! Welcome to the ShareBite team.',
      data: {
        volunteer,
      },
    });
  } catch (err) {
    logger.error(`Error registering volunteer: ${err.message}`);
    next(err);
  }
};

/**
 * @desc    Get all volunteers / count
 * @route   GET /api/volunteer
 * @access  Public
 */
export const getVolunteers = async (req, res, next) => {
  try {
    const count = await Volunteer.countDocuments();
    const volunteers = await Volunteer.find().sort({ createdAt: -1 }).limit(20);

    res.status(200).json({
      success: true,
      data: {
        total: count,
        volunteers,
      },
    });
  } catch (err) {
    next(err);
  }
};
