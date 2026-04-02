import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    age: {
      type: Number,
      default: null
    },
    contact: {
      type: String,
      required: true,
      unique: true,
      match: [/^\d{8,15}$/, 'Invalid contact number']
    },
    pickup: {
      type: String,
      trim: true,
      default: ''
    },
    pickupLink: {
      type: String,
      default: ''
    },
    destination: {
      type: String,
      trim: true,
      default: ''
    },
    vehicle: {
      type: String,
      trim: true,
      default: ''
    },
    vehicleType: {
      type: String,
      enum: ['Sedan', 'SUV', 'Hatchback', 'Luxury', 'Mini'],
      default: 'Sedan'
    },
    transmission: {
      type: String,
      enum: ['Manual', 'Automatic'],
      default: 'Manual'
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null
    },
    loginOtp: {
      type: String,
      default: null
    },
    otpExpires: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

const Customer = mongoose.model('Customer', customerSchema);
export default Customer;
