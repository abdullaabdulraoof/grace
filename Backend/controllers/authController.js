// controllers/authController.js
import Admin from '../models/Admin.js';
import Driver from '../models/Driver.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    let user = await Admin.findOne({ email });
    let userType = 'admin';

    if (!user) {
      user = await Driver.findOne({ email });
      userType = 'driver';
    }

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate token
    const token = jwt.sign(
      { id: user._id, role: userType },  // <--- use role here
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );


    res.json({ token, userType, userId: user._id });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
};
