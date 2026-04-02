import express from 'express';
import { addReview, getDriverReviews, getReviewByBooking, deleteReview, updateReview } from '../../controllers/reviewController.js';
import { authMiddleware } from '../../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/add', authMiddleware, addReview);
router.get('/driver/:driverId', authMiddleware, getDriverReviews);
router.get('/booking/:bookingId', authMiddleware, getReviewByBooking);
router.put('/:id', authMiddleware, updateReview);
router.delete('/:id', authMiddleware, deleteReview);

export default router;
