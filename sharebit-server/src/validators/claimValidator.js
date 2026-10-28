import { body, param } from 'express-validator';
import { validate } from './validate.js';

export const createClaimValidator = [
  body('foodListingId')
    .notEmpty()
    .withMessage('foodListingId is required')
    .isMongoId()
    .withMessage('Invalid food listing ID'),
  body('quantity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Quantity claimed must be at least 1')
    .toInt(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
  validate,
];

export const cancelClaimValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid claim ID'),
  body('cancellationReason')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Cancellation reason cannot exceed 300 characters'),
  validate,
];

export const otpVerifyValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid claim ID'),
  body('otp')
    .notEmpty()
    .withMessage('OTP is required')
    .isString()
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('OTP must be a 6-digit number'),
  validate,
];
