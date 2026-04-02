// routes/v1/adminRoutes.js
import express from 'express';
import {
  createDriver, getDrivers, updateDriver, deleteDriver,
  createCustomer, getCustomers, updateCustomer, deleteCustomer,
  getDriverById,
  getAvailableDrivers,
  getCustomerByPhone
} from '../../controllers/adminController.js';
import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { requireRole } from '../../middlewares/roleMiddleware.js';
import { uploadDriverDocs } from '../../middlewares/uploadMiddleware.js';

const router = express.Router();

// Multer setup is now handled in uploadMiddleware.js

// Admin auth routes (protected routes below)
router.use(authMiddleware, requireRole('admin'));



// Drivers
router.post('/drivers', uploadDriverDocs, createDriver);
router.get('/drivers', getDrivers);
router.get('/drivers/available', getAvailableDrivers);
router.put('/drivers/:id', uploadDriverDocs, updateDriver);
router.delete('/drivers/:id', deleteDriver);
router.get('/drivers/:id', getDriverById);


// Customers
router.post('/customers', createCustomer);
router.get('/customers', getCustomers);
router.get('/customers/phone/:phone', getCustomerByPhone);
router.put('/customers/:id', updateCustomer);
router.delete('/customers/:id', deleteCustomer);

// WhatsApp
import { sendCustomWhatsApp, restartWhatsAppController } from '../../controllers/adminController.js';
router.post('/whatsapp/send', sendCustomWhatsApp);
router.post('/whatsapp/restart', restartWhatsAppController);

export default router;
