// routes/v1/bookingRoutes.js
import express from 'express';
import {
  createBooking,
  getAllBookings,
  getBookingById,
  updateBooking,
  deleteBooking,
  getBookingsByCustomer,
  checkDriverAvailabilityEndpoint
} from '../../controllers/bookingController.js';
import { getCalendarBookings } from '../../controllers/bookingCalendarController.js';
import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { requireRole } from '../../middlewares/roleMiddleware.js';

const router = express.Router();

// Check driver availability (must be before /:id route)
router.post('/check-driver-availability', authMiddleware, requireRole('admin'), checkDriverAvailabilityEndpoint);

// Calendar route (must be before /:id route to avoid conflicts)
router.get('/calendar', authMiddleware, requireRole('admin'), getCalendarBookings);

// Customer can create their own bookings
router.post('/', authMiddleware, createBooking); // Allow both admin and customer

// Admin-only routes
router.get('/', authMiddleware, requireRole('admin'), getAllBookings);
router.get('/:id', authMiddleware, requireRole('admin'), getBookingById);
router.put('/:id', authMiddleware, updateBooking);
router.delete('/:id', authMiddleware, requireRole('admin'), deleteBooking);

// Get bookings by customer (for customer portal) - no auth required for now
router.get('/customer/:customerId', getBookingsByCustomer);

export default router;
