// ShareBite Centralized API Service

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

/**
 * Helper to handle fetch responses safely
 */
async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errorMsg = data.message || `Request failed with status ${res.status}`;
    const err = new Error(errorMsg);
    err.data = data;
    err.status = res.status;
    throw err;
  }
  return data;
}

// ----------------------------------------------------
// VOLUNTEER & REAL-TIME MOBILE OTP ENDPOINTS
// ----------------------------------------------------

export const sendVolunteerOtp = async (phone) => {
  const res = await fetch(`${API_BASE}/volunteer/otp/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
  return handleResponse(res);
};

export const verifyVolunteerOtp = async (phone, otp) => {
  const res = await fetch(`${API_BASE}/volunteer/otp/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, otp }),
  });
  return handleResponse(res);
};

export const registerVolunteer = async (volunteerData) => {
  const res = await fetch(`${API_BASE}/volunteer/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(volunteerData),
  });
  return handleResponse(res);
};

export const getVolunteers = async () => {
  const res = await fetch(`${API_BASE}/volunteer`);
  return handleResponse(res);
};

// ----------------------------------------------------
// FOOD LISTINGS ENDPOINTS
// ----------------------------------------------------

export const getFoodListings = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.search) query.append('search', params.search);
  if (params.category && params.category !== 'All') query.append('category', params.category);
  if (params.city) query.append('city', params.city);

  const url = `${API_BASE}/food${query.toString() ? `?${query.toString()}` : ''}`;
  const res = await fetch(url);
  return handleResponse(res);
};

export const createFoodListing = async (formData) => {
  // If formData is an instance of FormData, send as multipart
  if (formData instanceof FormData) {
    const res = await fetch(`${API_BASE}/food`, {
      method: 'POST',
      body: formData,
    });
    return handleResponse(res);
  }

  // Otherwise send as JSON
  const res = await fetch(`${API_BASE}/food`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData),
  });
  return handleResponse(res);
};

export const claimFood = async ({ foodListingId, quantity = 1, notes = '' }) => {
  const res = await fetch(`${API_BASE}/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ foodListingId, quantity, notes }),
  });
  return handleResponse(res);
};

// ----------------------------------------------------
// CONTACT FORM ENDPOINT
// ----------------------------------------------------

export const submitContactForm = async (contactData) => {
  const res = await fetch(`${API_BASE}/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(contactData),
  });
  return handleResponse(res);
};

export default {
  API_BASE,
  sendVolunteerOtp,
  verifyVolunteerOtp,
  registerVolunteer,
  getVolunteers,
  getFoodListings,
  createFoodListing,
  claimFood,
  submitContactForm,
};
