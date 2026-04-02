// controllers/bookingController.js
import Booking from '../models/Booking.js';
import Customer from '../models/Customer.js';
import Driver from '../models/Driver.js';
import { getIO } from '../socket.js';
import { sendNotification } from '../utils/notificationService.js';
import { getDriverConflicts } from '../utils/checkDriverAvailability.js';
import whatsappService from '../services/whatsappService.js';
import { normalizeTo10Digits } from '../utils/formatPhoneNumber.js';
import { calculateBufferHours } from '../utils/calculateBuffer.js';

/**
 * Helper to calculate pickup and drop datetimes
 */
const calculateTripDatetimes = (date, time, expectedTime, expectedDays) => {
  const pickupString = date instanceof Date ? date.toISOString().split('T')[0] : date.toString().split('T')[0];
  const pickup = new Date(`${pickupString}T${time}`);
  let drop = new Date(pickup);

  if (expectedDays) {
    drop.setDate(drop.getDate() + parseInt(expectedDays));
  } else if (expectedTime) {
    if (expectedTime.includes(':')) {
      const [h, m] = expectedTime.split(':').map(Number);
      drop.setHours(drop.getHours() + h);
      drop.setMinutes(drop.getMinutes() + m);
    } else {
      const hours = parseInt(expectedTime);
      if (!isNaN(hours)) drop.setHours(drop.getHours() + hours);
    }
  } else {
    drop.setHours(drop.getHours() + 4);
  }

  return { pickup, drop };
};

// ✅ Create booking with customer details
export const createBooking = async (req, res) => {
  try {
    const {
      // Customer info
      customerId,
      customerName,
      customerContact,
      customerAge,
      // Trip details
      date,
      time,
      pickupLocation,
      pickupLink,
      destinationLocation,
      tripType,
      vehicleType,
      vehicle,
      // Driver
      driverId,
      // Optional
      startingKm,
      endingKm,
      status
    } = req.body;

    // Validate required fields
    if (!customerName || !customerContact || !pickupLocation || !destinationLocation || !date || !time) {
      return res.status(400).json({
        message: 'Required fields: customerName, customerContact, pickupLocation, destinationLocation, date, time'
      });
    }

    const normalizedContact = normalizeTo10Digits(customerContact);

    // Validate driver exists if provided
    let driver = null;
    if (driverId) {
      driver = await Driver.findById(driverId);
      if (!driver) {
        return res.status(404).json({ message: 'Driver not found' });
      }
    }

    let customer;

    // Check if customer exists or create new one
    if (customerId) {
      customer = await Customer.findById(customerId);
      if (!customer) {
        return res.status(404).json({ message: 'Customer not found' });
      }
    } else {
      // Check if customer with this contact exists
      customer = await Customer.findOne({ contact: normalizedContact });

      if (!customer) {
        // Create new customer
        customer = new Customer({
          name: customerName,
          contact: normalizedContact,
          age: customerAge || null,
          pickup: pickupLocation,
          pickupLink: pickupLink,
          destination: destinationLocation,
          vehicleType: vehicleType || 'Sedan',
          vehicle: vehicle || '',
          createdBy: req.user?.id || null
        });
        await customer.save();
      }
    }

    // Calculate Datetimes
    const { pickup, drop } = calculateTripDatetimes(date, time, req.body.expectedTime, req.body.expectedDays);
    const bufferHours = calculateBufferHours(req.body.distance_km || 0);

    // Validate Driver Availability if assigned
    if (driverId) {
      const conflicts = await getDriverConflicts(driverId, pickup, drop);
      if (conflicts.length > 0) {
        return res.status(409).json({
          message: 'Driver has a conflicting booking during this time slot.',
          conflicts
        });
      }
    }

    // Create booking
    const booking = new Booking({
      customer: customer._id,
      customerName: customerName || customer.name,
      customerContact: normalizedContact || customer.contact,
      date,
      time,
      pickupLocation,
      pickupLink: pickupLink || '',
      destinationLocation,
      tripType: tripType || 'local',
      vehicleType: vehicleType || 'Sedan',
      vehicle: vehicle || '',
      driver: driverId || null,
      pickup_datetime: pickup,
      drop_datetime: drop,
      buffer_hours: bufferHours,
      distance_km: req.body.distance_km || 0,
      startingKm: startingKm || null,
      endingKm: endingKm || null,
      status: status || 'Pending',
      createdBy: req.user?.id || null,
      otp: Math.floor(1000 + Math.random() * 9000).toString() // ✅ Generate 4-digit OTP
    });

    await booking.save();

    // Populate the response
    const populatedBooking = await Booking.findById(booking._id)
      .populate('customer', 'name contact age')
      .populate('driver', 'name contact');

    // Emit socket notifications
    try {
      // Notify driver about new booking assignment - ONLY if driver is assigned
      if (driverId) {
        // To Driver
        await sendNotification({
          recipientId: driverId,
          role: 'driver',
          type: 'booking_assigned',
          message: `New booking assigned from ${customerName}`,
          data: {
            bookingId: booking._id,
            customerName,
            customerContact: customerContact || customer.contact,
            pickupLocation,
            pickupLink: pickupLink || '',
            destinationLocation,
            date,
            time,
            driverName: driver.name,
            driverContact: driver.contact
          }
        });

        // To Customer (Confirmation + OTP)
        await sendNotification({
          recipientId: customer._id,
          role: 'customer',
          type: 'booking_confirmed',
          message: `Your booking has been confirmed. Driver ${driver.name} will contact you soon.`,
          data: {
            bookingId: booking._id,
            driverName: driver.name,
            driverContact: driver.contact,
            customerName: customer.name,
            customerContact: customer.contact,
            pickup: pickupLocation,
            destination: destinationLocation,
            time: time,
            otp: booking.otp, // ✅ Include OTP
            vehicle: vehicle || vehicleType
          }
        });
      } else {
        // Notify admin about new pending booking request
        await sendNotification({
          role: 'admin',
          type: 'new_booking_request',
          message: `New ride request from ${customerName}`,
          data: {
            customerId: customer._id,
            customerName,
            contact: customerContact,
            pickup: pickupLocation,
            pickupLink: pickupLink || '',
            destination: destinationLocation,
            date: date,
            time: time,
            bookingId: booking._id
          }
        });

        // Also notify customer that request is received (even if no driver yet)
        await sendNotification({
          recipientId: customer._id,
          role: 'customer',
          type: 'booking_received',
          message: `We have received your ride request. We'll assign a driver shortly.`,
          data: {
            bookingId: booking._id,
            customerName: customer.name,
            customerContact: customer.contact,
            pickup: pickupLocation,
            pickupLink: pickupLink || '',
            destination: destinationLocation
          }
        });
      }

    } catch (socketError) {
      console.error('Socket notification error:', socketError);
    }

    res.status(201).json({
      message: 'Booking created successfully',
      booking: populatedBooking,
    });
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({ message: 'Error creating booking', error: error.message });
  }
};

