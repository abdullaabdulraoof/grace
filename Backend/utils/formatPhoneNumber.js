// utils/formatPhoneNumber.js

/**
 * Format phone number for WhatsApp
 * Handles various input formats and converts to WhatsApp format
 * 
 * @param {string} phoneNumber - Phone number in any format
 * @returns {string} - Formatted number (e.g., "919876543210@s.whatsapp.net")
 */
export function formatPhoneNumber(phoneNumber) {
    if (!phoneNumber) return null;

    // Remove all non-numeric characters
    let cleaned = phoneNumber.toString().replace(/\D/g, '');

    // Add country code if missing (assuming India +91)
    // Adjust this logic based on your country
    if (!cleaned.startsWith('91') && cleaned.length === 10) {
        cleaned = '91' + cleaned;
    }

    return cleaned + '@s.whatsapp.net';
}

/**
 * Validate phone number
 * @param {string} phoneNumber - Phone number to validate
 * @returns {boolean} - True if valid
 */
export function isValidPhoneNumber(phoneNumber) {
    if (!phoneNumber) return false;

    const cleaned = phoneNumber.toString().replace(/\D/g, '');

    // Check if it's a valid length (10 digits for India without country code, or 12 with)
    return cleaned.length === 10 || cleaned.length === 12;
}

/**
 * Extract phone number from WhatsApp format
 * @param {string} whatsappNumber - Number in WhatsApp format (e.g., "919876543210@s.whatsapp.net")
 * @returns {string} - Clean phone number (e.g., "919876543210")
 */
export function extractPhoneNumber(whatsappNumber) {
    if (!whatsappNumber) return null;
    return whatsappNumber.replace('@s.whatsapp.net', '');
}

/**
 * Normalize phone number (Removing non-numeric, keeping all digits for international)
 * @param {string} phoneNumber - Any phone number input
 * @returns {string} - Clean phone number
 */
export function normalizeTo10Digits(phoneNumber) {
    if (!phoneNumber) return null;
    const cleaned = phoneNumber.toString().replace(/\D/g, '');

    // If it's a 10 digit number starting with 0, remove the 0 and keep the rest
    if (cleaned.length === 11 && cleaned.startsWith('0')) {
        return cleaned.substring(1);
    }

    // Otherwise keep as is (could be 8, 10, 12 digits)
    return cleaned;
}
