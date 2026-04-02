import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { LucideAngularModule, MapPin, Clock, Car, User, Phone, Star, CheckCircle, Pencil, Trash2 } from 'lucide-angular';
import { environment } from '../../../../environments/environment';
import { SocketService } from '../../../services/socket.service';
import { BookingService } from '../../../services/booking';
import { ToastService } from '../../../services/toast';
import { ReviewModalComponent } from '../review-modal/review-modal.component';
import { AddCustomer } from '../../home/add-customer/add-customer';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-my-ride',
  standalone: true,
  imports: [NgIf, NgClass, DatePipe, LucideAngularModule, ReviewModalComponent, AddCustomer],
  templateUrl: './my-ride.html',
  styleUrls: ['./my-ride.css']
})
export class MyRideComponent implements OnInit, OnDestroy {
  currentRide: any = null;
  completedRide: any = null;
  loading = true;
  showReviewModal = false;
  showBookingModal = false;
  customerData: any = null;
  showEditModal = false;
  editingBooking: any = null;
  editBookingData: any = null;

  private socketService = inject(SocketService);
  private bookingService = inject(BookingService);
  private toastService = inject(ToastService);
  private socketSub?: Subscription;

  // Icons
  readonly MapPin = MapPin;
  readonly Clock = Clock;
  readonly Car = Car;
  readonly User = User;
  readonly Phone = Phone;
  readonly Star = Star;
  readonly CheckCircle = CheckCircle;
  readonly Pencil = Pencil;
  readonly Trash2 = Trash2;

  constructor(private http: HttpClient) {
    // Load customer data for booking modal
    const data = localStorage.getItem('customerData');
    if (data) {
      this.customerData = JSON.parse(data);
    }
  }

  ngOnInit() {
    this.loadCurrentRide();

    // Subscribe to updates
    this.socketSub = this.socketService.listen('notification:customer').subscribe((notification: any) => {
      if (['booking_confirmed', 'ride_started', 'ride_completed', 'driver_assigned', 'bill_updated', 'payment_success'].includes(notification.type)) {
        this.loadCurrentRide();
      }
    });
  }

  ngOnDestroy() {
    if (this.socketSub) this.socketSub.unsubscribe();
  }

  loadCurrentRide() {
    const customerData = localStorage.getItem('customerData');
    if (!customerData) {
      this.loading = false;
      return;
    }

    const customer = JSON.parse(customerData);

    this.http.get<any[]>(`${environment.apiUrl}/v1/customer/bookings/${customer._id}`).subscribe({
      next: (bookings) => {
        // Get the most recent active ride (Pending or Started)
        this.currentRide = bookings.find(b =>
          b.status === 'Pending' || b.status === 'Started'
        ) || null;

        // Get the most recent completed ride (for payment/review)
        const completed = bookings.filter(b => b.status === 'Completed')
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

        if (completed) {
          // Check if review exists for this booking
          this.http.get(`${environment.apiUrl}/v1/reviews/booking/${completed._id}`).subscribe({
            next: (review) => {
              // Review exists, check if payment is also done
              if (completed.paymentStatus === 'Paid') {
                // Both payment and review done, don't show the card
                this.completedRide = null;
              } else {
                // Review done but payment pending, still show for payment
                this.completedRide = completed;
              }
            },
            error: () => {
              // No review exists, show the card if payment is not done OR review is not done
              if (!completed.paymentStatus || completed.paymentStatus !== 'Paid') {
                this.completedRide = completed;
              } else {
                // Payment done but no review, still show for review
                this.completedRide = completed;
              }
            }
          });
        } else {
          this.completedRide = null;
        }

        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading current ride:', err);
        this.loading = false;
      }
    });
  }


  openReviewModal() {
    this.showReviewModal = true;
  }

  closeReviewModal() {
    this.showReviewModal = false;
  }

