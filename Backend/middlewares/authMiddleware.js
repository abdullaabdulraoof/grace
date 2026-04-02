import jwt from 'jsonwebtoken';
import Driver from '../models/Driver.js';
import { verifyToken } from '../utils/tokenUtils.js';

export const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.cookies?.token;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;
    if (!token) return res.status(401).json({ message: 'Unauthorized: No token' });

    const decoded = verifyToken(token);
    req.user = decoded;  // { id, role, iat, exp }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Unauthorized: Invalid token' });
  }
};

export const verifyDriver = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'No token provided' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const driver = await Driver.findById(decoded.id);
    if (!driver) return res.status(401).json({ message: 'Unauthorized' });

    req.user = driver;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token invalid' });
  }
};