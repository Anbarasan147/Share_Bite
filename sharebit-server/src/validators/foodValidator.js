import { body, query, param } from 'express-validator';
import { validate } from './validate.js';

export const createFoodValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Food title is required')
    .isLength({ max: 120 })
    .withMessage('Title cannot exceed 120 characters'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required')
    .isIn(['Meals', 'Rice', 'Snacks', 'Produce', 'Bakery', 'Dairy', 'Beverages', 'Other'])
    .withMessage('Invalid food category'),
  body('quantity')
    .notEmpty()
    .withMessage('Quantity is required')
    .isInt({ min: 1 })
    .withMessage('Quantity must be an integer of at least 1')
    .toInt(),
  body('unit')
    .optional()
    .isIn(['portions', 'meals', 'kg', 'boxes', 'packets', 'items'])
    .withMessage('Invalid unit of measurement'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('storageInstructions')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Storage instructions cannot exceed 300 characters'),
  body('expiryTime')
    .optional()
    .isISO8601()
    .withMessage('Expiry time must be a valid ISO 8601 date format'),
  body('pickupLocation.address')
    .optional()
    .trim(),
  body('pickupLocation.city')
    .optional()
    .trim(),
  validate,
];

export const updateFoodValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid food listing ID'),
  body('title')
    .optional()
    .trim()
    .isLength({ max: 120 }),
  body('category')
    .optional()
    .isIn(['Meals', 'Rice', 'Snacks', 'Produce', 'Bakery', 'Dairy', 'Beverages', 'Other']),
  body('quantity')
    .optional()
    .isInt({ min: 0 })
    .toInt(),
  body('status')
    .optional()
    .isIn(['available', 'reserved', 'claimed', 'expired', 'cancelled']),
  validate,
];

export const nearbyFoodValidator = [
  query('longitude')
    .notEmpty()
    .withMessage('Longitude is required')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180')
    .toFloat(),
  query('latitude')
    .notEmpty()
    .withMessage('Latitude is required')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90')
    .toFloat(),
  query('maxDistanceKm')
    .optional()
    .isFloat({ min: 0.1, max: 200 })
    .withMessage('maxDistanceKm must be between 0.1 and 200 km')
    .toFloat(),
  validate,
];
