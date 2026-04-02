import Booking from '../models/Booking.js';

/**
 * Get bookings for calendar view within a date range
 * Query params: start (ISO date), end (ISO date)
 */
export const getCalendarBookings = async (req, res) => {
    try {
        const { start, end } = req.query;

        if (!start || !end) {
            return res.status(400).json({ message: 'Start and end dates are required' });
        }

        // Create Date objects from the query parameters
        // The frontend sends format like '2025-12-01T00:00:00.000Z'
        const startDate = new Date(start);
        startDate.setHours(0, 0, 0, 0);

        const endDate = new Date(end);
        endDate.setHours(23, 59, 59, 999);

        console.log(`[Calendar] Fetching bookings from ${startDate.toISOString()} to ${endDate.toISOString()}`);

        const bookings = await Booking.find({
            date: {
                $gte: startDate,
                $lte: endDate
            }
        })
            .populate('driver', 'name contact')
            .populate('customer', 'name contact text')
            .sort({ date: 1, time: 1 });

        console.log(`[Calendar] Found ${bookings.length} raw bookings`);

        // Format bookings for calendar
        const calendarEvents = [];

        for (const booking of bookings) {
            try {
                // Format date as YYYY-MM-DD for frontend
                const bookingDate = new Date(booking.date);
                if (isNaN(bookingDate.getTime())) {
                    console.warn(`[Calendar] Invalid date for booking ${booking._id}`);
                    continue;
                }

                const dateStr = bookingDate.toISOString().split('T')[0];

                // Combine date and time to create start datetime
                // Ensure time is in 24h format HH:MM
                let timeStr = booking.time || '00:00';
                if (timeStr.includes('AM') || timeStr.includes('PM')) {
                    // Simple conversion if needed, but assuming HH:MM for now
                    // If your system uses AM/PM, you might need a helper here
                }

                // If it's just H:MM, pad it
                if (timeStr.length === 4 && timeStr.includes(':')) {
                    timeStr = '0' + timeStr;
                }

                // Create a valid ISO-like string for parsing
                const startISO = `${dateStr}T${timeStr}:00`;
                let startDateTime = new Date(startISO);

                if (isNaN(startDateTime.getTime())) {
                    // Fallback to just the date if time is weird
                    startDateTime = new Date(dateStr);
                }

                // Estimate end time (add 2 hours by default)
                const endDateTime = new Date(startDateTime);
                endDateTime.setHours(endDateTime.getHours() + 2);

                calendarEvents.push({
                    id: booking._id,
                    title: `${booking.customerName || booking.customer?.name || 'Unknown'} - ${booking.driver?.name || 'Unassigned'}`,
                    start: startDateTime.toISOString(),
                    end: endDateTime.toISOString(),
                    extendedProps: {
                        date: dateStr,
                        time: booking.time,
                        status: booking.status,
                        driver: {
                            name: booking.driver?.name || 'Unassigned',
                            contact: booking.driver?.contact || ''
                        },
                        customer: {
                            name: booking.customerName || booking.customer?.name || 'Unknown',
                            contact: booking.customerContact || booking.customer?.contact || ''
                        },
                        pickupLocation: booking.pickupLocation,
                        destinationLocation: booking.destinationLocation,
                        vehicleType: booking.vehicleType,
                        tripType: booking.tripType
                    }
                });
            } catch (innerErr) {
                console.error(`[Calendar] Error processing booking ${booking._id}:`, innerErr);
            }
        }

        console.log(`[Calendar] Returning ${calendarEvents.length} formatted events`);
        res.status(200).json(calendarEvents);
    } catch (err) {
        console.error('Calendar bookings error:', err);
        res.status(500).json({ message: err.message });
    }
};
