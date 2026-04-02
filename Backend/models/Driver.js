import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const driverSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  contact: { type: String, required: true, unique: true, match: [/^\d{8,15}$/, 'Invalid contact number'] },
  email: { type: String, trim: true },
  password: { type: String },
  address: { type: String },
  photo: { type: String },
  aadharNumber: { type: String },
  aadharImage: { type: String },
  licenseNumber: { type: String },
  licenseImage: { type: String },
  policeClearanceImage: { type: String },
  status: { type: String, enum: ['Available', 'On Trip'], default: 'Available' },
  role: { type: String, default: 'driver' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
}, { timestamps: true });

// Hash password before saving if present
driverSchema.pre('save', async function (next) {
  if (!this.password || !this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

const Driver = mongoose.model('Driver', driverSchema);
export default Driver;
