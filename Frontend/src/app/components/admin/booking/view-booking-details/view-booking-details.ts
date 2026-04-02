import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReviewService } from '../../../../services/review.service';
import { BookingService } from '../../../../services/booking';
import { ToastService } from '../../../../services/toast';
import { LucideAngularModule, Star, Trash2 } from 'lucide-angular';
import { SocketService } from '../../../../services/socket.service';
import { Subscription } from 'rxjs';


@Component({
    selector: 'app-view-booking-details',
    standalone: true,
    imports: [CommonModule, DatePipe, SlicePipe, LucideAngularModule, FormsModule],
    templateUrl: './view-booking-details.html',
})
export class ViewBookingDetailsComponent implements OnChanges, OnInit, OnDestroy {
    @Input() booking: any;
    @Output() close = new EventEmitter<void>();

    review: any = null;
    loadingReview = false;
    amountInput: number | null = null;
    savingAmount = false;

    readonly Star = Star;
    readonly Trash2 = Trash2;

    private socketSubscription?: Subscription;

    constructor(
        private reviewService: ReviewService,
        private bookingService: BookingService,
        private toastService: ToastService,
        private socketService: SocketService
    ) { }

    ngOnInit() {
        this.setupSocketListener();
    }

    ngOnDestroy() {
        if (this.socketSubscription) {
            this.socketSubscription.unsubscribe();
        }
    }

    setupSocketListener() {
        this.socketSubscription = this.socketService.listen('notification:admin').subscribe((notification: any) => {
            console.log('ViewBookingDetails: Received admin notification:', notification);

            if (notification.type === 'payment_received' && this.booking && notification.data.bookingId === this.booking._id) {
                console.log('ViewBookingDetails: Real-time update for payment received');
                this.booking.paymentStatus = 'Paid';
                if (notification.data.amount) {
                    this.booking.amount = notification.data.amount;
                    this.amountInput = notification.data.amount;
                }
                if (notification.data.paymentMode) {
                    this.booking.paymentMode = notification.data.paymentMode;
                }
                this.toastService.success('Update', `Payment of ₹${notification.data.amount} received via ${notification.data.paymentMode || 'Cash'} from ${notification.data.customerName}`);
            }
        });
    }

    ngOnChanges(changes: SimpleChanges) {
        if (changes['booking'] && this.booking && this.booking._id) {
            this.loadReview();
            this.amountInput = this.booking.amount || null;
        }
    }

    saveAmount() {
        if (!this.booking || !this.booking._id) return;

        // Allow 0, but not null or undefined if the intention is to set it. 
        // Although usually amount > 0. Let's assume > 0 for now, or allow 0 for free rides?
        // Let's just check for non-null. Use undefined check for safety.
        if (this.amountInput === null || this.amountInput === undefined) {
            this.toastService.error('Error', 'Please enter an amount');
            return;
        }

        this.savingAmount = true;
        this.bookingService.updateBooking(this.booking._id, { amount: this.amountInput })
            .subscribe({
                next: (res) => {
                    this.savingAmount = false;
                    this.toastService.success('Success', 'Amount updated successfully');
                    // Update the local booking object with the response
                    this.booking.amount = this.amountInput;
                    // Update payment status if it exists in response
                    if (res.booking && res.booking.paymentStatus) {
                        this.booking.paymentStatus = res.booking.paymentStatus;
                    }
                },
                error: (err) => {
                    this.savingAmount = false;
                    this.toastService.error('Error', 'Failed to update amount');
                    console.error(err);
                }
            });
    }

    loadReview() {
        console.log('ViewBookingDetails: loadReview called for booking:', this.booking._id);
        this.loadingReview = true;
        this.review = null;
        this.reviewService.getReviewByBooking(this.booking._id).subscribe({
            next: (res) => {
                console.log('ViewBookingDetails: Review loaded:', res);
                this.review = res;
                this.loadingReview = false;
            },
            error: (err) => {
                console.warn('ViewBookingDetails: Failed to load review (or none exists):', err);
                // If 404, it just means no review exists, which is fine
                this.loadingReview = false;
            }
        });
    }

    deleteReview() {
        if (!this.review || !confirm('Are you sure you want to delete this review?')) return;

        this.reviewService.deleteReview(this.review._id).subscribe({
            next: () => {
                this.review = null;
                this.toastService.success('Success', 'Review deleted successfully');
            },
            error: (err) => {
                console.error(err);
                this.toastService.error('Error', 'Failed to delete review');
            }
        });
    }

    // Helper handling Windows file paths for images
    getImageUrl(path: string | undefined): string {
        if (!path) return '';
        if (path.startsWith('http')) return path;
        const normalizedPath = path.replace(/\\/g, '/');
        return `http://localhost:5000/${normalizedPath}`;
    }
}
