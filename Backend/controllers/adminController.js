// controllers/adminController.js
import Driver from '../models/Driver.js';
import Customer from '../models/Customer.js';
import Booking from '../models/Booking.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import whatsappService from '../services/whatsappService.js';
import { getIO } from '../socket.js';
import { normalizeTo10Digits } from '../utils/formatPhoneNumber.js';
import { getDriverConflicts } from '../utils/checkDriverAvailability.js';

// Create driver
export const createDriver = async (req, res) => {
  try {
    let { name, contact, email, password, address, aadharNumber, licenseNumber } = req.body;
    contact = normalizeTo10Digits(contact); // Normalize contact number

    if (!name || !contact) return res.status(400).json({ message: 'Name and contact required' });
    if (!contact) return res.status(400).json({ message: 'Invalid contact number' });

    const exists = await Driver.findOne({ contact });
    if (exists) return res.status(409).json({ message: 'Driver already exists' });

    const driverData = { name, contact, email, address, aadharNumber, licenseNumber, status: 'Available', createdBy: req.user?.id };

    if (password) driverData.password = password;

    // if (req.files) {
    //   if (req.files.photo)
    //     driverData.photo = `/uploads/drivers/${req.files.photo[0].filename}`;
    //   if (req.files.aadharImage)
    //     driverData.aadharImage = `/uploads/drivers/${req.files.aadharImage[0].filename}`;
    //   if (req.files.licenseImage)
    //     driverData.licenseImage = `/uploads/drivers/${req.files.licenseImage[0].filename}`;
    //   if (req.files.policeClearanceImage)
    //     driverData.policeClearanceImage = `/uploads/drivers/${req.files.policeClearanceImage[0].filename}`;
    // }
    if (req.files) {
      const basePath = 'uploads/drivers/';
      if (req.files.photo)
        driverData.photo = `${basePath}${req.files.photo[0].filename}`;
      if (req.files.aadharImage)
        driverData.aadharImage = `${basePath}${req.files.aadharImage[0].filename}`;
      if (req.files.licenseImage)
        driverData.licenseImage = `${basePath}${req.files.licenseImage[0].filename}`;
      if (req.files.policeClearanceImage)
        driverData.policeClearanceImage = `${basePath}${req.files.policeClearanceImage[0].filename}`;
    }



    const driver = new Driver(driverData);
    await driver.save();

    res.status(201).json({ message: 'Driver created successfully', driver });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all drivers with dynamic status and expected availability
export const getDrivers = async (req, res) => {
  try {
    const { startTime, endTime, bookingId } = req.query;
    const drivers = await Driver.find().sort({ createdAt: -1 });

    let checkStart = startTime ? new Date(startTime) : null;
    let checkEnd = endTime ? new Date(endTime) : null;

    // If bookingId provided, get its times
    if (bookingId && !checkStart) {
      const b = await Booking.findById(bookingId);
      if (b) {
        checkStart = b.pickup_datetime || new Date(`${b.date.toISOString().split('T')[0]}T${b.time}`);
        checkEnd = b.drop_datetime;
      }
    }

    const driversWithLogs = await Promise.all(drivers.map(async (driver) => {
      const driverObj = driver.toObject();

      // Get all active assignments for current counting
      const activeRides = await Booking.find({
        driver: driver._id,
        status: { $in: ['Pending', 'Confirmed', 'Started'] }
      }).sort({ pickup_datetime: -1 });

      driverObj.totalAssigned = activeRides.length;

      // Get last ride end time (for sorting)
      const lastRide = activeRides[0];
      driverObj.lastRideEnd = lastRide ? (lastRide.drop_datetime || lastRide.endTime || lastRide.pickup_datetime) : new Date(0);

      // Check for conflict if requested
      if (checkStart) {
        const conflicts = await getDriverConflicts(driver._id, checkStart, checkEnd, bookingId);
        driverObj.isConflicting = conflicts.length > 0;
        driverObj.conflictDetails = conflicts;
        driverObj.status = driverObj.isConflicting ? 'Busy' : 'Available';
      } else {
        // Fallback to simple status
        const isCurrentlyBusy = activeRides.some(r => r.status === 'Started');
        driverObj.status = isCurrentlyBusy ? 'On Trip' : 'Available';
      }

      return driverObj;
    }));

    // Sort Drivers: non-conflicting first, then least assigned, then earliest last ride end (rotation)
    driversWithLogs.sort((a, b) => {
      if (a.isConflicting && !b.isConflicting) return 1;
      if (!a.isConflicting && b.isConflicting) return -1;

      if (a.totalAssigned !== b.totalAssigned) return a.totalAssigned - b.totalAssigned;
      return a.lastRideEnd - b.lastRideEnd;
    });

    res.json({ count: driversWithLogs.length, drivers: driversWithLogs });
  } catch (err) {
    console.error('Error fetching drivers:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update driver
export const updateDriver = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid ID' });

    const updates = { ...req.body };

    // Normalize contact if it's being updated
    if (updates.contact) {
      updates.contact = normalizeTo10Digits(updates.contact);
      if (!updates.contact) {
        return res.status(400).json({ message: 'Invalid contact number' });
      }
    }

    // if (req.files) {
    //   if (req.files.photo)
    //     updates.photo = `/uploads/drivers/${req.files.photo[0].filename}`;
    //   if (req.files.aadharImage)
    //     updates.aadharImage = `/uploads/drivers/${req.files.aadharImage[0].filename}`;
    //   if (req.files.licenseImage)
    //     updates.licenseImage = `/uploads/drivers/${req.files.licenseImage[0].filename}`;
    //   if (req.files.policeClearanceImage)
    //     updates.policeClearanceImage = `/uploads/drivers/${req.files.policeClearanceImage[0].filename}`;
    // }


    if (req.files) {
      const basePath = 'uploads/drivers/';
      if (req.files.photo)
        updates.photo = `${basePath}${req.files.photo[0].filename}`;
      if (req.files.aadharImage)
        updates.aadharImage = `${basePath}${req.files.aadharImage[0].filename}`;
      if (req.files.licenseImage)
        updates.licenseImage = `${basePath}${req.files.licenseImage[0].filename}`;
      if (req.files.policeClearanceImage)
        updates.policeClearanceImage = `${basePath}${req.files.policeClearanceImage[0].filename}`;
    }





    if (updates.password) {
      const salt = await bcrypt.genSalt(10);
      updates.password = await bcrypt.hash(updates.password, salt);
    }

    const driver = await Driver.findByIdAndUpdate(id, updates, { new: true });
    if (!driver) return res.status(404).json({ message: 'Driver not found' });

    res.json({ message: 'Driver updated successfully', driver });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete driver
export const deleteDriver = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Driver.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: 'Driver not found' });

    res.json({ message: 'Driver deleted successfully' });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
};

// Get single driver by ID
export const getDriverById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: 'Invalid ID' });

    const driver = await Driver.findById(id);
    if (!driver) return res.status(404).json({ message: 'Driver not found' });

    res.json({ driver });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get available drivers (not assigned to any Pending or Started booking)
