import dotenv from 'dotenv';
dotenv.config();

import connectDB, { disconnectDB } from './database.js';
import User from '../models/User.js';
import FoodListing from '../models/FoodListing.js';
import ContactMessage from '../models/ContactMessage.js';
import logger from '../utils/logger.js';

const seedData = async () => {
  try {
    await connectDB();

    logger.info('Clearing old sample records...');
    await Promise.all([
      User.deleteMany({ email: { $in: ['donor@sharebite.org', 'claimant@sharebite.org', 'volunteer@sharebite.org'] } }),
      FoodListing.deleteMany({ 'pickupLocation.city': 'Vellore' }),
    ]);

    logger.info('Creating demo users...');
    const donor = await User.create({
      name: 'Vellore Community Kitchen',
      email: 'donor@sharebite.org',
      password: 'Password123!',
      role: 'donor',
      phone: '+91 9443210987',
      organization: 'Vellore Community Kitchen Trust',
      address: {
        street: '14 Gandhi Road',
        city: 'Vellore',
        state: 'Tamil Nadu',
        postalCode: '632004',
      },
      location: {
        type: 'Point',
        coordinates: [79.1325, 12.9165],
      },
    });

    const claimant = await User.create({
      name: 'Anbarasan V',
      email: 'claimant@sharebite.org',
      password: 'Password123!',
      role: 'claimant',
      phone: '+91 9876543210',
      address: {
        street: 'Katpadi Main Road',
        city: 'Vellore',
        state: 'Tamil Nadu',
        postalCode: '632014',
      },
      location: {
        type: 'Point',
        coordinates: [79.1415, 12.9698],
      },
    });

    const volunteer = await User.create({
      name: 'Priya Sharma',
      email: 'volunteer@sharebite.org',
      password: 'Password123!',
      role: 'volunteer',
      phone: '+91 9789012345',
      location: {
        type: 'Point',
        coordinates: [79.135, 12.92],
      },
    });

    logger.info('Creating sample food listings with GeoJSON locations...');
    const now = Date.now();
    const listings = [
      {
        title: 'Vegetable Meals & Sambar Rice',
        category: 'Meals',
        description: 'Freshly prepared vegetarian meals with rice, sambar, kootu and appalam.',
        quantity: 25,
        remainingQuantity: 25,
        unit: 'meals',
        expiryTime: new Date(now + 12 * 60 * 60 * 1000), // 12 hours from now
        storageInstructions: 'Keep hot or consume within 4 hours',
        pickupLocation: {
          address: 'Community Kitchen, Officer\'s Line',
          city: 'Vellore',
          landmark: 'Opposite Collectorate',
          location: {
            type: 'Point',
            coordinates: [79.1325, 12.9165],
          },
        },
        images: [
          { url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop' },
        ],
        safetyConfirmation: { hygienic: true, allergensChecked: true, accurate: true, notSpoiled: true },
        status: 'available',
        donor: donor._id,
      },
      {
        title: 'Ghee Rice & Veg Curry',
        category: 'Rice',
        description: 'Aromatic ghee rice served with rich vegetable kurma, prepared for a lunch event.',
        quantity: 18,
        remainingQuantity: 18,
        unit: 'meals',
        expiryTime: new Date(now + 10 * 60 * 60 * 1000),
        storageInstructions: 'Insulated hot pot',
        pickupLocation: {
          address: 'Katpadi Railway Junction Area',
          city: 'Vellore',
          landmark: 'Platform 1 East Gate',
          location: {
            type: 'Point',
            coordinates: [79.138, 12.971],
          },
        },
        images: [
          { url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop' },
        ],
        safetyConfirmation: { hygienic: true, allergensChecked: true, accurate: true, notSpoiled: true },
        status: 'available',
        donor: donor._id,
      },
      {
        title: 'Fresh Bananas & Apples Crate',
        category: 'Produce',
        description: 'Surplus fresh fruit boxes from the local morning market, completely fresh.',
        quantity: 30,
        remainingQuantity: 30,
        unit: 'items',
        expiryTime: new Date(now + 48 * 60 * 60 * 1000),
        storageInstructions: 'Room temperature or cool shade',
        pickupLocation: {
          address: 'Nethaji Market, Bagayam Road',
          city: 'Vellore',
          location: {
            type: 'Point',
            coordinates: [79.129, 12.91],
          },
        },
        images: [
          { url: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=600&auto=format&fit=crop' },
        ],
        safetyConfirmation: { hygienic: true, allergensChecked: true, accurate: true, notSpoiled: true },
        status: 'available',
        donor: donor._id,
      },
      {
        title: 'Artisan Bread Loaves & Buns',
        category: 'Bakery',
        description: 'Freshly baked whole wheat loaves and dinner buns from this morning\'s batch.',
        quantity: 20,
        remainingQuantity: 20,
        unit: 'packets',
        expiryTime: new Date(now + 24 * 60 * 60 * 1000),
        storageInstructions: 'Store in dry place away from moisture',
        pickupLocation: {
          address: 'Sathuvachari Main Road',
          city: 'Vellore',
          landmark: 'Phase 2 Bus Stop',
          location: {
            type: 'Point',
            coordinates: [79.162, 12.938],
          },
        },
        images: [
          { url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop' },
        ],
        safetyConfirmation: { hygienic: true, allergensChecked: true, accurate: true, notSpoiled: true },
        status: 'available',
        donor: donor._id,
      },
      {
        title: 'Evening Snack Boxes (Samosa & Sundal)',
        category: 'Snacks',
        description: 'Crisp vegetable samosas and protein-rich sundal snack portions.',
        quantity: 15,
        remainingQuantity: 15,
        unit: 'boxes',
        expiryTime: new Date(now + 8 * 60 * 60 * 1000),
        storageInstructions: 'Consume hot',
        pickupLocation: {
          address: 'Gandhi Nagar 2nd East Cross Road',
          city: 'Vellore',
          location: {
            type: 'Point',
            coordinates: [79.145, 12.96],
          },
        },
        images: [
          { url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop' },
        ],
        safetyConfirmation: { hygienic: true, allergensChecked: true, accurate: true, notSpoiled: true },
        status: 'available',
        donor: donor._id,
      },
    ];

    await FoodListing.insertMany(listings);

    logger.info('✅ Database seeded successfully with demo users and 5 food listings!');
    logger.info('Demo Credentials:');
    logger.info('  Donor:     donor@sharebite.org / Password123!');
    logger.info('  Claimant:  claimant@sharebite.org / Password123!');
    logger.info('  Volunteer: volunteer@sharebite.org / Password123!');

    await disconnectDB();
    process.exit(0);
  } catch (err) {
    logger.error('Database seed error:', err);
    await disconnectDB();
    process.exit(1);
  }
};

seedData();
