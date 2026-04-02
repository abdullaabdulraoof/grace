import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReviewService } from '../../../services/review.service';
import { ToastService } from '../../../services/toast';

@Component({
    selector: 'app-review-modal',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './review-modal.component.html',
    styleUrls: ['./review-modal.component.css']
})
export class ReviewModalComponent {
    @Input() booking: any; // The booking object to review
    @Output() closeEvent = new EventEmitter<void>();
    @Output() reviewSubmitted = new EventEmitter<any>();

    stars = [1, 2, 3, 4, 5];
    rating = 0;
    hoverRating = 0;
    comment = '';
    isSubmitting = false;

    constructor(
        private reviewService: ReviewService,
        private toastService: ToastService
    ) { }

    setRating(value: number) {
        this.rating = value;
    }

    getRatingText(rating: number): string {
        const texts = ['Very Poor', 'Poor', 'Average', 'Good', 'Excellent'];
        return texts[rating - 1] || '';
    }

    close() {
        this.closeEvent.emit();
    }

    submitReview() {
        if (this.rating === 0) {
            this.toastService.warning('Rating Required', 'Please select a star rating.');
            return;
        }

        if (!this.booking) {
            this.toastService.error('Error', 'Booking information is missing.');
            return;
        }

        this.isSubmitting = true;

        // Handle case where driver might be an object or just an ID string
        const driverId = typeof this.booking.driver === 'object' ? this.booking.driver._id : this.booking.driver;

        const reviewData = {
            bookingId: this.booking._id,
            driverId: driverId,
            rating: this.rating,
            comment: this.comment
        };

        this.reviewService.addReview(reviewData).subscribe({
            next: (res) => {
                this.toastService.success('Thank You!', 'Your review has been submitted.');
                this.reviewSubmitted.emit(res.review);
                this.close();
            },
            error: (err) => {
                console.error('Frontend Review Error:', err);
                const msg = err.error?.message || 'Failed to submit review';
                this.toastService.error('Submission Failed', msg);
                this.isSubmitting = false;
            }
        });
    }
}
