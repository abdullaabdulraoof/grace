import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import Driver from '../models/Driver.js';

// Add a new review
export const addReview = async (req, res) => {
    try {
        const { bookingId, driverId, rating, comment } = req.body;
        const customerId = req.user.id; // Token payload uses 'id' not 'userId'

        console.log('Adding Review:', { bookingId, driverId, rating, customerId });

        // 1. Verify Booking exists and is completed
        const booking = await Booking.findOne({
            _id: bookingId,
            customer: customerId,
            status: 'Completed'
        }).populate('driver', 'name contact');

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found or not completed' });
        }

        // 2. Check if review already exists
        const existingReview = await Review.findOne({ booking: bookingId });
        if (existingReview) {
            return res.status(400).json({ message: 'Review already exists for this booking' });
        }

        // 3. Create Review
        const newReview = new Review({
            booking: bookingId,
            customer: customerId,
            driver: driverId,
            rating,
            comment
        });

        await newReview.save();

        // 4. Update booking to track review (Optional but helpful for queries)
        // Since we don't have isRated in schema, we can at least emit notifications
        // The driver and admin should know about the new feedback.

        try {
            const { sendNotification } = await import('../utils/notificationService.js');

            // Notify Driver
            await sendNotification({
                recipientId: driverId,
                role: 'driver',
                type: 'review_submitted',
                message: `You received a ${rating}-star review from ${booking.customerName}`,
                data: {
                    bookingId: booking._id,
                    rating,
                    comment,
                    driverContact: booking.driver?.contact // ✅ Add contact for WhatsApp
                }
            });

            // Notify Admin
            await sendNotification({
                role: 'admin',
                type: 'new_review',
                message: `New ${rating}-star review for driver ${booking.driver?.name || 'Driver'}`,
                data: {
                    bookingId: booking._id,
                    rating,
                    comment
                }
            });
        } catch (notifyErr) {
            console.error('Failed to send review notifications:', notifyErr);
        }

        res.status(201).json({ message: 'Review submitted successfully', review: newReview });

    } catch (error) {
        console.error('Error adding review:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get reviews for a specific driver
export const getDriverReviews = async (req, res) => {
    try {
        const { driverId } = req.params;
        const reviews = await Review.find({ driver: driverId })
            .populate('customer', 'name') // Show customer name
            .sort({ createdAt: -1 }); // Newest first
        res.status(200).json(reviews);
    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get review by booking ID
export const getReviewByBooking = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const review = await Review.findOne({ booking: bookingId })
            .populate('customer', 'name')
            .populate('driver', 'name');

        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }
        res.status(200).json(review);
    } catch (error) {
        console.error('Error fetching review by booking:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Delete review
export const deleteReview = async (req, res) => {
    try {
        const { id } = req.params;
        const review = await Review.findByIdAndDelete(id);

        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }

        res.status(200).json({ message: 'Review deleted successfully' });
    } catch (error) {
        console.error('Error deleting review:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Update review (for customer editing their own review)
export const updateReview = async (req, res) => {
    try {
        const { id } = req.params;
        const { rating, comment } = req.body;
        const customerId = req.user.id;

        // Find the review and verify ownership
        const review = await Review.findById(id);

        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }

        // Check if the review belongs to the customer
        if (review.customer.toString() !== customerId) {
            return res.status(403).json({ message: 'Not authorized to edit this review' });
        }

        // Update the review
        review.rating = rating || review.rating;
        review.comment = comment !== undefined ? comment : review.comment;

        await review.save();

        res.status(200).json({ message: 'Review updated successfully', review });
    } catch (error) {
        console.error('Error updating review:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
