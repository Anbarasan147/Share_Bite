# ShareBite Server (`sharebit-server`)

Production-ready backend API service for **ShareBite** — a community food rescue and redistribution platform bridging surplus food from donors to community recipients.

---

## 🌟 Highlights
- **Node.js LTS & Express** architecture with modular ES modules.
- **MongoDB & Mongoose ODM** with indexed collections and **GeoJSON 2dsphere spatial index** for high-performance radius queries (`/api/food/nearby`).
- **JWT & Role-Based Access Control** (Roles: `donor`, `claimant`, `volunteer`, `admin`).
- **Real-Time WebSockets (`socket.io`)** for instant OTP delivery, live claim status transitions, and new food donation broadcasts.
- **Secure OTP Verification Lifecycle** with bcrypt-hashed OTP storage, attempt limits, expiration, and rate-limiting.
- **Atomic Food Inventory Claims** preventing race conditions and double-claims using MongoDB atomic operators.
- **Centralized Error Handling & Security** using `helmet`, `cors`, `express-rate-limit`, and `express-validator`.
- **20 Automated Integration Tests** passing with 0 failures using Node's native test runner and `supertest`.

---

## 📁 Folder Structure

```
sharebit-server/
├── src/
│   ├── config/
│   │   ├── database.js          # MongoDB connection & lifecycle
│   │   └── seed.js              # Database demo data seeder
│   ├── models/
│   │   ├── User.js              # Profiles, password hashing, JWT
│   │   ├── FoodListing.js       # Food items, 2dsphere location, safety
│   │   ├── Claim.js             # Reservation state machine & timestamps
│   │   ├── OtpVerification.js   # Hashed OTPs, TTL index & attempt tracking
│   │   └── ContactMessage.js    # Contact submissions & spam protection
│   ├── controllers/
│   │   ├── authController.js    # Register, login, getMe, logout
│   │   ├── foodController.js    # CRUD, nearby & search queries
│   │   ├── claimController.js   # Atomic reservation & cancellation
│   │   ├── otpController.js     # Request & verify collection OTP
│   │   └── contactController.js  # Contact form handler
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── foodRoutes.js
│   │   ├── claimRoutes.js
│   │   ├── contactRoutes.js
│   │   └── index.js
│   ├── middleware/
│   │   ├── auth.js              # JWT protection & role authorization
│   │   ├── errorHandler.js      # Centralized error & 404 handler
│   │   ├── rateLimiter.js       # IP rate-limiters
│   │   └── upload.js            # Multer image upload & validation
│   ├── services/
│   │   ├── otpService.js        # 6-digit cryptographic OTP generation & hashing
│   │   ├── socketService.js     # Real-time WebSocket emitter & rooms
│   │   └── emailService.js      # Nodemailer SMTP with simulation fallback
│   ├── validators/
│   │   ├── authValidator.js
│   │   ├── foodValidator.js
│   │   ├── claimValidator.js
│   │   └── contactValidator.js
│   ├── utils/
│   │   ├── apiResponse.js       # Standardized JSON response envelope
│   │   ├── geoUtils.js          # GeoJSON & Haversine distance calculator
│   │   └── logger.js            # Structured console logger
│   └── app.js                   # Express app setup & middleware
├── server.js                    # HTTP + Socket.IO server startup
├── tests/
│   └── api.test.js              # 20 Automated end-to-end integration tests
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
└── package.json
```

---

## 🚀 Quick Start

### 1. Prerequisites
- **Node.js** v18+ or v20+ LTS (Tested on v26)
- **MongoDB** v6.0+ running locally on port 27017 or a MongoDB Atlas connection URI

### 2. Install Dependencies
```bash
cd sharebit-server
npm install
```

### 3. Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Default `.env` configuration:
```env
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/sharebit
JWT_SECRET=sharebite_jwt_secret_dev_key_2026_secure_random_token_987654321
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000
OTP_EXPIRY_MINUTES=10
OTP_MAX_ATTEMPTS=5
UPLOAD_DIR=uploads
```

### 4. Seed Demo Data
Populate demo users and realistic Vellore food listings:
```bash
npm run seed
```
Demo accounts created:
- **Donor**: `donor@sharebite.org` / `Password123!`
- **Claimant**: `claimant@sharebite.org` / `Password123!`
- **Volunteer**: `volunteer@sharebite.org` / `Password123!`

### 5. Run the Server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```
The server will start at: `http://localhost:5001`
- Health check: `http://localhost:5001/health`
- Base API: `http://localhost:5001/api`

### 6. Run Automated Tests
```bash
npm test
```
Runs the 20 comprehensive end-to-end integration tests covering registration, login, donation creation, geospatial nearby search, atomic claim reservation, OTP verification, and contact submissions.

---

## 📡 API Reference

### 1. Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register a new user (`donor`, `claimant`, `volunteer`) | No |
| `POST` | `/api/auth/login` | Authenticate with email & password, receives JWT token | No |
| `GET` | `/api/auth/me` | Retrieve profile of the current authenticated user | Yes |
| `POST` | `/api/auth/logout` | Discard user session / cookies | Yes |

### 2. Food Listings (`/api/food`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/food` | Search, filter (category, city, search query) and paginate | No |
| `GET` | `/api/food/nearby` | Geospatial search (`longitude`, `latitude`, `maxDistanceKm`) | No |
| `GET` | `/api/food/mine` | Retrieve donations created by the current user | Yes |
| `GET` | `/api/food/:id` | Get single food donation details and donor information | No |
| `POST` | `/api/food` | Create a food donation with image upload & safety checks | Yes (Donor) |
| `PATCH` | `/api/food/:id` | Update donation details | Yes (Owner) |
| `DELETE`| `/api/food/:id` | Cancel/remove a food listing (if no active claims) | Yes (Owner) |

### 3. Claims & Food Reservations (`/api/claims`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/claims` | Atomically reserve available food portions | Yes |
| `GET` | `/api/claims/mine` | List all food reservations made by current user | Yes |
| `GET` | `/api/claims/:id` | Retrieve reservation details | Yes (Participant) |
| `PATCH` | `/api/claims/:id/cancel` | Cancel reservation & restore quantity to listing | Yes (Participant) |

### 4. Collection OTP Verification (`/api/claims/:id/otp`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/claims/:id/otp/request` | Generate 6-digit OTP, emit via real-time WebSocket and email | Yes |
| `POST` | `/api/claims/:id/otp/verify` | Verify OTP, complete handover and update status | Yes |

### 5. Contact Form (`/api/contact`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/contact` | Submit contact form with spam rate-limiting | No |
| `GET` | `/api/contact` | Retrieve messages for administration | Yes (Admin) |

---

## ⚡ Real-Time Socket.IO Events

Connect client via Socket.IO:
```javascript
import { io } from 'socket.io-client';
const socket = io('http://localhost:5001');

// Join user or claim room
socket.emit('join', `user:${userId}`);
socket.emit('join', `claim:${claimId}`);

// Listen for incoming OTP in real-time
socket.on('otp:received', (data) => {
  console.log('Realtime OTP received:', data.otp);
});

// Listen for verification and collection completion
socket.on('claim:verified', (data) => {
  console.log('Collection completed in realtime!', data);
});

// Listen for new food donations across the city
socket.on('food:new', (data) => {
  console.log('New food available:', data.listing.title);
});
```

---

## 🐳 Docker Deployment

Run with Docker Compose:
```bash
docker-compose up -d --build
```
This launches:
1. `sharebit-mongodb` on port `27017` with persistent volume `mongo_data`
2. `sharebit-server` on port `5001` with container health-checks and static volume `uploads_data`
