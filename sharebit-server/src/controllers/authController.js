import User from '../models/User.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, organization, address, location } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return errorResponse(res, 409, 'An account with this email address already exists.');
    }

    const userData = {
      name,
      email,
      password,
      role: role || 'claimant',
      phone: phone || '',
      organization: organization || '',
      address: address || {},
    };

    if (location && Array.isArray(location.coordinates)) {
      userData.location = {
        type: 'Point',
        coordinates: location.coordinates,
      };
    }

    const user = await User.create(userData);
    const token = user.generateAuthToken();

    return successResponse(
      res,
      201,
      'User registered successfully.',
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          organization: user.organization,
          location: user.location,
        },
        token,
      }
    );
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return errorResponse(res, 401, 'Invalid email or password.');
    }

    if (!user.isActive) {
      return errorResponse(res, 403, 'Your account has been deactivated. Please contact support.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return errorResponse(res, 401, 'Invalid email or password.');
    }

    const token = user.generateAuthToken();

    return successResponse(
      res,
      200,
      'Login successful.',
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          organization: user.organization,
          location: user.location,
        },
        token,
      }
    );
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return errorResponse(res, 404, 'User profile not found.');
    }

    return successResponse(res, 200, 'User profile retrieved.', { user });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    // For JWT, clear any cookie if present and instruct client to discard token
    res.clearCookie('token');
    return successResponse(res, 200, 'User logged out successfully.');
  } catch (error) {
    next(error);
  }
};
