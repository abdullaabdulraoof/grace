import mongoose from 'mongoose';
import Review from './models/Review.js';
import Booking from './models/Booking.js';
import dotenv from 'dotenv';

dotenv.config();

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const allBookings = await Booking.find({});
        const targetBooking = allBookings.find(b => b._id.toString().endsWith('c64d6d'));

        if (!targetBooking) {
            console.log('RESULT: NO_BOOKING_FOUND');
        } else {
            const review = await Review.findOne({ booking: targetBooking._id });
            if (review) {
                console.log('RESULT: REVIEW_FOUND');
                console.log('REVIEW_ID:', review._id);
                console.log('REVIEW_RATING:', review.rating);
            } else {
                console.log('RESULT: NO_REVIEW_FOUND');
            }
        }

    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.disconnect();
    }
};

run();
