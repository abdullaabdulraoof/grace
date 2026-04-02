import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Driver from '../models/Driver.js';
import Booking from '../models/Booking.js';
import { getIO } from '../socket.js';
import { sendNotification } from '../utils/notificationService.js';

// Generate JWT
const generateToken = (id, role) => jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

// Driver login
export const driverLogin = async (req, res) => {
  try {
    const { phone, password } = req.body;
    const driver = await Driver.findOne({ phone });
    if (!driver) return res.status(404).json({ message: 'Driver not found' });

    const isMatch = await bcrypt.compare(password, driver.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    const token = generateToken(driver._id, driver.role);
    res.status(200).json({ token, driver: { name: driver.name, phone: driver.phone, email: driver.email, status: driver.status } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get own profile
export const getOwnProfile = async (req, res) => {
  try {
    const driver = await Driver.findById(req.user._id).select('-password');
    if (!driver) return res.status(404).json({ message: 'Driver not found' });
    res.status(200).json({ driver });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update driver profile
export const updateDriverProfile = async (req, res) => {
  try {
    const driver = await Driver.findById(req.user._id);
    if (!driver) return res.status(404).json({ message: 'Driver not found' });

    Object.assign(driver, req.body);
    await driver.save();
    res.status(200).json({ message: 'Profile updated', driver });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Verify password before update
export const verifyPassword = async (req, res) => {
  try {
    const driver = await Driver.findById(req.user._id);
    if (!driver) return res.status(404).json({ valid: false });

    const isMatch = await bcrypt.compare(req.body.password, driver.password);
    res.status(200).json({ valid: isMatch });
  } catch (err) {
    res.status(500).json({ valid: false });
  }
};

// Get driver bookings
export const getDriverBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ driver: req.user._id })
      .populate('customer', 'name contact')
      .sort({ createdAt: -1 });
    res.status(200).json({ bookings });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// Update booking status
export const updateDriverBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findById(id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.driver.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });

    // Debug logging
    console.log('--- Update Booking CALL ---');
    console.log('ID:', id);
    console.log('Body:', req.body);
    console.log('Files:', req.files);
    console.log('Content-Type:', req.headers['content-type']);

    const { startingKm, endingKm, startTime, endTime, status, cancelReason } = req.body;

    if (startingKm !== undefined) booking.startingKm = startingKm;
    if (endingKm !== undefined) booking.endingKm = endingKm;
    if (startTime) booking.startTime = startTime;
    if (endTime) booking.endTime = endTime;
    if (status) booking.status = status;
    if (cancelReason) booking.cancelReason = cancelReason;

    // Calculate total distance if both KMs are present
    if (booking.startingKm !== null && booking.endingKm !== null) {
      booking.totalDistance = booking.endingKm - booking.startingKm;
    }

    // Calculate total time taken if both times are present
    // Calculate total time taken if both times are present
    if (booking.startTime && booking.endTime) {
      const diffMs = new Date(booking.endTime) - new Date(booking.startTime);
      const diffMins = Math.max(0, Math.round(diffMs / 60000));
      const hours = Math.floor(diffMins / 60);
      const mins = diffMins % 60;

      if (hours > 0) {
        booking.totalTimeTaken = `${hours} hr ${mins} min`;
      } else {
        booking.totalTimeTaken = `${mins} min`;
      }
    }

    // Handle file uploads (Cloudinary returns URL in path)
    if (req.files) {
      if (req.files.startOdometerImage) {
        booking.startOdometerImage = req.files.startOdometerImage[0].path;
      }
      if (req.files.endOdometerImage) {
        booking.endOdometerImage = req.files.endOdometerImage[0].path;
      }
    }

    await booking.save();
    console.log(`[DriverController] Booking ${id} saved. Status: ${booking.status}`);

    // 🔔 EMIT SOCKET NOTIFICATIONS
    try {
      // Need full populating for notifications (names, contacts, etc.)
      const fullBooking = await Booking.findById(id)
        .populate('customer', 'name contact')
        .populate('driver', 'name contact');

      const driverName = fullBooking.driver ? fullBooking.driver.name : 'your driver';
      const notificationStatus = booking.status; // Use saved status source of truth

      console.log(`[DriverController] Processing notifications for status: ${notificationStatus}`);

      if (notificationStatus === 'Started') {
        // Notify Admin
        await sendNotification({
          role: 'admin',
          type: 'ride_started',
          message: `Ride started: ${fullBooking.customerName} with driver ${driverName}`,
          data: {
            bookingId: fullBooking._id,
            customerName: fullBooking.customerName,
            driverName: driverName,
            pickupLocation: fullBooking.pickupLocation
          }
        });

        // Notify Customer
        if (fullBooking.customer) {
          await sendNotification({
            recipientId: fullBooking.customer._id,
            role: 'customer',
            type: 'ride_started',
            message: `Your ride has started!`,
            data: {
              bookingId: fullBooking._id,
              contact: fullBooking.customer.contact,
              pickupLocation: fullBooking.pickupLocation
            }
          });
        }
      } else if (notificationStatus === 'Completed') {
        console.log('[DriverController] Emitting ride_completed notification');

        // Notify Admin
        await sendNotification({
          role: 'admin',
          type: 'ride_completed',
          message: `Ride completed: ${fullBooking.customerName} by driver ${driverName}`,
          data: {
            bookingId: fullBooking._id,
            totalTimeTaken: fullBooking.totalTimeTaken,
            totalDistance: fullBooking.totalDistance
          }
        });

        // Notify Customer
        if (fullBooking.customer) {
          await sendNotification({
            recipientId: fullBooking.customer._id,
            role: 'customer',
            type: 'ride_completed',
            message: `Your ride with ${driverName} is completed.`,
            data: {
              bookingId: fullBooking._id,
              contact: fullBooking.customer.contact,
              amount: fullBooking.amount,
              totalDistance: fullBooking.totalDistance,
              totalTimeTaken: fullBooking.totalTimeTaken
            }
          });
        }
      } else if (notificationStatus === 'Cancelled' || notificationStatus === 'Canceled') {
        const reason = cancelReason || 'No reason provided';
        // Notify Admin
        await sendNotification({
          role: 'admin',
          type: 'ride_cancelled',
          message: `Ride cancelled by Driver: ${fullBooking.customerName}`,
          data: {
            bookingId: fullBooking._id,
            reason: reason
          }
        });

        // Notify Customer
        if (fullBooking.customer) {
          await sendNotification({
            recipientId: fullBooking.customer._id,
            role: 'customer',
            type: 'ride_cancelled',
            message: `Your ride was cancelled by the driver. Reason: ${reason}`,
            data: {
              bookingId: fullBooking._id,
              contact: fullBooking.customer.contact,
              customerName: fullBooking.customerName
            }
          });
        }
      }
    } catch (socketErr) {
      console.error('Socket emit error in driverController:', socketErr);
    }

    console.log('Booking saved successfully with images:', booking.startOdometerImage, booking.endOdometerImage);
    res.status(200).json({ message: 'Booking updated', booking });
  } catch (err) {
    console.error('Update Driver Booking Error:', err);
    res.status(500).json({ message: err.message });
  }
};
