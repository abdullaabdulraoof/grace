import express from 'express';
import { verifyDriver } from '../../middlewares/authMiddleware.js';
import {
    driverLogin,
    getOwnProfile,
    updateDriverProfile,
    verifyPassword,
    getDriverBookings,
    updateDriverBooking
} from '../../controllers/driverController.js';

import { uploadOdometerImages } from '../../middlewares/uploadMiddleware.js';

const router = express.Router();

router.post('/login', driverLogin);
router.get('/profile', verifyDriver, getOwnProfile);
router.put('/profile', verifyDriver, updateDriverProfile);
router.post('/verify-password', verifyDriver, verifyPassword);
router.get('/bookings', verifyDriver, getDriverBookings);
router.put('/bookings/:id', verifyDriver, uploadOdometerImages, updateDriverBooking);

export default router;