export const getAvailableDrivers = async (req, res) => {
  try {
    // Find all driver IDs that are currently assigned to Pending or Started bookings
    const busyBookings = await Booking.find({
      status: { $in: ['Pending', 'Started'] },
      driver: { $ne: null }
    }).select('driver');

    const busyDriverIds = busyBookings.map(b => b.driver.toString());

    // Get all drivers except those who are busy
    const availableDrivers = await Driver.find({
      _id: { $nin: busyDriverIds }
    }).select('-password');

    res.json({ drivers: availableDrivers });
  } catch (err) {
    console.error('Error fetching available drivers:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

/* ------------------- Create Customer ------------------- */
export const createCustomer = async (req, res) => {
  try {
    let { name, age, contact, pickup, destination, vehicle, vehicleType, date, time } = req.body;
    contact = normalizeTo10Digits(contact); // Normalize contact number

    if (!name || !contact) {
      return res.status(400).json({ message: 'Name and contact number are required' });
    }
    if (!contact) return res.status(400).json({ message: 'Invalid contact number' });


    // Check if customer exists, if so use existing customer
    let customer = await Customer.findOne({ contact });
    let isNewCustomer = false;

    if (!customer) {
      isNewCustomer = true;
      customer = new Customer({
        name,
        age: age || null,
        contact,
        pickup,
        destination,
        vehicle,
        vehicleType,
        createdBy: req.user?.id || null
      });
      await customer.save();
    } else {
      // Update existing customer's details
      customer.name = name || customer.name;
      customer.age = age || customer.age;
      customer.pickup = pickup || customer.pickup;
      customer.destination = destination || customer.destination;
      customer.vehicle = vehicle || customer.vehicle;
      customer.vehicleType = vehicleType || customer.vehicleType;
      await customer.save();
    }

    // Create a booking for this customer
    const booking = new Booking({
      customer: customer._id,
      customerName: customer.name,
      customerContact: customer.contact,
      date: date || new Date().toISOString().split('T')[0],
      time: time || '09:00',
      pickupLocation: pickup || customer.pickup,
      destinationLocation: destination || customer.destination,
      tripType: 'local',
      vehicleType: vehicleType || customer.vehicleType || 'Sedan',
      vehicle: vehicle || customer.vehicle || '',
      status: 'Pending',
      driver: null
    });

    await booking.save();

    res.status(201).json({
      message: isNewCustomer ? 'Customer and booking created successfully' : 'Booking created for existing customer',
      customer,
      booking
    });
  } catch (err) {
    console.error('Error creating customer:', err);
    res.status(500).json({ message: 'Server error while creating customer' });
  }
};

/* ------------------- Get All Customers ------------------- */
export const getCustomers = async (req, res) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });
    res.status(200).json({
      count: customers.length,
      customers
    });
  } catch (err) {
    console.error('Error fetching customers:', err);
    res.status(500).json({ message: 'Server error while fetching customers' });
  }
};

