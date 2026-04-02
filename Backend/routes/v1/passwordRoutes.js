// routes/v1/passwordRoutes.js
import express from 'express';
import {
  requestPasswordReset,
  verifyOTP,
  resetPassword
} from '../../controllers/passwordController.js';

const router = express.Router();

// Request password reset (send OTP)
router.post('/forgot-password', requestPasswordReset);

// Verify OTP
router.post('/verify-otp', verifyOTP);

// Reset password
router.post('/reset-password', resetPassword);

export default router;

