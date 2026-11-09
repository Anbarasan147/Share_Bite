import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import OtpVerification from '../models/OtpVerification.js';
import { emitToRoom } from './socketService.js';
import { sendEmail } from './emailService.js';
import { sendSms, formatPhoneNumber, getTwilioClient } from './smsService.js';
import logger from '../utils/logger.js';

export const generateSecureOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

export const createClaimOtp = async ({ claim, recipient, donor }) => {
  const plainOtp = generateSecureOtp();
  const salt = await bcrypt.genSalt(10);
  const hashedOtp = await bcrypt.hash(plainOtp, salt);

  const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10);
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);
  const maxAttempts = parseInt(process.env.OTP_MAX_ATTEMPTS || '5', 10);

  // Invalidate any existing active OTPs for this claim
  await OtpVerification.deleteMany({ claim: claim._id, isVerified: false });

  // Create new OTP record
  const otpRecord = await OtpVerification.create({
    claim: claim._id,
    recipient: recipient._id,
    donor: donor._id,
    purpose: 'claim',
    hashedOtp,
    attempts: 0,
    maxAttempts,
    expiresAt,
    isVerified: false,
  });

  // Real-time broadcast to room for this claim and for recipient
  emitToRoom(`claim:${claim._id}`, 'otp:generated', {
    claimId: claim._id,
    expiresAt,
    recipientEmail: recipient.email,
  });

  emitToRoom(`user:${recipient._id}`, 'otp:received', {
    claimId: claim._id,
    otp: plainOtp,
    expiresAt,
    message: `Your ShareBite collection verification OTP is: ${plainOtp}`,
  });

  // Send simulated/real email
  if (recipient.email) {
    await sendEmail({
      to: recipient.email,
      subject: 'Your ShareBite Pickup Verification OTP',
      text: `Your ShareBite collection code is: ${plainOtp}. Valid for ${expiryMinutes} minutes. Present this to the donor during pickup.`,
      html: `
        <div style="font-family: sans-serif; padding: 20px; color: #1f2937;">
          <h2 style="color: #059669;">ShareBite Food Collection Code</h2>
          <p>Hello ${recipient.name || 'Valued Member'},</p>
          <p>Please share this 6-digit verification code with the donor when picking up your food donation:</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #10b981; margin: 20px 0; padding: 12px; background: #ecfdf5; border-radius: 8px; text-align: center;">
            ${plainOtp}
          </div>
          <p>This code expires in <strong>${expiryMinutes} minutes</strong>.</p>
        </div>
      `,
    });
  }

  // Dispatch real-time SMS if phone is available
  if (recipient.phone) {
    await sendSms({
      to: recipient.phone,
      message: `[ShareBite] Your food collection OTP is ${plainOtp}. Present this code during pickup. Valid for ${expiryMinutes} mins.`,
      plainOtp,
    });
  }

  logger.info(`[OTP Service] OTP generated for Claim ${claim._id}. Plain OTP: ${plainOtp} (Expires in ${expiryMinutes}m)`);

  return {
    otpRecord,
    plainOtp,
    expiresAt,
  };
};

export const verifyClaimOtp = async ({ claimId, plainOtp }) => {
  const otpRecord = await OtpVerification.findOne({
    claim: claimId,
    isVerified: false,
  }).sort({ createdAt: -1 });

  if (!otpRecord) {
    return {
      success: false,
      status: 404,
      message: 'No active OTP request found for this claim. Please request a new OTP.',
    };
  }

  // Check if expired
  if (new Date() > otpRecord.expiresAt) {
    return {
      success: false,
      status: 400,
      message: 'The OTP has expired. Please request a new one.',
    };
  }

  // Check attempt limit
  if (otpRecord.attempts >= otpRecord.maxAttempts) {
    return {
      success: false,
      status: 429,
      message: 'Maximum OTP verification attempts exceeded. Please request a new OTP.',
    };
  }

  // Verify code
  const isMatch = await otpRecord.verifyOtp(plainOtp);
  if (!isMatch) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    const remaining = otpRecord.maxAttempts - otpRecord.attempts;
    return {
      success: false,
      status: 400,
      message: `Invalid OTP code. ${remaining} attempt(s) remaining.`,
    };
  }

  // Successfully verified!
  otpRecord.isVerified = true;
  otpRecord.verifiedAt = new Date();
  await otpRecord.save();

  return {
    success: true,
    otpRecord,
  };
};

/**
 * Creates and dispatches a real-time mobile OTP via Twilio SMS
 */
