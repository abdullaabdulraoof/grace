// controllers/whatsappController.js
import whatsappService from '../services/whatsappService.js';

/**
 * Get QR code for WhatsApp authentication
 */
export const getQRCode = async (req, res) => {
    try {
        const qrCode = whatsappService.getQRCode();

        if (!qrCode) {
            return res.status(404).json({
                message: 'No QR code available. WhatsApp may already be connected.',
                status: whatsappService.getStatus()
            });
        }

        res.json({
            qrCode,
            message: 'Scan this QR code with WhatsApp'
        });
    } catch (error) {
        console.error('Error getting QR code:', error);
        res.status(500).json({
            message: 'Error getting QR code',
            error: error.message
        });
    }
};

/**
 * Get WhatsApp connection status
 */
export const getStatus = async (req, res) => {
    try {
        const status = whatsappService.getStatus();
        res.json(status);
    } catch (error) {
        console.error('Error getting status:', error);
        res.status(500).json({
            message: 'Error getting status',
            error: error.message
        });
    }
};

/**
 * Send WhatsApp message
 */
export const sendMessage = async (req, res) => {
    try {
        const { phoneNumber, message } = req.body;

        if (!phoneNumber || !message) {
            return res.status(400).json({
                message: 'Phone number and message are required'
            });
        }

        const result = await whatsappService.sendMessage(phoneNumber, message);

        if (result.success) {
            res.json({
                message: 'Message sent successfully',
                ...result
            });
        } else if (result.queued) {
            res.status(202).json({
                message: 'Message queued',
                ...result
            });
        } else {
            res.status(500).json({
                message: 'Failed to send message',
                ...result
            });
        }
    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({
            message: 'Error sending message',
            error: error.message
        });
    }
};

/**
 * Disconnect WhatsApp
 */
export const disconnect = async (req, res) => {
    try {
        await whatsappService.disconnect();
        res.json({
            message: 'WhatsApp disconnected successfully'
        });
    } catch (error) {
        console.error('Error disconnecting:', error);
        res.status(500).json({
            message: 'Error disconnecting',
            error: error.message
        });
    }
};

/**
 * Reconnect WhatsApp
 */
export const reconnect = async (req, res) => {
    try {
        console.log('[WhatsApp] Requesting reconnect/restart...');
        await whatsappService.disconnect();
        // Small delay to ensure files are cleared before re-init
        setTimeout(async () => {
            await whatsappService.initialize();
        }, 1000);
        res.json({
            message: 'WhatsApp reconnecting...'
        });
    } catch (error) {
        console.error('Error reconnecting:', error);
        res.status(500).json({
            message: 'Error reconnecting',
            error: error.message
        });
    }
};
