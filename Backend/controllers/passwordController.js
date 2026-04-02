// controllers/passwordController.js
import Driver from '../models/Driver.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import nodemailer from 'nodemailer';

// Store reset tokens temporarily (in production, use Redis or database)
const resetTokens = new Map();

// Configure nodemailer transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Generate OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Request password reset (send OTP) - Driver only
export const requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Only check for driver accounts
    const driver = await Driver.findOne({ email });

    if (!driver) {
      return res.status(404).json({ message: 'No driver account found with this email' });
    }

    // Generate OTP
    const otp = generateOTP();
    const expiry = Date.now() + 10 * 60 * 1000; // 10 minutes

    // Store OTP with email as key
    resetTokens.set(email, {
      otp,
      expiry,
      userId: driver._id
    });

    // Send email with OTP
    try {
      const transporter = createTransporter();
      
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Grace Travels - Password Reset OTP',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #16a34a;">Grace Travels</h2>
            <p>Hi ${driver.name},</p>
            <p>Your password reset OTP is:</p>
            <div style="background: #f0fdf4; padding: 15px; text-align: center; border-radius: 8px; margin: 20px 0;">
              <span style="font-size: 28px; font-weight: bold; color: #16a34a; letter-spacing: 6px;">${otp}</span>
            </div>
            <p style="color: #666; font-size: 14px;">This OTP expires in 10 minutes.</p>
            <p style="color: #999; font-size: 12px;">If you didn't request this, please ignore this email.</p>
          </div>
        `
      });

      res.status(200).json({ 
        message: 'OTP sent to your email'
      });
    } catch (emailError) {
      console.error('Email error:', emailError);
      // For development, return OTP directly
      res.status(200).json({ 
        message: 'OTP generated (email service unavailable)',
        otp: process.env.NODE_ENV === 'development' ? otp : undefined
      });
    }

  } catch (error) {
    console.error('Password reset request error:', error);
    res.status(500).json({ message: 'Failed to process request' });
  }
};

// Verify OTP
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const tokenData = resetTokens.get(email);

    if (!tokenData) {
      return res.status(400).json({ message: 'No reset request found. Please request a new OTP.' });
    }

    if (Date.now() > tokenData.expiry) {
      resetTokens.delete(email);
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }

    if (tokenData.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    tokenData.resetToken = resetToken;
    resetTokens.set(email, tokenData);

    res.status(200).json({ 
      message: 'OTP verified',
      resetToken
    });

  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({ message: 'Failed to verify OTP' });
  }
};

// Reset password - Driver only
export const resetPassword = async (req, res) => {
  try {
    const { email, resetToken, newPassword } = req.body;

    if (!email || !resetToken || !newPassword) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const tokenData = resetTokens.get(email);

    if (!tokenData || tokenData.resetToken !== resetToken) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update driver password
    await Driver.findByIdAndUpdate(tokenData.userId, { password: hashedPassword });

    // Clear the token
    resetTokens.delete(email);

    res.status(200).json({ message: 'Password reset successfully' });

  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({ message: 'Failed to reset password' });
  }
};
