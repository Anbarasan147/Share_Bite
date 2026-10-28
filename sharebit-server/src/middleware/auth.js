import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { errorResponse } from '../utils/apiResponse.js';

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return errorResponse(res, 401, 'Authentication token required. Please log in.');
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'sharebit_dev_fallback_secret'
    );

    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return errorResponse(res, 401, 'The user belonging to this token no longer exists.');
    }

    if (!currentUser.isActive) {
      return errorResponse(res, 403, 'Your account has been deactivated.');
    }

    req.user = currentUser;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, 401, 'Your session has expired. Please log in again.');
    }
    return errorResponse(res, 401, 'Invalid authentication token.');
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return errorResponse(
        res,
        403,
        `User role '${req.user ? req.user.role : 'anonymous'}' is not authorized to access this route.`
      );
    }
    next();
  };
};

// Optional auth: populate req.user if token is present, but don't fail if absent
export const optionalAuth = async (req, res, next) => {
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'sharebit_dev_fallback_secret'
    );
    const currentUser = await User.findById(decoded.id);
    if (currentUser && currentUser.isActive) {
      req.user = currentUser;
    }
  } catch (err) {
    // Ignore invalid optional tokens
  }
  next();
};