/* ------------------- Update Customer ------------------- */
export const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Normalize contact if it's being updated
    if (updates.contact) {
      updates.contact = normalizeTo10Digits(updates.contact);
      if (!updates.contact) {
        return res.status(400).json({ message: 'Invalid contact number' });
      }
    }

    const customer = await Customer.findByIdAndUpdate(id, updates, { new: true });

    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    res.status(200).json({
      message: 'Customer updated successfully',
      customer
    });
  } catch (err) {
    console.error('Error updating customer:', err);
    res.status(500).json({ message: 'Server error while updating customer' });
  }
};

/* ------------------- Delete Customer ------------------- */
export const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Customer.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    res.status(200).json({
      message: 'Customer deleted successfully'
    });
  } catch (err) {
    console.error('Error deleting customer:', err);
    res.status(500).json({ message: 'Server error while deleting customer' });
  }
};

/* ------------------- Get Customer by Phone ------------------- */
export const getCustomerByPhone = async (req, res) => {
  try {
    const { phone } = req.params;
    const normalizedPhone = normalizeTo10Digits(phone);

    if (!normalizedPhone) {
      return res.status(400).json({ message: 'Invalid phone number' });
    }

    const customer = await Customer.findOne({ contact: normalizedPhone });

    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    res.status(200).json({ customer });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

/* ------------------- WhatsApp ------------------- */
export const sendCustomWhatsApp = async (req, res) => {
  try {
    const { number, message } = req.body;
    if (!number || !message) {
      return res.status(400).json({ message: 'Number and message are required' });
    }

    const result = await whatsappService.sendMessage(number, message);
    if (!result.success && !result.queued) {
      return res.status(500).json({
        message: 'WhatsApp message failed to send.',
        error: result.error
      });
    }

    res.json({
      success: true,
      message: result.queued ? 'Message queued' : 'Message sent successfully',
      ...result
    });
  } catch (err) {
    console.error('Error sending custom WhatsApp:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

export const restartWhatsAppController = async (req, res) => {
  try {
    console.log('[Admin] Requesting WhatsApp restart...');
    await whatsappService.disconnect();
    // Small delay to ensure files are cleared before re-init
    setTimeout(async () => {
      await whatsappService.initialize();
    }, 1000);
    res.json({ success: true, message: 'WhatsApp client restart initiated' });
  } catch (err) {
    console.error('Error restarting WhatsApp:', err);
    res.status(500).json({ message: 'Failed to restart WhatsApp client' });
  }
};