export const createPhoneOtp = async ({ phone, purpose = 'volunteer' }) => {
  const formattedPhone = formatPhoneNumber(phone);
  const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10);
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);
  const maxAttempts = parseInt(process.env.OTP_MAX_ATTEMPTS || '5', 10);

  // 1. Try Twilio Verify V2 (Official High-Deliverability SMS OTP)
  const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
  const client = getTwilioClient();

  if (client && verifyServiceSid) {
    try {
      logger.info(`📱 [Twilio Verify V2] Dispatching real carrier SMS code to ${formattedPhone}...`);
      const verification = await client.verify.v2.services(verifyServiceSid)
        .verifications
        .create({ to: formattedPhone, channel: 'sms' });

      logger.info(`✅ [Twilio Verify V2] Real SMS dispatched! Status: ${verification.status}, SID: ${verification.sid}`);

      await OtpVerification.deleteMany({ phone: formattedPhone, purpose, isVerified: false });
      await OtpVerification.create({
        phone: formattedPhone,
        purpose,
        hashedOtp: 'twilio_verify_v2',
        attempts: 0,
        maxAttempts,
        expiresAt,
        isVerified: false,
      });

      return {
        success: true,
        expiresAt,
        formattedPhone,
        sent: true,
        provider: 'twilio_verify_v2',
      };
    } catch (err) {
      // Network/DNS error — skip Twilio entirely and fall through to local OTP
      const isNetworkErr = err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT' || (err.cause && ['ENOTFOUND','ECONNREFUSED','ETIMEDOUT'].includes(err.cause.code));
      if (isNetworkErr) {
        logger.warn(`[Twilio Verify] Network unavailable (${err.cause?.code || err.code}). Generating local OTP...`);
      } else {
        logger.warn(`[Twilio Verify Notice] ${err.message}. Trying standard dispatch...`);
      }
    }
  }

  // 2. Standard Fallback with local crypto generator
  const plainOtp = generateSecureOtp();
  const salt = await bcrypt.genSalt(10);
  const hashedOtp = await bcrypt.hash(plainOtp, salt);

  // Invalidate prior unverified OTPs for this phone & purpose
  await OtpVerification.deleteMany({ phone: formattedPhone, purpose, isVerified: false });

  const otpRecord = await OtpVerification.create({
    phone: formattedPhone,
    purpose,
    hashedOtp,
    attempts: 0,
    maxAttempts,
    expiresAt,
    isVerified: false,
  });

  const smsResult = await sendSms({
    to: formattedPhone,
    message: `[ShareBite] Your ${purpose} verification code is ${plainOtp}. Valid for ${expiryMinutes} minutes. Do not share this with anyone.`,
    plainOtp,
  });

  logger.info(`[Phone OTP] Generated OTP for ${formattedPhone} (${purpose}). Sent: ${smsResult.sent}`);

  return {
    success: true,
    expiresAt,
    formattedPhone,
    sent: smsResult.sent,
    provider: smsResult.provider,
    // Return plainOtp when SMS couldn't be delivered (dev/offline mode)
    plainOtp: smsResult.sent ? null : plainOtp,
  };
};

/**
 * Verifies a 6-digit phone OTP for mobile verification
 */
export const verifyPhoneOtp = async ({ phone, plainOtp, purpose = 'volunteer' }) => {
  const formattedPhone = formatPhoneNumber(phone);

  const otpRecord = await OtpVerification.findOne({
    phone: formattedPhone,
    purpose,
    isVerified: false,
  }).sort({ createdAt: -1 });

  if (!otpRecord) {
    return {
      success: false,
      status: 404,
      message: 'No active OTP request found for this phone number. Please request an OTP first.',
    };
  }

  if (new Date() > otpRecord.expiresAt) {
    return {
      success: false,
      status: 400,
      message: 'The OTP has expired. Please request a new one.',
    };
  }

  if (otpRecord.attempts >= otpRecord.maxAttempts) {
    return {
      success: false,
      status: 429,
      message: 'Maximum OTP verification attempts exceeded. Please request a new code.',
    };
  }

  // Handle Twilio Verify V2 verification
  const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
  const client = getTwilioClient();
  if (client && verifyServiceSid && otpRecord.hashedOtp === 'twilio_verify_v2') {
    try {
      logger.info(`🔍 [Twilio Verify V2] Checking code ${plainOtp} for ${formattedPhone}...`);
      const check = await client.verify.v2.services(verifyServiceSid)
        .verificationChecks
        .create({ to: formattedPhone, code: String(plainOtp).trim() });

      logger.info(`🔍 [Twilio Verify V2] Result: status=${check.status}, valid=${check.valid}`);
      if (check.status === 'approved' && check.valid === true) {
        otpRecord.isVerified = true;
        otpRecord.verifiedAt = new Date();
        await otpRecord.save();

        return {
          success: true,
          formattedPhone,
          verifiedAt: otpRecord.verifiedAt,
        };
      } else {
        otpRecord.attempts += 1;
        await otpRecord.save();
        const remaining = otpRecord.maxAttempts - otpRecord.attempts;
        return {
          success: false,
          status: 400,
          message: `Incorrect verification code. ${remaining} attempt(s) remaining.`,
        };
      }
    } catch (err) {
      logger.error(`❌ [Twilio Verify V2 Check Error] ${err.message}`);
      return {
        success: false,
        status: 400,
        message: err.message || 'Verification check failed.',
      };
    }
  }

  // Standard hashed check
  const isMatch = await otpRecord.verifyOtp(plainOtp);
  if (!isMatch) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    const remaining = otpRecord.maxAttempts - otpRecord.attempts;
    return {
      success: false,
      status: 400,
      message: `Incorrect verification code. ${remaining} attempt(s) remaining.`,
    };
  }

  otpRecord.isVerified = true;
  otpRecord.verifiedAt = new Date();
  await otpRecord.save();

  return {
    success: true,
    formattedPhone,
    verifiedAt: otpRecord.verifiedAt,
  };
};

