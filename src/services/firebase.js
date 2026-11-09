import { initializeApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from 'firebase/auth';

// Your web app's Firebase configuration
// These can be populated from environment variables (VITE_FIREBASE_...) or pasted directly.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBLhNKH3ci-dXZ7qm2lOanWRQbvb7bdGaA",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "sharebite-1820f.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "sharebite-1820f",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "sharebite-1820f.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "154492230463",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:154492230463:web:1485f6ddab224cd013118a",
};

let app = null;
let auth = null;

export const isFirebaseConfigured = () => {
  return Boolean(
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    firebaseConfig.projectId
  );
};

if (isFirebaseConfigured()) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    auth.useDeviceLanguage();
  } catch (err) {
    console.warn('Firebase initialization notice:', err.message);
  }
}

/**
 * Initializes invisible reCAPTCHA verifier required by Google for free phone OTP delivery
 */
export const initRecaptchaVerifier = (buttonId = 'recaptcha-container') => {
  if (!auth) return null;

  if (window.recaptchaVerifier) {
    return window.recaptchaVerifier;
  }

  window.recaptchaVerifier = new RecaptchaVerifier(auth, buttonId, {
    size: 'invisible',
    callback: () => {
      // reCAPTCHA solved - allow signInWithPhoneNumber.
    },
    'expired-callback': () => {
      // Response expired. Ask user to solve reCAPTCHA again.
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = null;
      }
    },
  });

  return window.recaptchaVerifier;
};

/**
 * Sends a real-time free mobile OTP via Google Firebase
 */
export const sendFirebasePhoneOtp = async (phoneNumber, containerId = 'recaptcha-container') => {
  if (!auth) {
    throw new Error('Firebase configuration missing. Please add your Firebase keys in .env.');
  }

  // Format to E.164 (e.g. +918248476519)
  const cleaned = phoneNumber.replace(/[\s()-]/g, '');
  const formattedPhone = cleaned.startsWith('+')
    ? cleaned
    : cleaned.length === 10
    ? `+91${cleaned}`
    : `+${cleaned}`;

  const verifier = initRecaptchaVerifier(containerId);
  const confirmationResult = await signInWithPhoneNumber(auth, formattedPhone, verifier);
  window.confirmationResult = confirmationResult;
  return confirmationResult;
};

/**
 * Confirms the 6-digit OTP code received on the mobile phone
 */
export const confirmFirebaseOtp = async (confirmationResult, verificationCode) => {
  if (!confirmationResult && window.confirmationResult) {
    confirmationResult = window.confirmationResult;
  }
  if (!confirmationResult) {
    throw new Error('No active verification session. Please request a new OTP.');
  }

  const result = await confirmationResult.confirm(verificationCode);
  return result.user;
};

export { auth };
export default {
  auth,
  isFirebaseConfigured,
  initRecaptchaVerifier,
  sendFirebasePhoneOtp,
  confirmFirebaseOtp,
};
