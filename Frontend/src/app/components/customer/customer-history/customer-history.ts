import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { LucideAngularModule, MapPin, Clock, Car, Star, ChevronDown, ChevronUp, User, Pencil, Trash2, AlertCircle } from 'lucide-angular';
import { environment } from '../../../../environments/environment';
import { ViewDriverProfileComponent } from '../view-driver-profile/view-driver-profile';
import { ReviewModalComponent } from '../review-modal/review-modal.component';
import { SocketService } from './../../../services/socket.service';
import { Subscription } from 'rxjs';
import { BookingService } from '../../../services/booking';
import { ToastService } from '../../../services/toast';
import { AddCustomer } from '../../home/add-customer/add-customer';

@Component({
    selector: 'app-customer-history',
    standalone: true,
    imports: [NgFor, NgIf, NgClass, DatePipe, LucideAngularModule, ViewDriverProfileComponent, ReviewModalComponent, AddCustomer],
    templateUrl: './customer-history.html',
    styleUrls: ['./customer-history.css']
})
export class CustomerHistory implements OnInit, OnDestroy {
    bookings: any[] = [];
    pendingRequests: any[] = []; // Bookings without driver assigned
    rideHistory: any[] = []; // Bookings with driver (completed, started, etc.)
    loading = true;
    expandedBooking: string | null = null;
    activeTab: 'pending' | 'history' = 'pending';
    showDriverProfile = false;

    selectedDriverId: string | null = null;
    showReviewModal = false;
    selectedBookingForReview: any = null;

    // Edit logic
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
    readonly Star = Star;
    readonly ChevronDown = ChevronDown;
    readonly ChevronUp = ChevronUp;
    readonly User = User;
    readonly Pencil = Pencil;
    readonly Trash2 = Trash2;
    readonly AlertCircle = AlertCircle;

    constructor(private http: HttpClient) { }

    ngOnInit() {
        this.loadBookings();

        // Subscribe to updates
        this.socketSub = this.socketService.listen('notification:customer').subscribe((notification: any) => {
            if (['booking_confirmed', 'ride_started', 'ride_completed', 'ride_cancelled', 'driver_assigned', 'bill_updated', 'payment_success'].includes(notification.type)) {
                this.loadBookings();
            }
        });
    }

    ngOnDestroy() {
        if (this.socketSub) this.socketSub.unsubscribe();
    }

    loadBookings() {
        const customerData = localStorage.getItem('customerData');
        if (!customerData) {
            this.loading = false;
            return;
        }

        const customer = JSON.parse(customerData);

        this.http.get<any[]>(`${environment.apiUrl}/v1/customer/bookings/${customer._id}`).subscribe({
            next: (bookings) => {
                this.bookings = bookings;
                // Pending Requests: Status is Pending or Started (not completed yet)
                this.pendingRequests = bookings.filter(b =>
                    b.status === 'Pending' || b.status === 'Started'
                );
                // Ride History: Completed or Canceled rides only
                this.rideHistory = bookings.filter(b =>
                    b.status === 'Completed' || b.status === 'Canceled' || b.status === 'Cancelled'
                );
                this.loading = false;
            },
            error: (err) => {
                console.error('Error loading bookings:', err);
                this.loading = false;
                this.bookings = [];
            }
        });
    }

    switchTab(tab: 'pending' | 'history') {
        this.activeTab = tab;
    }

    toggleExpand(bookingId: string) {
        this.expandedBooking = this.expandedBooking === bookingId ? null : bookingId;
    }

    getStatusColor(status: string): string {
        switch (status?.toLowerCase()) {
            case 'completed': return 'bg-green-100 text-green-700 border-green-200';
            case 'started': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'pending': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case 'canceled':
            case 'cancelled': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-gray-100 text-gray-700 border-gray-200';
        }
    }

    getStatusIcon(status: string) {
        switch (status?.toLowerCase()) {
            case 'completed': return this.Star;
            case 'started': return this.Car;
            case 'pending': return this.Clock;
            default: return this.Clock;
        }
    }

    viewDriverProfile(driverId: string) {
        if (driverId) {
            this.selectedDriverId = driverId;
            this.showDriverProfile = true;
        }
    }

    closeDriverProfile() {
        this.showDriverProfile = false;
        this.selectedDriverId = null;
    }


    openReviewModal(booking: any) {
        this.selectedBookingForReview = booking;
        this.showReviewModal = true;
    }

    closeReviewModal() {
        this.showReviewModal = false;
        this.selectedBookingForReview = null;
    }

    onReviewSubmitted(review: any) {
        // review contains the review object, with review.booking being the booking ID
        const bookingId = review.booking;
        const booking = this.rideHistory.find(b => b._id === bookingId);
        if (booking) {
            booking.hasReview = true;
        }
        // Optionally reload to ensure fresh state
        // this.loadBookings();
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
            time: booking.time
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
            time: formData.time
        };
        this.bookingService.updateBooking(this.editingBooking._id, updateData).subscribe({
            next: () => {
                this.toastService.success('Success', 'Ride updated successfully');
                this.closeEditModal();
                this.loadBookings();
            },
            error: (err) => this.toastService.error('Error', 'Failed to update ride')
        });
    }

    cancelBooking(booking: any) {
        if (!confirm('Are you sure you want to cancel this request?')) return;
        this.bookingService.updateBooking(booking._id, { status: 'Cancelled' }).subscribe({
            next: () => {
                this.toastService.success('Success', 'Ride request canceled');
                this.loadBookings();
            },
            error: (err) => this.toastService.error('Error', 'Failed to cancel ride')
        });
    }


    closeEditModal() {
        this.showEditModal = false;
        this.editingBooking = null;
        this.editBookingData = null;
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
}