// ✅ Get all bookings
export const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('customer', 'name contact age')
      .populate('driver', 'name contact')
      .populate('createdBy', 'username')
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching bookings', error: error.message });
  }
};

// ✅ Get booking by ID
export const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name contact age')
      .populate('driver', 'name contact');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.status(200).json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching booking', error: error.message });
  }
};

// ✅ Update booking
export const updateBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // If date/time/expected info updated, recalculate datetimes
    const currentBooking = await Booking.findById(id);
    if (!currentBooking) return res.status(404).json({ message: 'Booking not found' });

    if (updates.date || updates.time || updates.expectedTime || updates.expectedDays) {
      const bDate = updates.date || currentBooking.date.toISOString().split('T')[0];
      const bTime = updates.time || currentBooking.time;
      const bExpT = updates.expectedTime !== undefined ? updates.expectedTime : currentBooking.expectedTime;
      const bExpD = updates.expectedDays !== undefined ? updates.expectedDays : currentBooking.expectedDays;

      const { pickup, drop } = calculateTripDatetimes(bDate, bTime, bExpT, bExpD);
      updates.pickup_datetime = pickup;
      updates.drop_datetime = drop;
    }

    if (updates.distance_km !== undefined) {
      updates.buffer_hours = calculateBufferHours(updates.distance_km);
    }

    // Check availability if driver is being assigned or time is changing
    const checkDriverId = updates.driver || updates.driverId || currentBooking.driver;
    const checkStart = updates.pickup_datetime || currentBooking.pickup_datetime;
    const checkEnd = updates.drop_datetime || currentBooking.drop_datetime;

    if (checkDriverId && (updates.driver || updates.driverId || updates.pickup_datetime || updates.drop_datetime)) {
      const conflicts = await getDriverConflicts(checkDriverId, checkStart, checkEnd, id);
      if (conflicts.length > 0) {
        return res.status(409).json({
          message: 'Driver assignment conflicts with existing bookings during this time slot.',
          conflicts
        });
      }
    }

    const booking = await Booking.findByIdAndUpdate(id, updates, { new: true })
      .populate('customer', 'name contact age')
      .populate('driver', 'name contact');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const io = getIO();

    // 1️⃣ Handle Driver Assignment Notification
    // If driver was just assigned or changed
    if (updates.driver || updates.driverId) {
      try {
        // Notify the assigned Driver
        if (booking.driver) {
          await sendNotification({
            recipientId: booking.driver._id,
            role: 'driver',
            type: 'booking_assigned',
            message: `New booking assigned: ${booking.customerName}`,
            data: {
              bookingId: booking._id,
              customerName: booking.customerName,
              customerContact: booking.customerContact, // Pass customer contact to driver
              pickupLocation: booking.pickupLocation,
              pickupLink: booking.pickupLink || '',
              destinationLocation: booking.destinationLocation,
              date: booking.date,
              time: booking.time,
              driverName: booking.driver.name,
              driverContact: booking.driver.contact // Their own contact
            }
          });
        }

        // Notify the Customer
        if (booking.customer) {
          await sendNotification({
            recipientId: booking.customer._id,
            role: 'customer',
            type: 'booking_confirmed',
            message: `Driver ${booking.driver.name} has been assigned to your ride.`,
            data: {
              bookingId: booking._id,
              customerName: booking.customerName,
              customerContact: booking.customerContact,
              driverName: booking.driver.name,
              driverContact: booking.driver.contact,
              vehicle: booking.vehicle || booking.vehicleType,
              time: booking.time,
              otp: booking.otp // ✅ Send OTP with driver assignment
            }
          });
        }
      } catch (err) {
        console.error('Socket error (driver assignment):', err);
      }
    }

    // 2️⃣ Handle Status Change Notifications
    if (updates.status) {
      try {
        if (updates.status === 'Started') {
          // Notify admin
          await sendNotification({
            role: 'admin',
            type: 'ride_started',
            message: `Ride started: ${booking.customerName} with driver ${booking.driver.name}`,
            data: {
              bookingId: booking._id,
              customerName: booking.customerName,
              customerContact: booking.customerContact,
              driverName: booking.driver.name,
              pickupLocation: booking.pickupLocation
            }
          });

          // Notify customer
          if (booking.customer) {
            await sendNotification({
              recipientId: booking.customer._id,
              role: 'customer',
              type: 'ride_started',
              message: `Your ride has started!`,
              data: {
                bookingId: booking._id,
                customerContact: booking.customerContact,
                pickupLocation: booking.pickupLocation
              }
            });
          }
        } else if (updates.status === 'Completed') {
          // Notify admin
          await sendNotification({
            role: 'admin',
            type: 'ride_completed',
            message: `Ride completed: ${booking.customerName}`,
            data: {
              bookingId: booking._id,
              totalTimeTaken: booking.totalTimeTaken,
              totalDistance: booking.totalDistance,
              amount: booking.amount
            }
          });

          // Notify customer
          if (booking.customer) {
            await sendNotification({
              recipientId: booking.customer._id,
              role: 'customer',
              type: 'ride_completed',
              message: `Your ride is completed. Total Amount: ₹${booking.amount || 'Pending'}.`,
              data: {
                bookingId: booking._id,
                amount: booking.amount,
                customerContact: booking.customerContact,
                totalDistance: booking.totalDistance,
                totalTimeTaken: booking.totalTimeTaken
              }
            });
          }
        } else if (updates.status === 'Cancelled') {
          // Notify admin that ride has been cancelled
          await sendNotification({
            role: 'admin',
            type: 'ride_cancelled',
            message: `Ride cancelled: ${booking.customerName}`,
            data: {
              bookingId: booking._id,
              customerName: booking.customerName,
              driverName: booking.driver?.name || 'Unassigned'
            }
          });

          // Notify Customer
          if (booking.customer) {
            await sendNotification({
              recipientId: booking.customer._id,
              role: 'customer',
              type: 'ride_cancelled',
              message: `Your ride has been cancelled.`,
              data: {
                bookingId: booking._id,
                customerName: booking.customerName,
                customerContact: booking.customerContact
              }
            });
          }

          // Notify Driver if assigned
          if (booking.driver) {
            await sendNotification({
              recipientId: booking.driver._id,
              role: 'driver',
              type: 'booking_cancelled',
              message: `Booking cancelled for ${booking.customerName}`,
              data: {
                bookingId: booking._id,
                customerName: booking.customerName,
                time: booking.time,
                driverName: booking.driver.name,
                driverContact: booking.driver.contact,
                reason: updates.cancelReason || 'As per request'
              }
            });
          }
        }
      } catch (socketError) {
        console.error('Socket notification error:', socketError);
      }
    }

    // 3️⃣ Handle Amount/Bill Update
    if (updates.amount !== undefined && updates.amount !== null) {
      try {
        // Notify Customer
        if (booking.customer) {
          await sendNotification({
            recipientId: booking.customer._id,
            role: 'customer',
            type: 'bill_updated',
            message: `Your trip amount has been updated to ₹${booking.amount}.`,
            data: {
              bookingId: booking._id,
              amount: booking.amount,
              customerContact: booking.customerContact
            }
          });
        }

        // Notify Driver
        if (booking.driver) {
          await sendNotification({
            recipientId: booking.driver?._id || booking.driver,
            role: 'driver',
            type: 'bill_updated',
            message: `Trip amount for ${booking.customerName} updated to ₹${booking.amount}.`,
            data: {
              bookingId: booking._id,
              amount: booking.amount,
              customerName: booking.customerName,
              driverContact: booking.driver.contact
            }
          });
        }
      } catch (err) {
        console.error('Socket error (amount update):', err);
      }
    }

    // 4️⃣ Handle Payment Status Update
    if (updates.paymentStatus === 'Paid') {
      try {
        // Notify Admin
        await sendNotification({
          role: 'admin',
          type: 'payment_received',
          message: `Payment received of ₹${booking.amount} from ${booking.customerName}`,
          data: {
            bookingId: booking._id,
            amount: booking.amount,
            customerName: booking.customerName,
            paymentMode: booking.paymentMode
          }
        });

        // Notify Customer (Confirmation)
        if (booking.customer) {
          await sendNotification({
            recipientId: booking.customer._id,
            role: 'customer',
            type: 'payment_success',
            message: `Payment of ₹${booking.amount} successful!`,
            data: {
              bookingId: booking._id,
              amount: booking.amount,
              customerContact: booking.customerContact
            }
          });
        }

        // Notify Driver (Template 3)
        if (booking.driver) {
          await sendNotification({
            recipientId: booking.driver._id,
            role: 'driver',
            type: 'payment_success',
            message: `Excellent! Your trip with ${booking.customerName} has been successfully paid.`,
            data: {
              bookingId: booking._id,
              amount: booking.amount,
              customerName: booking.customerName,
              driverName: booking.driver.name,
              driverContact: booking.driver.contact,
              paymentMode: booking.paymentMode
            }
          });
        }
      } catch (err) {
        console.error('Socket error (payment update):', err);
      }
    }

    res.status(200).json({ message: 'Booking updated successfully', booking });
  } catch (error) {
    res.status(500).json({ message: 'Error updating booking', error: error.message });
  }
};

// ✅ Delete booking
export const deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.status(200).json({ message: 'Booking deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting booking', error: error.message });
  }
};

// ✅ Get bookings by customer ID
export const getBookingsByCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;

    const bookings = await Booking.find({ customer: customerId })
      .populate('driver', 'name contact')
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching bookings', error: error.message });
  }
};

// ✅ Check driver availability endpoint (for frontend)
export const checkDriverAvailabilityEndpoint = async (req, res) => {
  try {
    const { driverId, pickup_datetime, drop_datetime, excludeBookingId } = req.body;

    // Validate required fields
    if (!driverId || !pickup_datetime || !drop_datetime) {
      return res.status(400).json({
        message: 'Required fields: driverId, pickup_datetime, drop_datetime'
      });
    }

    // Check availability using unified datetime approach
    const result = await checkDriverAvailability(
      driverId,
      new Date(pickup_datetime),
      new Date(drop_datetime),
      excludeBookingId
    );

    res.status(200).json(result);
  } catch (error) {
    console.error('Error checking driver availability:', error);
    res.status(500).json({
      message: 'Error checking driver availability',
      error: error.message
    });
  }
};
