import { DriverPanelService } from './../../../../services/driver/driver';
import { ToastService } from './../../../../services/toast';
import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { NgClass, DatePipe, NgIf, SlicePipe, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReviewService } from '../../../../services/review.service';
import { LucideAngularModule, Star, Clock, MapPin } from 'lucide-angular';

@Component({
  selector: 'app-view-booking',
  standalone: true,
  imports: [NgClass, DatePipe, NgIf, FormsModule, SlicePipe, NgFor, LucideAngularModule],
  templateUrl: './view-booking.html',
})
export class ViewBooking {
  private _booking: any;
  private toastService = inject(ToastService);

  // Modal State
  showActionModal = false;
  actionType: 'start' | 'end' = 'start';
  actionLoading = false;

  // Form Data
  odometerKm: number | null = null;
  odometerImage: File | null = null;

  @Input()
  set booking(value: any) {
    this._booking = value;

    if (!this._booking) {
      console.error('Booking data missing!', value);
      return;
    }

    // Fill defaults
    if (this._booking.startingKm === undefined) this._booking.startingKm = null;
    if (this._booking.endingKm === undefined) this._booking.endingKm = null;
    if (this._booking.startTime === undefined) this._booking.startTime = null;
    if (this._booking.endTime === undefined) this._booking.endTime = null;
    if (this._booking.cancelReason === undefined) this._booking.cancelReason = '';
    if (!this._booking.status) this._booking.status = 'Pending';

    this.loadReview();
  }

  get booking() {
    return this._booking;
  }

  @Output() close = new EventEmitter();
  @Output() update = new EventEmitter();

  // Review
  review: any = null;
  loadingReview = false;
  readonly Star = Star;
  readonly Clock = Clock;
  readonly MapPin = MapPin;

  constructor(
    private driverService: DriverPanelService,
    private reviewService: ReviewService
  ) { }

  loadReview() {
    if (!this.booking || !this.booking._id) return;

    this.loadingReview = true;
    this.review = null;
    this.reviewService.getReviewByBooking(this.booking._id).subscribe({
      next: (res) => {
        this.review = res;
        this.loadingReview = false;
      },
      error: (err) => {
        this.loadingReview = false;
      }
    });
  }

  // Open the nested action modal
  openActionModal(type: 'start' | 'end') {
    this.actionType = type;
    this.odometerKm = null;
    this.odometerImage = null;
    this.showActionModal = true;
  }

  closeActionModal() {
    this.showActionModal = false;
    this.odometerKm = null;
    this.odometerImage = null;
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.odometerImage = file;
    }
  }

  submitAction() {
    if (!this.odometerKm || isNaN(Number(this.odometerKm))) {
      this.toastService.warning('Invalid Input', 'Please enter a valid KM value');
      return;
    }
    if (!this.odometerImage) {
      this.toastService.warning('Image Required', 'Please upload an odometer photo');
      return;
    }

    this.actionLoading = true;
    const formData = new FormData();

    if (this.actionType === 'start') {
      formData.append('startingKm', this.odometerKm.toString());
      formData.append('startTime', new Date().toISOString());
      formData.append('status', 'Started');
      formData.append('startOdometerImage', this.odometerImage);
    } else {
      formData.append('endingKm', this.odometerKm.toString());
      formData.append('endTime', new Date().toISOString());
      formData.append('status', 'Completed');
      formData.append('endOdometerImage', this.odometerImage);
    }

    this.driverService.updateBooking(this.booking._id, formData).subscribe({
      next: (res: any) => {
        // Update local state immediately so UI reflects status change
        this._booking = res.booking;
        this.update.emit(res.booking);
        this.closeActionModal();
        this.actionLoading = false;

        const msg = this.actionType === 'start' ? 'Ride Started!' : 'Ride Completed!';
        const desc = this.actionType === 'start'
          ? `Trip for ${this.booking.customerName} has begun.`
          : `Trip for ${this.booking.customerName} completed successfully!`;

        this.toastService.success(msg, desc);
      },
      error: (err) => {
        console.error(`Error ${this.actionType}ing ride`, err);
        this.actionLoading = false;
        this.toastService.error('Update Failed', 'Failed to update booking. Please try again.');
      },
    });
  }

  cancelRide() {
    const reason = prompt('Reason for cancel?');
    if (!reason?.trim()) {
      this.toastService.warning('Reason Required', 'Please provide a reason for cancellation');
      return;
    }

    // For cancellation, we might not need FormData unless we want to support images there too.
    // Assuming simple JSON update for cancellation based on previous code, 
    // but driverService.updateBooking might expect FormData if we changed it?
    // Let's check driverService. If it handles both, great. 
    // Usually FormData is safer if the backend expects multipart/form-data for this endpoint.
    // But typically cancellation doesn't have an image.
    // Let's stick to the previous simple object update for cancel if possible, 
    // OR construct FormData if the backend requires it for all updates to this endpoint.
    // Given the previous code used JSON for cancel, I'll try that first. 
    // Wait, the previous code in my view_file output (Step 155) used `saveToDb` which used `updateBooking` with a JSON object.
    // So JSON should be fine for cancel.

    const payload = {
      cancelReason: reason.trim(),
      status: 'Canceled'
    };

    this.driverService.updateBooking(this.booking._id, payload).subscribe({
      next: (res: any) => {
        this.update.emit(res.booking);
        this.toastService.info('Ride Canceled', `Trip has been canceled: ${reason}`);
      },
      error: (err) => {
        console.error('Error canceling ride', err);
        this.toastService.error('Update Failed', 'Failed to cancel ride.');
      }
    });
  }

  getImageUrl(path: string | undefined): string {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    // Normalize path: replace backslashes with forward slashes
    const normalizedPath = path.replace(/\\/g, '/');
    return `http://localhost:5000/${normalizedPath}`;
  }

  closeModal() {
    this.close.emit();
  }
}