  onReviewSubmitted(review: any) {
    this.toastService.success('Success', 'Thank you for your feedback!');
    this.closeReviewModal();
    this.loadCurrentRide();
  }

  formatTime(time: string): string {
    if (!time) return '';
    const parts = time.split(':');
    if (parts.length < 2) return time;

    const hours = parseInt(parts[0], 10);
    const minutes = parts[1];

    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h12 = hours % 12 || 12;

    return `${h12}:${minutes} ${ampm}`;
  }

  getStatusColor(status: string): string {
    switch (status?.toLowerCase()) {
      case 'started': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'pending': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'completed': return 'bg-green-100 text-green-700 border-green-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  }

  bookNewRide() {
    this.showBookingModal = true;
  }

  closeBookingModal() {
    this.showBookingModal = false;
  }

  handleBookingSubmit(formData: any) {
    const bookingDate = formData.date || new Date().toISOString().split('T')[0];
    const bookingTime = formData.time || new Date().toTimeString().slice(0, 5);

    const bookingData = {
      customerId: this.customerData?._id,
      customerName: formData.name || this.customerData?.name,
      customerContact: formData.contact,
      customerAge: formData.age || null,
      date: bookingDate,
      time: bookingTime,
      pickupLocation: formData.pickup,
      pickupLink: formData.pickupLink || '',
      destinationLocation: formData.destination,
      tripType: 'local',
      vehicleType: formData.vehicleType || 'Sedan',
      vehicle: formData.vehicle || '',
      driverId: null,
      status: 'Pending'
    };

    this.bookingService.createBooking(bookingData).subscribe({
      next: (res) => {
        this.toastService.success(
          'Booking Request Submitted!',
          `Your ride from ${formData.pickup} to ${formData.destination} has been requested.`
        );
        this.showBookingModal = false;
        this.loadCurrentRide(); // Refresh to show the new booking
      },
      error: (err) => {
        console.error('Error creating booking:', err);
        this.toastService.error(
          'Booking Failed',
          err.error?.message || 'Failed to create booking. Please try again.'
        );
      }
    });
  }

  editBooking(booking: any) {
    this.editingBooking = booking;
    let dateStr = booking.date;
    if (dateStr && new Date(dateStr).toString() !== 'Invalid Date') {
      dateStr = new Date(dateStr).toISOString().split('T')[0];
    }
    this.editBookingData = {
      name: booking.customerName,
      contact: booking.customerContact,
      pickup: booking.pickupLocation,
      pickupLink: booking.pickupLink || '',
      destination: booking.destinationLocation,
      vehicleType: booking.vehicleType,
      date: dateStr,
      time: booking.time,
      vehicle: booking.vehicle
    };
    this.showEditModal = true;
  }

  handleEditSubmit(formData: any) {
    const updateData = {
      pickupLocation: formData.pickup,
      pickupLink: formData.pickupLink || '',
      destinationLocation: formData.destination,
      vehicleType: formData.vehicleType,
      date: formData.date,
      time: formData.time,
      vehicle: formData.vehicle
    };
    this.bookingService.updateBooking(this.editingBooking._id, updateData).subscribe({
      next: () => {
        this.toastService.success('Success', 'Ride updated successfully');
        this.closeEditModal();
        this.loadCurrentRide();
      },
      error: (err) => this.toastService.error('Error', 'Failed to update ride')
    });
  }

  closeEditModal() {
    this.showEditModal = false;
    this.editingBooking = null;
    this.editBookingData = null;
  }

  cancelBooking(booking: any) {
    if (!confirm('Are you sure you want to cancel this ride?')) return;
    this.bookingService.updateBooking(booking._id, { status: 'Cancelled' }).subscribe({
      next: () => {
        this.toastService.success('Success', 'Ride cancelled successfully');
        this.loadCurrentRide();
      },
      error: (err) => this.toastService.error('Error', 'Failed to cancel ride')
    });
  }
}
