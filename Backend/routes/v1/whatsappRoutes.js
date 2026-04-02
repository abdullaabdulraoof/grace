// routes/v1/whatsappRoutes.js
import express from 'express';
import {
    getQRCode,
    getStatus,
    sendMessage,
    disconnect,
    reconnect
} from '../../controllers/whatsappController.js';
import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { requireRole } from '../../middlewares/roleMiddleware.js';

const router = express.Router();

// All routes require admin authentication
router.use(authMiddleware);
router.use(requireRole('admin'));

/**
 * @route   GET /api/v1/whatsapp/qr
 * @desc    Get QR code for WhatsApp authentication
 * @access  Admin only
 */
router.get('/qr', getQRCode);

/**
 * @route   GET /api/v1/whatsapp/status
 * @desc    Get WhatsApp connection status
 * @access  Admin only
 */
router.get('/status', getStatus);

/**
 * @route   POST /api/v1/whatsapp/send
 * @desc    Send WhatsApp message
 * @access  Admin only
 * @body    { phoneNumber: string, message: string }
 */
router.post('/send', sendMessage);

/**
 * @route   POST /api/v1/whatsapp/disconnect
 * @desc    Disconnect WhatsApp
 * @access  Admin only
 */
router.post('/disconnect', disconnect);

/**
 * @route   POST /api/v1/whatsapp/reconnect
 * @desc    Reconnect WhatsApp
 * @access  Admin only
 */
router.post('/reconnect', reconnect);

export default router;
