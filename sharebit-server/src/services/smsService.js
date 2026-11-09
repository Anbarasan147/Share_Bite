import twilio from 'twilio';
import logger from '../utils/logger.js';
import { emitToRoom } from './socketService.js';

let twilioClient = null;

export const getTwilioClient = () => {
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

  // 1. Try Twilio WhatsApp dispatch (Direct to WhatsApp)
  const twilioWhatsAppFrom = process.env.TWILIO_WHATSAPP_NUMBER || '+17372508034';
  if (client) {
    const formattedFrom = twilioWhatsAppFrom.startsWith('whatsapp:')
      ? twilioWhatsAppFrom
      : `whatsapp:${twilioWhatsAppFrom}`;
    const formattedTo = `whatsapp:${formattedPhone}`;

    try {
      logger.info(`💬 [Twilio WhatsApp] Sending OTP to ${formattedTo} from ${formattedFrom}...`);
      const payload = {
        from: formattedFrom,
        to: formattedTo,
      };

      const contentSid = process.env.TWILIO_CONTENT_SID;
      try {
        const waResponse = await client.messages.create({
          ...payload,
          body: `🌟 *ShareBite Volunteer Verification*\n\nYour 6-digit verification code is:\n\n👉 *${plainOtp || '------'}*\n\nValid for 10 minutes. Please enter this code in the app to complete your volunteer registration.\n\nDo not share this code with anyone.`,
        });

        logger.info(`✅ [Twilio WhatsApp] OTP successfully delivered to WhatsApp: ${formattedPhone}. SID: ${waResponse.sid}`);
        return {
          success: true,
          sent: true,
          provider: 'twilio_whatsapp',
          sid: waResponse.sid,
          formattedPhone,
        };
      } catch (bodyErr) {
        if (contentSid) {
          logger.info(`💬 [Twilio WhatsApp] Body delivery returned notice, trying Content Template ${contentSid}...`);
          const waTplResponse = await client.messages.create({
            ...payload,
            contentSid: contentSid,
            contentVariables: JSON.stringify({ '1': String(plainOtp || '') }),
          });

          logger.info(`✅ [Twilio WhatsApp Template] Message delivered via template to: ${formattedPhone}. SID: ${waTplResponse.sid}`);
          return {
            success: true,
            sent: true,
            provider: 'twilio_whatsapp_template',
            sid: waTplResponse.sid,
            formattedPhone,
          };
        }
        throw bodyErr;
      }
    } catch (waErr) {
      logger.warn(`⚠️ [Twilio WhatsApp Notice] ${waErr.message}. Attempting SMS/Gateways...`);
    }
  }

  // 2. Regular Twilio SMS fallback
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
      if (err.code === 572006 || String(err.message).includes('predefined SMS templates')) {
        logger.info(`💬 [Twilio SMS Trial] Retrying with predefined template...`);
        try {
          const tplResponse = await client.messages.create({
            body: process.env.TWILIO_SMS_TEMPLATE || 'sms_appointment_reminders',
            from: twilioNumber,
            to: formattedPhone,
          });
          logger.info(`✅ [Twilio SMS Trial Template] SMS delivered to ${formattedPhone}. SID: ${tplResponse.sid}`);
          return {
            success: true,
            sent: true,
            provider: 'twilio_trial_template',
            sid: tplResponse.sid,
            formattedPhone,
          };
        } catch (tplErr) {
          logger.error(`❌ [Twilio SMS Template Error] ${tplErr.message}`);
        }
      }
      logger.error(`❌ [Twilio SMS Error] Failed to send SMS via Twilio: ${err.message}`);
    }
  }

  // Check Fast2SMS (Direct SMS to Indian mobile numbers)
  const fast2SmsKey = process.env.FAST2SMS_API_KEY;
  const fast2SmsOtpId = process.env.FAST2SMS_OTP_ID;

  if (fast2SmsKey && plainOtp) {
    const rawNumber = formattedPhone.replace('+91', '').replace('+', '');

    // 1. If an OTP ID / template was generated from Fast2SMS Smart OTP panel:
    if (fast2SmsOtpId) {
      try {
        const resp = await fetch('https://www.fast2sms.com/dev/otp/send', {
          method: 'POST',
          headers: {
            authorization: fast2SmsKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            mobile: rawNumber,
            otp_id: fast2SmsOtpId,
            variables_values: plainOtp,
            otp_length: 6,
            otp_expiry: 10,
          }),
        });
        const json = await resp.json();
        if (json && (json.return || json.status_code === 200)) {
          logger.info(`✅ [Fast2SMS Smart OTP] SMS successfully dispatched to mobile: ${formattedPhone}`);
          return {
            success: true,
            sent: true,
            provider: 'fast2sms_smart_otp',
            formattedPhone,
          };
        } else {
          logger.warn(`[Fast2SMS Smart OTP notice] ${json ? json.message : 'Unknown response'}`);
        }
      } catch (err) {
        logger.error(`[Fast2SMS Smart OTP Network Error] ${err.message}`);
      }
    }

    // 2. Fallback to /dev/bulkV2 with route 'otp'
    try {
      const resp = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: fast2SmsKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: plainOtp,
          numbers: rawNumber,
        }),
      });
      const json = await resp.json();
      if (json && json.return) {
        logger.info(`✅ [Fast2SMS] SMS successfully sent to mobile: ${formattedPhone}`);
        return {
          success: true,
          sent: true,
          provider: 'fast2sms',
          formattedPhone,
        };
      } else {
        logger.error(`[Fast2SMS Error] ${json ? json.message : 'Unknown response'}`);
      }
    } catch (err) {
      logger.error(`[Fast2SMS Network Error] ${err.message}`);
    }
  }

  // If SMS provider is not configured yet in .env, log a high-visibility message
  logger.warn('═══════════════════════════════════════════════════════════════════');
  logger.warn(`⚠️ [SMS Service] SMS credentials not configured in .env!`);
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
