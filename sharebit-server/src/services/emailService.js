import nodemailer from 'nodemailer';
import logger from '../utils/logger.js';

let transporter = null;

export const initEmailService = () => {
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    logger.info('[Email] SMTP Transporter initialized');
  } else {
    logger.info('[Email] SMTP not configured; notifications will be logged to console in dev mode');
  }
};

export const sendEmail = async ({ to, subject, html, text }) => {
  if (!transporter) {
    logger.info(`[Email Simulated] To: ${to} | Subject: "${subject}"`);
    return { success: true, simulated: true };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"ShareBite" <noreply@sharebite.org>',
      to,
      subject,
      text,
      html,
    });
    logger.info(`[Email Sent] Message ID: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error(`[Email Error] Failed to send email to ${to}: ${error.message}`);
    return { success: false, error: error.message };
  }
};
