import ContactMessage from '../models/ContactMessage.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { sendEmail } from '../services/emailService.js';

export const submitContact = async (req, res, next) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    // Spam protection: check if same email submitted recently (e.g., within last 60 seconds)
    const recentMessage = await ContactMessage.findOne({
      email,
      createdAt: { $gt: new Date(Date.now() - 60 * 1000) },
    });

    if (recentMessage) {
      return errorResponse(
        res,
        429,
        'You have already submitted a message moments ago. Please wait a minute before submitting another.'
      );
    }

    const contactDoc = await ContactMessage.create({
      name,
      email,
      phone: phone || '',
      subject,
      message,
      ipAddress: req.ip || req.headers['x-forwarded-for'] || '',
      userAgent: req.headers['user-agent'] || '',
      status: 'new',
    });

    // Send confirmation email
    await sendEmail({
      to: email,
      subject: `ShareBite Support: We received your message regarding "${subject}"`,
      text: `Hello ${name},\n\nThank you for reaching out to ShareBite. We have received your message regarding "${subject}" and our team will get back to you shortly.\n\nWarm regards,\nShareBite Team`,
    });

    return successResponse(
      res,
      201,
      'Thank you! Your message has been received. Our team will get back to you shortly.',
      {
        messageId: contactDoc._id,
        name: contactDoc.name,
        subject: contactDoc.subject,
      }
    );
  } catch (error) {
    next(error);
  }
};

export const getContactMessages = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [messages, total] = await Promise.all([
      ContactMessage.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      ContactMessage.countDocuments(query),
    ]);

    return successResponse(
      res,
      200,
      'Contact messages retrieved.',
      { messages },
      {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      }
    );
  } catch (error) {
    next(error);
  }
};
