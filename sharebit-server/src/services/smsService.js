import twilio from 'twilio';
import logger from '../utils/logger.js';
import { emitToRoom } from './socketService.js';

let twilioClient = null;

const getTwilioClient = () => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (accountSid && authToken && !accountSid.startsWith('YOUR_')) {
    if (!twilioClient) {
      try {
        twilioClient = twilio(accountSid, authToken);
        logger.info('📱 [Twilio SMS] Twilio client initialized successfully.');
      } catch (err) {
        logger.error(`[Twilio SMS] Failed to initialize Twilio client: ${err.message}`);
        return null;
      }
    }
    return twilioClient;
  }
  return null;
};

/**
 * Normalizes phone numbers to standard E.164 format
 * If user enters 10 digits (e.g. 9876543210), formats to +919876543210 (default India)
 */
export const formatPhoneNumber = (phone) => {
  if (!phone) return '';
  const cleaned = String(phone).replace(/[\s()-]/g, '');

  if (cleaned.startsWith('+')) {
    return cleaned;
  }

  // Handle leading 0
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    return `+91${cleaned.substring(1)}`;
  }

  // Standard 10 digit Indian number
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }

  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
};

/**
 * Sends a real-time SMS to the destination phone number using Twilio.
 */
export const sendSms = async ({ to, message, plainOtp = null }) => {
  const formattedPhone = formatPhoneNumber(to);
  const client = getTwilioClient();
  const twilioNumber = process.env.TWILIO_PHONE_NUMBER;

  logger.info(`📱 [SMS Service] Dispatching SMS to ${formattedPhone}...`);

  // Broadcast real-time event to socket listeners (if listening)
  emitToRoom('broadcast:notifications', 'sms:dispatched', {
    phone: formattedPhone,
    message,
    timestamp: new Date().toISOString(),
  });

  if (client && twilioNumber) {
    try {
      const response = await client.messages.create({
        body: message,
        from: twilioNumber,
        to: formattedPhone,
      });

      logger.info(`✅ [Twilio SMS] SMS delivered to ${formattedPhone}. SID: ${response.sid}`);
      return {
        success: true,
        sent: true,
        provider: 'twilio',
        sid: response.sid,
        formattedPhone,
      };
    } catch (err) {
      logger.error(`❌ [Twilio SMS Error] Failed to send SMS via Twilio: ${err.message}`);
      return {
        success: true,
        sent: false,
        provider: 'twilio',
        error: err.message,
        formattedPhone,
        plainOtp,
      };
    }
  }

  // If Twilio is not configured yet in .env, log a high-visibility message
  logger.warn('═══════════════════════════════════════════════════════════════════');
  logger.warn(`⚠️ [SMS Service] Twilio credentials not configured in .env!`);
  logger.warn(`📱 Recipient Phone: ${formattedPhone}`);
  logger.warn(`💬 Message Body:   ${message}`);
  if (plainOtp) {
    logger.warn(`🔑 Verification OTP: >>> ${plainOtp} <<<`);
  }
  logger.warn(`💡 To send real SMS to mobile, set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER in sharebit-server/.env`);
  logger.warn('═══════════════════════════════════════════════════════════════════');

  return {
    success: true,
    sent: false,
    provider: 'simulated_logger',
    formattedPhone,
    plainOtp,
    note: 'Twilio credentials not configured in .env yet. Logged to console.',
  };
};

export default {
  formatPhoneNumber,
  sendSms,
};
