// utils/checkDriverAvailability.js
import Booking from '../models/Booking.js';
import { calculateBufferHours } from './calculateBuffer.js';

/**
 * Check if two time windows overlap
 * Formula: (StartA < EndB) AND (EndA > StartB)
 * 
 * @param {Date} startA 
 * @param {Date} endA 
 * @param {Date} startB 
 * @param {Date} endB 
 * @returns {boolean}
 */
export function isOverlap(startA, endA, startB, endB) {
    return (startA < endB) && (endA > startB);
}

/**
 * Get all conflicting bookings for a specific driver and time range
 * 
 * @param {string} driverId - MongoDB ID of the driver
 * @param {Date} start - Start of requested window
 * @param {Date} end - End of requested window (optional)
 * @param {string} excludeBookingId - Current booking ID to ignore (for updates)
 * @returns {Promise<Array>} List of conflicting bookings
 */
export async function getDriverConflicts(driverId, start, end, excludeBookingId = null) {
    if (!driverId || !start) return [];

    // Find all active/pending bookings for this driver
    const query = {
        driver: driverId,
        status: { $in: ['Pending', 'Confirmed', 'Started'] }
    };

    if (excludeBookingId) {
        query._id = { $ne: excludeBookingId };
    }

    const existingRides = await Booking.find(query);
    const conflicts = [];

    const requestedStart = new Date(start);
    const requestedEnd = end ? new Date(end) : null;

    for (const ride of existingRides) {
        let rideStart = ride.pickup_datetime || new Date(ride.date); // Fallback for old records
        let rideEnd = ride.drop_datetime || ride.endTime;

        // If end time is not provided but ride is "Started", it overlaps with everything from its start onward
        if (!rideEnd && ride.status === 'Started') {
            // Effectively busy until manually completed
            // If the requested ride starts after this ride started, it conflicts
            if (requestedStart >= rideStart || (requestedEnd && requestedEnd > rideStart)) {
                conflicts.push(ride);
                continue;
            }
        }

        // If ride has an end time, use it with buffer
        if (rideEnd) {
            const bufferMs = (ride.buffer_hours || 0) * 60 * 60 * 1000;
            const bufferedEnd = new Date(new Date(rideEnd).getTime() + bufferMs);

            // If we have a requested window, check for overlap
            if (requestedEnd) {
                if (isOverlap(requestedStart, requestedEnd, rideStart, bufferedEnd)) {
                    conflicts.push(ride);
                }
            } else {
                // If requested has no end, any overlap with start/end counts
                if (requestedStart < bufferedEnd) {
                    conflicts.push(ride);
                }
            }
        } else if (ride.status === 'Pending') {
            // For pending rides without end dates, we can't accurately check overlap
            // unless we assume a default duration (e.g., 4 hours) or strictly require end dates
            // For now, let's treat them as potential conflicts if the start times are close
            const diffHours = Math.abs(requestedStart - rideStart) / (1000 * 60 * 60);
            if (diffHours < 4) { // Assume 4 hour block if unknown
                conflicts.push(ride);
            }
        }
    }

    return conflicts;
}
