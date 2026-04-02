// services/whatsappService.js
import makeWASocket, {
    DisconnectReason,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import qrcode from 'qrcode';
import qrcodeTerminal from 'qrcode-terminal';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * WhatsApp Service - Singleton Pattern
 * Manages a single WhatsApp connection for the entire application
 * Uses Baileys for lightweight, RAM-efficient WhatsApp Web API
 */
class WhatsAppService {
    constructor() {
        // Singleton pattern - return existing instance if already created
        if (WhatsAppService.instance) {
            return WhatsAppService.instance;
        }

        this.sock = null;
        this.io = null;
        this.qrCode = null;
        this.isReady = false;
        this.isConnecting = false;
        this.messageQueue = [];
        this.authFolder = path.join(__dirname, '../auth_info');

        WhatsAppService.instance = this;
    }

    /**
     * Initialize WhatsApp connection
     * @param {import('socket.io').Server} io - Socket.io instance for real-time updates
     */
    async initialize(io = null) {
        if (this.isConnecting) {
            console.log('⚠️ WhatsApp already initializing... skipping call.');
            return;
        }
        if (this.isReady) {
            console.log('✅ WhatsApp already connected and ready.');
            return;
        }

        if (io) this.io = io;
        this.isConnecting = true;
        if (this.io) this.io.emit('whatsapp:status', { status: 'initializing' });

        try {
            // Ensure auth folder exists and is writable
            if (!fs.existsSync(this.authFolder)) {
                fs.mkdirSync(this.authFolder, { recursive: true });
            }

            // Write a test file to verify permissions
            const testFile = path.join(this.authFolder, '.write_test');
            fs.writeFileSync(testFile, Date.now().toString());
            fs.unlinkSync(testFile);
            console.log('✅ Auth folder is writable:', this.authFolder);

            // Load authentication state from files
            const { state, saveCreds } = await useMultiFileAuthState(this.authFolder);

            // Get latest Baileys version
            const { version } = await fetchLatestBaileysVersion();

            this.sock = makeWASocket({
                version,
                auth: {
                    creds: state.creds,
                    keys: makeCacheableSignalKeyStore(state.keys, console)
                },
                browser: ['Grace Admin', 'Desktop', '1.0.0'],
                syncFullHistory: false,
                markOnlineOnConnect: true,
                connectTimeoutMs: 60000,
                defaultQueryTimeoutMs: 60000,
                keepAliveIntervalMs: 20000,
                qrTimeout: 60000, // 1 minute per QR code
            });

            // Event: Connection update
            this.sock.ev.on('connection.update', async (update) => {
                const { connection, lastDisconnect, qr } = update;

                if (qr) {
                    this.qrCode = await qrcode.toDataURL(qr);
                    console.log('📱 QR Code generated');
                    if (this.io) {
                        this.io.emit('whatsapp:qr', this.qrCode);
                        this.io.emit('whatsapp:status', { status: 'qr_ready' });
                    }
                }

                if (connection === 'open') {
                    this.isReady = true;
                    this.isConnecting = false;
                    this.qrCode = null;
                    console.log('✅ WhatsApp connected successfully!');
                    if (this.io) {
                        this.io.emit('whatsapp:ready');
                        this.io.emit('whatsapp:status', { status: 'ready' });
                    }
                    this.processMessageQueue();
                }

                if (connection === 'close') {
                    this.isReady = false;
                    this.isConnecting = false; // Reset so next initialize() can proceed

                    const statusCode = (lastDisconnect?.error instanceof Boom)
                        ? lastDisconnect.error.output.statusCode
                        : null;

                    const reason = lastDisconnect?.error?.message || 'Unknown reason';
                    console.log(`❌ WhatsApp connection closed. Status: ${statusCode}, Reason: ${reason}`);

                    let shouldReconnect = statusCode !== DisconnectReason.loggedOut;

                    // Specific check for QR timeout or "attempts ended" or "Stream Errored"
                    const isQRTimeout = reason.includes('timed out') || reason.includes('ended') || reason.includes('rate-limit');
                    const isStreamError = reason.includes('Stream Errored') || statusCode === 515;

                    if (isQRTimeout || isStreamError) {
                        console.log(`⚠️ ${isQRTimeout ? 'QR Timeout' : 'Stream Error'}. Forcing a clean restart...`);
                        shouldReconnect = true;

                        // For stream errors after pairing, sometimes a fresh start is better
                        if (isStreamError || reason.includes('ended')) {
                            this.sock = null;
                            this.qrCode = null;
                        }
                    }

                    if (this.io) {
                        let userFriendlyReason = reason;
                        if (isQRTimeout) {
                            userFriendlyReason = 'QR code session expired. Re-initializing...';
                        } else if (isStreamError) {
                            userFriendlyReason = 'Connection error (515). Retrying...';
                        }
                        this.io.emit('whatsapp:disconnected', userFriendlyReason);
                        this.io.emit('whatsapp:status', { status: 'disconnected' });
                    }

                    if (shouldReconnect) {
                        const delay = isQRTimeout ? 5000 : 3000;
                        console.log(`🔄 Re-initializing WhatsApp in ${delay / 1000}s...`);
                        setTimeout(() => this.initialize(), delay);
                    } else {
                        console.log('🚫 Logged out or fatal error. Manual intervention required.');
                        this.sock = null;
                        this.disconnect();
                    }
                }
            });

            // Event: Credentials update (save to file)
            this.sock.ev.on('creds.update', async () => {
                try {
                    console.log('💾 Credentials updated, saving state...');
                    await saveCreds();
                } catch (error) {
                    console.error('❌ Failed to save credentials:', error);
                }
            });

            // Handle authenticated event if needed (Baileys doesn't have a direct 'authenticated' event like wwebjs, 
            // but we can emit it when we have the session)
            if (state.creds && state.creds.me) {
                if (this.io) this.io.emit('whatsapp:authenticated');
            }

            // Event: Messages received (optional - for future features)
            this.sock.ev.on('messages.upsert', async ({ messages }) => {
                // Handle incoming messages if needed
                // console.log('Received messages:', messages);
            });

        } catch (error) {
            console.error('Error initializing WhatsApp:', error);
            this.isConnecting = false;
            this.isReady = false;
            if (this.io) this.io.emit('whatsapp:auth_failure', error.message);
        }
    }

    /**
     * Send WhatsApp message
     * @param {string} phoneNumber - Phone number with country code (e.g., "919876543210")
     * @param {string} message - Message text to send
     * @returns {Promise<object>} - Send result
     */
    async sendMessage(phoneNumber, message) {
        try {
            // Check if connected
            if (!this.isReady) {
                console.log('WhatsApp not ready, adding to queue');
                return this.addToQueue(phoneNumber, message);
            }

            // Format phone number: 919876543210 -> 919876543210@s.whatsapp.net
            const formattedNumber = this.formatPhoneNumber(phoneNumber);

            console.log(`[WhatsApp] Sending message to: ${formattedNumber} (original: ${phoneNumber})`);
            console.log(`[WhatsApp] Message: ${message.substring(0, 50)}...`);

            // Send message
            const result = await this.sock.sendMessage(formattedNumber, {
                text: message
            });

            console.log(`✅ [WhatsApp] Message sent successfully to ${phoneNumber}. ID: ${result.key.id}`);
            return {
                success: true,
                messageId: result.key.id,
                timestamp: result.messageTimestamp
            };

        } catch (error) {
            console.error('Error sending WhatsApp message:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Format phone number to WhatsApp format
     * @param {string} phoneNumber - Phone number (e.g., "+919876543210" or "9876543210")
     * @returns {string} - Formatted number (e.g., "919876543210@s.whatsapp.net")
     */
    formatPhoneNumber(phoneNumber) {
        // Remove all non-numeric characters
        let cleaned = phoneNumber.replace(/\D/g, '');

        // Add country code if missing (assuming India +91)
        if (!cleaned.startsWith('91') && cleaned.length === 10) {
            cleaned = '91' + cleaned;
        }

        return cleaned + '@s.whatsapp.net';
    }

    /**
     * Add message to queue if WhatsApp not ready
     */
    addToQueue(phoneNumber, message) {
        this.messageQueue.push({ phoneNumber, message });
        console.log(`Message queued. Queue size: ${this.messageQueue.length}`);
        return {
            success: false,
            queued: true,
            message: 'WhatsApp not connected. Message queued.'
        };
    }

    /**
     * Process queued messages
     */
    async processMessageQueue() {
        if (this.messageQueue.length === 0) return;

        console.log(`Processing ${this.messageQueue.length} queued messages...`);

        while (this.messageQueue.length > 0) {
            const { phoneNumber, message } = this.messageQueue.shift();
            await this.sendMessage(phoneNumber, message);
            // Small delay to prevent rate limiting
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }

    /**
     * Get QR code for authentication
     * @returns {string|null} - QR code data URL
     */
    getQRCode() {
        return this.qrCode;
    }

    /**
     * Get connection status
     * @returns {object} - Status information
     */
    getStatus() {
        let currentStatus = 'disconnected';
        if (this.isReady) currentStatus = 'ready';
        else if (this.isConnecting) currentStatus = 'initializing';
        else if (this.qrCode) currentStatus = 'qr_ready';

        return {
            status: currentStatus,
            isReady: this.isReady,
            isConnecting: this.isConnecting,
            queueSize: this.messageQueue.length,
            hasQR: !!this.qrCode
        };
    }

    /**
     * Disconnect WhatsApp
     */
    async disconnect() {
        console.log('🔄 Disconnecting WhatsApp session...');

        try {
            // 1. Try to logout gracefully (unpairs the device)
            if (this.sock && this.isReady) {
                try {
                    await this.sock.logout();
                } catch (logoutErr) {
                    console.warn('Logout failed or socket already closed:', logoutErr.message);
                }
            }

            // 2. Clear internal state
            this.sock = null;
            this.isReady = false;
            this.isConnecting = false;
            this.qrCode = null;

            // 3. Manually clear auth folder to ensure fresh state
            if (fs.existsSync(this.authFolder)) {
                console.log('🧹 Clearing WhatsApp auth folder:', this.authFolder);
                const files = fs.readdirSync(this.authFolder);
                for (const file of files) {
                    fs.unlinkSync(path.join(this.authFolder, file));
                }
            }

            console.log('✅ WhatsApp disconnected and session cleared');

            if (this.io) {
                this.io.emit('whatsapp:status', { status: 'disconnected' });
            }

            return { success: true };
        } catch (error) {
            console.error('❌ Error during WhatsApp disconnect:', error);
            throw error;
        }
    }
}

// Export singleton instance
const whatsappService = new WhatsAppService();
export default whatsappService;
