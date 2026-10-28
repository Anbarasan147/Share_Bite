# 🚀 ShareBite — Hosting & Deployment Guide

This guide walks you through deploying the complete ShareBite platform to production using **Render** (Backend API), **Vercel / Netlify** (Frontend Web App), **MongoDB Atlas** (Database), and **Twilio** (Real-Time Mobile SMS OTP).

---

## 📋 Architecture Overview

```
                      ┌────────────────────────────────────────┐
                      │          Vercel / Netlify              │
                      │     (React + Vite SPA Frontend)        │
                      └──────────────────┬─────────────────────┘
                                         │ HTTPS API Requests
                                         ▼
                      ┌────────────────────────────────────────┐
                      │               Render                   │
                      │      (Node.js / Express Backend)       │
                      └───┬───────────────────────────────┬────┘
                          │                               │
       Mongoose Connection│                               │ SMS Dispatch
                          ▼                               ▼
               ┌──────────────────────┐        ┌──────────────────────┐
               │    MongoDB Atlas     │        │     Twilio SMS       │
               │ (Free Cloud Database)│        │(Real-Time Mobile OTP)│
               └──────────────────────┘        └──────────────────────┘
```

---

## Step 1: Free Cloud Database (MongoDB Atlas)

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) and create a free account.
2. Click **Create a Deployment** and select the **M0 Free** cluster tier.
3. Under **Security Quickstart**:
   - Create a database user (e.g. `sharebite_admin` with a strong password).
   - Under **Network Access**, click **Add IP Address** and choose **Allow Access from Anywhere (`0.0.0.0/0`)** so Render can connect.
4. Go to **Database > Connect > Drivers** and copy your connection string:
   ```
   mongodb+srv://sharebite_admin:<password>@cluster0.xxxxx.mongodb.net/sharebit?retryWrites=true&w=majority
   ```
   *(Replace `<password>` with your database user password)*

---

## Step 2: Twilio Configuration (Real-Time Mobile SMS OTP)

1. Sign up for a free account at [Twilio](https://www.twilio.com/try-twilio).
2. From the Twilio Console dashboard, find your credentials:
   - **Account SID**: Starts with `AC...`
   - **Auth Token**: Click to reveal
   - **Phone Number**: Click **Get a Phone Number** to get a Twilio SMS number (e.g. `+1234567890`)
3. Note down:
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_PHONE_NUMBER`

> **Note on Twilio Trial Accounts:** If using a free trial Twilio account, Twilio delivers SMS to verified numbers (which you can add in Twilio Console under *Verified Caller IDs*). Once upgraded or with an active number, it sends SMS to all mobile numbers worldwide.

---

## Step 3: Deploy Backend on Render

1. Push your repository to GitHub.
2. Sign in to [Render](https://dashboard.render.com/).
3. Click **New +** and select **Web Service**.
4. Connect your GitHub repository.
5. Configure the service settings:
   - **Name**: `sharebite-api`
   - **Root Directory**: `sharebit-server`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`
6. Add the following **Environment Variables** in Render:
   | Key | Value | Description |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `production` | Production environment |
   | `MONGODB_URI` | `mongodb+srv://...` | Your MongoDB Atlas connection string |
   | `JWT_SECRET` | `(Click Generate or enter secret)` | JWT authentication key |
   | `JWT_EXPIRES_IN` | `7d` | Token expiry duration |
   | `CORS_ORIGIN` | `*` (or your frontend domain) | Allowed client origins |
   | `TWILIO_ACCOUNT_SID` | `AC...` | Twilio Account SID |
   | `TWILIO_AUTH_TOKEN` | `...` | Twilio Auth Token |
   | `TWILIO_PHONE_NUMBER` | `+1234567890` | Your Twilio sender phone number |
   | `OTP_EXPIRY_MINUTES` | `10` | OTP validity window |
7. Click **Create Web Service**.
8. Once deployed, Render will provide your public backend URL, e.g.:
   `https://sharebite-api.onrender.com`

---

## Step 4: Deploy Frontend on Vercel

1. Sign in to [Vercel](https://vercel.com/).
2. Click **Add New... > Project** and import your GitHub repository.
3. In the project configuration:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `./` (leave default)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Expand **Environment Variables** and add:
   | Key | Value |
   | :--- | :--- |
   | `VITE_API_URL` | `https://sharebite-api.onrender.com/api` |
   *(Use your Render backend URL followed by `/api`)*
5. Click **Deploy**.
6. Vercel will build and assign your live production URL (e.g. `https://share-bite.vercel.app`).

---

## Step 5: (Alternative) Deploy Frontend on Netlify

1. Sign in to [Netlify](https://app.netlify.com/).
2. Click **Add new site > Import an existing project** from GitHub.
3. Configure build settings:
   - **Base directory**: (leave blank)
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. Add Environment Variable:
   - `VITE_API_URL` = `https://sharebite-api.onrender.com/api`
5. Click **Deploy Site**. The included `public/_redirects` ensures all React Router paths resolve correctly.

---

## 🧪 Testing Locally (Currently Running)

Your local development instance is running with all features connected:

- **Frontend:** [http://localhost:5173](http://localhost:5173)
- **Backend API:** [http://localhost:5001/api](http://localhost:5001/api)
- **Health Check:** [http://localhost:5001/health](http://localhost:5001/health)

### Testing Real-Time Mobile OTP:
1. Open [http://localhost:5173/volunteer](http://localhost:5173/volunteer).
2. Enter your 10-digit mobile number or international number (e.g., `+919876543210`).
3. Click **Send Mobile OTP**.
   - If Twilio credentials are in `.env`, the real SMS is dispatched to your phone!
   - If testing before adding Twilio credentials, the backend displays the verification code right on screen and in server logs so you can complete and test registration immediately.
4. Enter the 6 digits and click **Verify OTP Code**.
5. Submit the form — it stores the record directly in MongoDB!
