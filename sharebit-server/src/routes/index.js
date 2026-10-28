import { Router } from 'express';
import authRoutes from './authRoutes.js';
import foodRoutes from './foodRoutes.js';
import claimRoutes from './claimRoutes.js';
import contactRoutes from './contactRoutes.js';
import volunteerRoutes from './volunteerRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/food', foodRoutes);
router.use('/claims', claimRoutes);
router.use('/contact', contactRoutes);
router.use('/volunteer', volunteerRoutes);

export default router;
