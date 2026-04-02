import { Component, OnInit } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { LucideAngularModule, Star, Send, CheckCircle, MessageSquare, Pencil, Trash2, Car, AlertCircle, User } from 'lucide-angular';
import { environment } from '../../../../environments/environment';
import { ReviewService } from '../../../services/review.service';
import { ToastService } from '../../../services/toast';

@Component({
  selector: 'app-customer-feedback',
  standalone: true,
  imports: [NgFor, NgIf, DatePipe, ReactiveFormsModule, FormsModule, LucideAngularModule],
  templateUrl: './customer-feedback.html',
  styleUrls: ['./customer-feedback.css']
})
export class CustomerFeedback implements OnInit {
  feedbackForm!: FormGroup;
  completedBookings: any[] = [];
  myReviews: any[] = [];
  loading = true;
  submitting = false;
  successMessage = '';
  errorMessage = '';
  selectedRating = 0;
  hoverRating = 0;

  // Edit modal state
  showEditModal = false;
  editingReview: any = null;
  editRating = 0;
  editComment = '';
  editHoverRating = 0;
  editSubmitting = false;

  // Icons
  readonly Star = Star;
  readonly Send = Send;
  readonly CheckCircle = CheckCircle;
  readonly MessageSquare = MessageSquare;
  readonly Pencil = Pencil;
  readonly Trash2 = Trash2;
  readonly Car = Car;
  readonly AlertCircle = AlertCircle;
  readonly User = User;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private route: ActivatedRoute,
    private reviewService: ReviewService,
    private toastService: ToastService
  ) {
    this.feedbackForm = this.fb.group({
      bookingId: ['', Validators.required],
      rating: [0, [Validators.required, Validators.min(1), Validators.max(5)]],
      comment: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  ngOnInit() {
    this.loadCompletedBookings();
    this.loadMyReviews();

    // Check if bookingId is passed in query params
    this.route.queryParams.subscribe(params => {
      if (params['bookingId']) {
        this.feedbackForm.patchValue({ bookingId: params['bookingId'] });
      }
    });
  }

  loadCompletedBookings() {
    const customerData = localStorage.getItem('customerData');
    if (!customerData) {
      this.loading = false;
      return;
    }

    const customer = JSON.parse(customerData);

    this.http.get<any[]>(`${environment.apiUrl}/v1/customer/bookings/${customer._id}`).subscribe({
      next: (bookings) => {
        // Filter only completed bookings
        let completed = bookings.filter(b => b.status === 'Completed');

        // If reviews are already loaded, filter out reviewed ones
        if (this.myReviews.length > 0) {
          const reviewedBookingIds = this.myReviews.map(r => r.booking && (r.booking._id || r.booking));
          completed = completed.filter(b => !reviewedBookingIds.includes(b._id));
        }

        this.completedBookings = completed;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading bookings:', err);
        this.loading = false;
      }
    });
  }

  loadMyReviews() {
    const customerData = localStorage.getItem('customerData');
    if (!customerData) return;

    const customer = JSON.parse(customerData);

    this.http.get<any[]>(`${environment.apiUrl}/v1/customer/reviews/${customer._id}`).subscribe({
      next: (reviews) => {
        this.myReviews = reviews;
        // Filter out bookings that are already reviewed
        if (this.completedBookings.length > 0) {
          const reviewedBookingIds = reviews.map(r => r.booking && (r.booking._id || r.booking));
          this.completedBookings = this.completedBookings.filter(b => !reviewedBookingIds.includes(b._id));
        }
      },
      error: (err) => {
        console.error('Error loading reviews:', err);
        // Mock reviews for display
        this.myReviews = [];
      }
    });
  }

  setRating(rating: number) {
    this.selectedRating = rating;
    this.feedbackForm.patchValue({ rating });
  }

  onHover(rating: number) {
    this.hoverRating = rating;
  }

  onLeave() {
    this.hoverRating = 0;
  }

  submitFeedback() {
    if (this.feedbackForm.invalid || this.selectedRating === 0) {
      if (this.selectedRating === 0) {
        this.errorMessage = 'Please select a rating';
      }
      this.feedbackForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const customerData = localStorage.getItem('customerData');
    if (!customerData) return;

    const customer = JSON.parse(customerData);
    const feedbackData = {
      ...this.feedbackForm.value,
      customerId: customer._id
    };

    this.http.post(`${environment.apiUrl}/v1/customer/feedback`, feedbackData).subscribe({
      next: (res) => {
        this.submitting = false;
        this.successMessage = 'Thank you for your feedback!';
        this.feedbackForm.reset();
        this.selectedRating = 0;
        this.loadMyReviews();

        // Remove from completed bookings
        this.completedBookings = this.completedBookings.filter(
          b => b._id !== feedbackData.bookingId
        );
      },
      error: (err) => {
        this.submitting = false;
        this.errorMessage = 'Failed to submit feedback. Please try again.';
        console.error('Feedback error:', err);
      }
    });
  }

  getRatingText(rating: number): string {
    switch (rating) {
      case 1: return 'Poor';
      case 2: return 'Fair';
      case 3: return 'Good';
      case 4: return 'Very Good';
      case 5: return 'Excellent';
      default: return 'Rate your experience';
    }
  }

  // Edit Review
  openEditModal(review: any) {
    this.editingReview = review;
    this.editRating = review.rating;
    this.editComment = review.comment || '';
    this.showEditModal = true;
  }

  closeEditModal() {
    this.showEditModal = false;
    this.editingReview = null;
    this.editRating = 0;
    this.editComment = '';
    this.editHoverRating = 0;
  }

  setEditRating(rating: number) {
    this.editRating = rating;
  }

  onEditHover(rating: number) {
    this.editHoverRating = rating;
  }

  onEditLeave() {
    this.editHoverRating = 0;
  }

  submitEditReview() {
    if (!this.editingReview || this.editRating === 0) {
      this.toastService.warning('Rating Required', 'Please select a star rating.');
      return;
    }

    this.editSubmitting = true;

    this.reviewService.updateReview(this.editingReview._id, {
      rating: this.editRating,
      comment: this.editComment
    }).subscribe({
      next: (res) => {
        this.toastService.success('Updated', 'Your review has been updated.');
        this.editSubmitting = false;
        this.closeEditModal();
        this.loadMyReviews();
      },
      error: (err) => {
        console.error('Error updating review:', err);
        this.toastService.error('Error', err.error?.message || 'Failed to update review.');
        this.editSubmitting = false;
      }
    });
  }

  // Delete Review
  deleteReview(review: any) {
    if (!confirm('Are you sure you want to delete this review?')) return;

    this.reviewService.deleteReview(review._id).subscribe({
      next: () => {
        this.toastService.success('Deleted', 'Review has been deleted.');
        this.loadMyReviews();
        this.loadCompletedBookings(); // Reload in case user wants to re-review
      },
      error: (err) => {
        console.error('Error deleting review:', err);
        this.toastService.error('Error', 'Failed to delete review.');
      }
    });
  }
}
