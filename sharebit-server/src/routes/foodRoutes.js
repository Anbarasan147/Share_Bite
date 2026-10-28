import { Router } from 'express';
import {
  createFood,
  getMyDonations,
  getFoodById,
  searchFood,
  getNearbyFood,
  updateFood,
  deleteFood,
} from '../controllers/foodController.js';
import {
  createFoodValidator,
  updateFoodValidator,
  nearbyFoodValidator,
} from '../validators/foodValidator.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

// Public routes
router.get('/', searchFood);
router.get('/nearby', nearbyFoodValidator, getNearbyFood);

// Food donation creation (supports logged-in users and guest donors)
router.post('/', optionalAuth, upload.array('images', 5), createFoodValidator, createFood);

// Protected routes (require login)
router.get('/mine', protect, getMyDonations);
router.get('/:id', getFoodById);
router.patch('/:id', protect, upload.array('images', 5), updateFoodValidator, updateFood);
router.delete('/:id', protect, deleteFood);

export default router;
