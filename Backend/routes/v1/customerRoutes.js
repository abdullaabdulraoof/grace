// routes/v1/customerRoutes.js
import express from 'express';
import {
  getCustomerByPhone,
  getCustomerBookings,
  getCustomerReviews,
  submitFeedback,
  createCustomerPublic,
  customerLoginWithOtp,
  requestLoginOtp,
  getDriverProfile,
  updateCustomer
} from '../../controllers/customerController.js';

const router = express.Router();

// Public routes (no auth required for customers)

// Request Login OTP
router.post('/request-otp', requestLoginOtp);

// Create customer (for booking from home page)
router.post('/register', createCustomerPublic);

// Get customer by phone (for checking if customer exists)
router.get('/phone/:phone', getCustomerByPhone);

// Customer login with OTP
router.post('/login', customerLoginWithOtp);

// Get customer bookings
router.get('/bookings/:customerId', getCustomerBookings);

// Get customer reviews
router.get('/reviews/:customerId', getCustomerReviews);

// Submit feedback
router.post('/feedback', submitFeedback);

// Get driver profile (for customers to view assigned driver)
router.get('/driver/:driverId', getDriverProfile);

// Update customer profile
router.put('/:id', updateCustomer);

export default router;

