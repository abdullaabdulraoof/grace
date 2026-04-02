// models/Booking.js
import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    // Customer details (embedded)
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerContact: {
      type: String,
      required: true,
    },
    // Trip details
    date: {
      type: Date,
      required: true,
    },
    time: {
      type: String,
      required: true,
    },
    pickupLocation: {
      type: String,
      required: true,
      trim: true,
    },
    pickupLink: {
      type: String,
      default: '',
    },
    destinationLocation: {
      type: String,
      required: true,
      trim: true,
    },
    tripType: {
      type: String,
      enum: ['local', 'outstation'],
      default: 'local',
    },
    expectedTime: {
      type: String, // e.g. "16:00" or "2 hours"
      default: '',
    },
    expectedDays: {
      type: Number,
      default: 0,
    },
    // NEW: Unified datetime fields
    pickup_datetime: {
      type: Date,
      required: false, // Optional for backward compatibility
    },
    drop_datetime: {
      type: Date,
      required: false, // Optional for backward compatibility
    },
    distance_km: {
      type: Number,
      default: 0,
    },
    buffer_hours: {
      type: Number,
      default: 0, // Auto-calculated based on distance
    },
    vehicleType: {
      type: String,
      enum: ['Sedan', 'SUV', 'Hatchback', 'Luxury', 'Mini', 'Auto'],
      default: 'Sedan',
    },
    vehicle: {
      type: String,
      default: '',
    },
    // Driver assignment
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: false,
    },
    // Trip tracking
    startingKm: {
      type: Number,
      default: null,
    },
    endingKm: {
      type: Number,
      default: null,
    },
    startTime: {
      type: Date,
      default: null,
    },
    endTime: {
      type: Date,
      default: null,
    },
    totalTimeTaken: {
      type: String,
      default: '',
    },
    totalDistance: {
      type: Number,
      default: 0
    },
    // Odometer Images
    startOdometerImage: {
      type: String,
      default: ''
    },
    endOdometerImage: {
      type: String,
      default: ''
    },
    // Status
    status: {
      type: String,
      enum: ['Pending', 'Started', 'Completed', 'Canceled'],
      default: 'Pending',
    },
    otp: {
      type: String,
      default: '',
    },
    cancelReason: {
      type: String,
      default: '',
    },
    // Payment
    amount: {
      type: Number,
      default: null,
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid'],
      default: 'Pending'
    },
    paymentMode: {
      type: String,
      enum: ['Cash', 'UPI', ''],
      default: ''
    },
    // Admin who created
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
    },
  },
  { timestamps: true }
);

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
