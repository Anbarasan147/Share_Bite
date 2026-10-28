import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import connectDB, { disconnectDB } from '../src/config/database.js';
import User from '../src/models/User.js';
import FoodListing from '../src/models/FoodListing.js';
import Claim from '../src/models/Claim.js';
import OtpVerification from '../src/models/OtpVerification.js';
import ContactMessage from '../src/models/ContactMessage.js';

describe('ShareBite Full Backend API Test Suite', () => {
  let donorToken;
  let donorUser;
  let claimantToken;
  let claimantUser;
  let createdFoodId;
  let createdClaimId;
  let generatedOtp;

  before(async () => {
    // Ensure DB connected
    await connectDB();
    
    // Clean up test collections for fresh run
    const testEmails = ['testdonor@sharebite.org', 'testclaimant@sharebite.org', 'contacttester@sharebite.org'];
    await User.deleteMany({ email: { $in: testEmails } });
    await FoodListing.deleteMany({ title: /Test Listing/ });
    await ContactMessage.deleteMany({ email: 'contacttester@sharebite.org' });
  });

  after(async () => {
    await disconnectDB();
  });

  // 1. Health check
  test('GET /health returns 200 OK with database connected status', async () => {
    const res = await request(app).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database.connected, true);
  });

  // 2. Auth: Register Donor
  test('POST /api/auth/register registers donor successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test Donor User',
        email: 'testdonor@sharebite.org',
        password: 'Password123!',
        role: 'donor',
        phone: '+91 9876543210',
        organization: 'Community Kitchen Vellore',
        location: { coordinates: [79.1325, 12.9165] },
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, 'testdonor@sharebite.org');

    donorToken = res.body.data.token;
    donorUser = res.body.data.user;
  });

  // 3. Auth: Register Claimant
  test('POST /api/auth/register registers claimant successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test Claimant User',
        email: 'testclaimant@sharebite.org',
        password: 'Password123!',
        role: 'claimant',
        phone: '+91 9123456789',
        location: { coordinates: [79.133, 12.917] },
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);

    claimantToken = res.body.data.token;
    claimantUser = res.body.data.user;
  });

  // 4. Auth: Duplicate registration prevention
  test('POST /api/auth/register rejects duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Duplicate Guy',
        email: 'testdonor@sharebite.org',
        password: 'Password123!',
      });

    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
  });

  // 5. Auth: Login
  test('POST /api/auth/login authenticates with valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'testdonor@sharebite.org',
        password: 'Password123!',
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
  });

  // 6. Auth: GET /api/auth/me
  test('GET /api/auth/me returns authenticated user profile', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${donorToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.email, 'testdonor@sharebite.org');
  });

  // 7. Food: Create Donation
  test('POST /api/food creates food donation with location and safety checks', async () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .post('/api/food')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        title: 'Test Listing - Fresh Vegetable Biryani',
        category: 'Rice',
        description: 'Delicious hot vegetable biryani prepared freshly for community sharing.',
        quantity: 15,
        unit: 'meals',
        expiryTime: tomorrow,
        storageInstructions: 'Keep in warm insulated container',
        pickupLocation: {
          address: 'Main Bazaar Road, Katpadi',
          city: 'Vellore',
          location: {
            type: 'Point',
            coordinates: [79.1325, 12.9165],
          },
        },
        safetyConfirmation: {
          hygienic: true,
          allergensChecked: true,
          accurate: true,
          notSpoiled: true,
        },
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.listing.title, 'Test Listing - Fresh Vegetable Biryani');
    assert.equal(res.body.data.listing.remainingQuantity, 15);

    createdFoodId = res.body.data.listing._id;
  });

  // 8. Food: Search and filters
  test('GET /api/food searches and filters food listings', async () => {
    const res = await request(app)
      .get('/api/food')
      .query({ category: 'Rice', search: 'Biryani' });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.listings.length > 0);
  });

  // 9. Food: Nearby geospatial search
  test('GET /api/food/nearby finds food within radius using 2dsphere index', async () => {
    const res = await request(app)
      .get('/api/food/nearby')
      .query({
        longitude: 79.1325,
        latitude: 12.9165,
        maxDistanceKm: 15,
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(Array.isArray(res.body.data.listings));
    assert.ok(res.body.data.listings.some((l) => l._id.toString() === createdFoodId));
  });

  // 10. Claim: Donor cannot claim own food
  test('POST /api/claims prevents donor from claiming their own food', async () => {
    const res = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        foodListingId: createdFoodId,
        quantity: 2,
      });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /cannot reserve your own food/i);
  });

  // 11. Claim: Claimant reserves food successfully
  test('POST /api/claims allows claimant to reserve food and decrements quantity', async () => {
    const res = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${claimantToken}`)
      .send({
        foodListingId: createdFoodId,
        quantity: 4,
        notes: 'Picking up at 7 PM',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.claim.status, 'reserved');
    assert.equal(res.body.data.claim.quantityClaimed, 4);

    createdClaimId = res.body.data.claim._id;

    // Verify quantity was decremented
    const foodDoc = await FoodListing.findById(createdFoodId);
    assert.equal(foodDoc.remainingQuantity, 11);
  });

  // 12. Claim: Prevent duplicate active claim
  test('POST /api/claims prevents duplicate reservation for same user and food', async () => {
    const res = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${claimantToken}`)
      .send({
        foodListingId: createdFoodId,
        quantity: 1,
      });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /already have an active reservation/i);
  });

  // 13. OTP: Request OTP
  test('POST /api/claims/:id/otp/request generates secure OTP and transmits in real-time', async () => {
    const res = await request(app)
      .post(`/api/claims/${createdClaimId}/otp/request`)
      .set('Authorization', `Bearer ${claimantToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.expiresAt);
    assert.ok(res.body.data.devOtp, 'Should include devOtp in development test environment');

    generatedOtp = res.body.data.devOtp;
    assert.match(generatedOtp, /^\d{6}$/);
  });

  // 14. OTP: Verify OTP with invalid code fails and increments attempt count
  test('POST /api/claims/:id/otp/verify rejects invalid OTP', async () => {
    const res = await request(app)
      .post(`/api/claims/${createdClaimId}/otp/verify`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ otp: '000000' });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /Invalid OTP code/i);
  });

  // 15. OTP: Verify OTP with valid code completes collection
  test('POST /api/claims/:id/otp/verify succeeds with correct OTP and marks claim completed', async () => {
    const res = await request(app)
      .post(`/api/claims/${createdClaimId}/otp/verify`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ otp: generatedOtp });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.claim.status, 'completed');
    assert.ok(res.body.data.claim.verifiedAt);
  });

  // 16. Claim: Cancel claim & restore quantity
  test('PATCH /api/claims/:id/cancel cancels reservation and restores listing quantity', async () => {
    // Create a new claim to cancel
    const claimRes = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${claimantToken}`)
      .send({
        foodListingId: createdFoodId,
        quantity: 3,
      });

    assert.equal(claimRes.status, 201);
    const cancelClaimId = claimRes.body.data.claim._id;

    // Verify quantity decreased
    let foodDoc = await FoodListing.findById(createdFoodId);
    assert.equal(foodDoc.remainingQuantity, 8);

    // Cancel reservation
    const cancelRes = await request(app)
      .patch(`/api/claims/${cancelClaimId}/cancel`)
      .set('Authorization', `Bearer ${claimantToken}`)
      .send({ cancellationReason: 'Change of plan' });

    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.success, true);
    assert.equal(cancelRes.body.data.claim.status, 'cancelled');

    // Verify quantity restored
    foodDoc = await FoodListing.findById(createdFoodId);
    assert.equal(foodDoc.remainingQuantity, 11);
  });

  // 17. Food: GET /api/food/mine
  test("GET /api/food/mine returns current user's donations", async () => {
    const res = await request(app)
      .get('/api/food/mine')
      .set('Authorization', `Bearer ${donorToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.listings.length > 0);
  });

  // 18. Food: PATCH /api/food/:id
  test('PATCH /api/food/:id updates listing details', async () => {
    const res = await request(app)
      .patch(`/api/food/${createdFoodId}`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        description: 'Updated description: Hot and packaged securely in steel containers.',
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.match(res.body.data.listing.description, /steel containers/i);
  });

  // 19. Contact API: Submit message
  test('POST /api/contact validates and submits contact message', async () => {
    const res = await request(app)
      .post('/api/contact')
      .send({
        name: 'Contact Tester',
        email: 'contacttester@sharebite.org',
        phone: '+91 9887766554',
        subject: 'Volunteering inquiry for food drives',
        message: 'Hello team, I would love to assist with the weekend food delivery drives in Vellore!',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.messageId);
  });

  // 20. Contact API: Spam prevention throttles rapid repeated messages
  test('POST /api/contact throttles immediate duplicate submissions from same email', async () => {
    const res = await request(app)
      .post('/api/contact')
      .send({
        name: 'Contact Tester',
        email: 'contacttester@sharebite.org',
        subject: 'Spamming message right away',
        message: 'Spam text message repeated',
      });

    assert.equal(res.status, 429);
    assert.equal(res.body.success, false);
  });
});
