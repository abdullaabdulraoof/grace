// utils/calculateBuffer.js

/**
 * Calculate buffer hours based on distance
 * Buffer time accounts for rest, return journey, and traffic
 * 
 * @param {number} distanceKm - Distance in kilometers
 * @returns {number} Buffer hours to add after drop time
 */
export function calculateBufferHours(distanceKm) {
    if (!distanceKm || distanceKm <= 0) return 0;

    if (distanceKm > 500) return 12;  // Long distance (500+ km)
    if (distanceKm > 200) return 6;   // Medium distance (200-500 km)
    if (distanceKm > 100) return 3;   // Short outstation (100-200 km)
    return 1;                         // Local with buffer (< 100 km)
}
