import Admin from './models/Admin.js';
import dotenv from 'dotenv';

dotenv.config();

export const seedAdmin = async () => {
  try {
    const existingAdmin = await Admin.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('👑 Admin already exists');
      return;
    }

    const admin = new Admin({ 
      username:  'admin',
      password: 'Admin@123',
      email:  'admin1@example.com',
      phone: process.env.ADMIN_PHONE || '9999999999'
    });

    await admin.save();
    console.log('✅ Default Admin Created Successfully');
  } catch (err) {
    console.error('❌ Error creating admin:', err.message);
  }
};
