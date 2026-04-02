import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe, TitleCasePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { LucideAngularModule, MapPin, Clock, Car, User, Phone, CheckCircle, Navigation, Camera, Ruler, Star, Trash2, X, XCircle, Banknote, Wallet, Calendar, Timer } from 'lucide-angular';
import { environment } from '../../../../environments/environment';
import { SocketService } from '../../../services/socket.service';
import { BookingService } from '../../../services/booking';
import { DriverService } from '../../../services/drivers';
import { ToastService } from '../../../services/toast';
import { Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-driver-current-ride',
    standalone: true,
    imports: [NgIf, NgFor, LucideAngularModule, FormsModule, TitleCasePipe, DatePipe],
    templateUrl: './driver-current-ride.html',
    styleUrls: ['./driver-current-ride.css']
})
export class DriverCurrentRideComponent implements OnInit, OnDestroy {
    currentRide: any = null;
    completedRide: any = null;
    pendingRides: any[] = [];
    loading = true;
    isUpdating = false;
    isFinishingPayment = false;

    // Form fields
    startingKm: number | null = null;
    endingKm: number | null = null;
    odometerImage: File | null = null;
    odometerPreview: string | null = null;
    elapsedTime: string = '0 min';
    paymentMode: string = 'Cash';
    private durationInterval: any;

    private socketService = inject(SocketService);
    private bookingService = inject(BookingService);
    private driverService = inject(DriverService);
    private toastService = inject(ToastService);
    private http = inject(HttpClient);
    private socketSub?: Subscription;

    // Icons
    readonly MapPin = MapPin;
    readonly Clock = Clock;
    readonly Car = Car;
    readonly User = User;
    readonly Phone = Phone;
    readonly CheckCircle = CheckCircle;
    readonly Navigation = Navigation;
    readonly Camera = Camera;
    readonly Ruler = Ruler;
    readonly Star = Star;
    readonly Trash2 = Trash2;
    readonly X = X;
    readonly XCircle = XCircle;
    readonly Banknote = Banknote;
    readonly Wallet = Wallet;
    readonly Calendar = Calendar;
    readonly Timer = Timer;

    constructor() { }

    ngOnInit() {
        this.loadCurrentRide();

        // Subscribe to updates
        this.socketSub = this.socketService.listen('notification:driver').subscribe((notification: any) => {
            if (['booking_assigned', 'ride_started', 'ride_completed', 'booking_cancelled', 'bill_updated', 'review_submitted'].includes(notification.type)) {
                if (notification.type === 'bill_updated') {
                    this.toastService.info('Bill Updated', notification.message || 'The bill amount has been updated.');
                }
                if (notification.type === 'review_submitted') {
                    this.toastService.success('New Rating!', notification.message || 'You received a new rating.');
                }
                this.loadCurrentRide();
            }
        });
    }

    ngOnDestroy() {
        if (this.socketSub) this.socketSub.unsubscribe();
        this.stopTimer();
    }

    loadCurrentRide() {
        this.loading = true;
        this.currentRide = null;
        this.completedRide = null;
        this.driverService.getMyBookings().subscribe({
            next: (bookings: any[]) => {
                // Get all active rides (Pending or Started)
                const activeRides = bookings.filter((b: any) =>
                    b.status === 'Pending' || b.status === 'Started'
                );

                // If multiple pending rides, show selection (or default to started one)
                const startedRide = activeRides.find(b => b.status === 'Started');
                if (startedRide) {
                    this.currentRide = startedRide;
                } else if (activeRides.length > 0) {
                    // Sort pending rides: Morning -> Evening
                    this.pendingRides = activeRides.sort((a, b) => {
                        return (a.time || '').localeCompare(b.time || '');
                    });
                }

                // Find a potential completed ride
                const potentialCompleted = bookings.find((b: any) => b.status === 'Completed');

                if (potentialCompleted) {
                    const isPaid = potentialCompleted.paymentStatus === 'Paid';

                    // Check review status via API
                    this.http.get(`${environment.apiUrl}/v1/reviews/booking/${potentialCompleted._id}`).subscribe({
                        next: () => {
                            // Review exists
                            this.completedRide = isPaid ? null : potentialCompleted;
                            this.finalizeLoad();
                        },
                        error: () => {
                            // No review exists, keep it visible
                            this.completedRide = potentialCompleted;
                            this.finalizeLoad();
                        }
                    });
                } else {
                    this.completedRide = null;
                    this.finalizeLoad();
                }
            },
            error: (err: any) => {
                console.error('Error loading current ride:', err);
                this.loading = false;
            }
        });
    }

    private finalizeLoad() {
        if (this.currentRide) {
            this.startingKm = this.currentRide.startingKm;
            this.endingKm = this.currentRide.endingKm;

            if (this.currentRide.status === 'Started') {
                this.startTimer();
            } else {
                this.stopTimer();
            }
        } else {
            this.stopTimer();
        }
        this.loading = false;
    }

    startTimer() {
        this.stopTimer(); // Clear existing
        if (!this.currentRide?.startTime) return;

        this.updateDuration();
        this.durationInterval = setInterval(() => {
            this.updateDuration();
        }, 60000); // Update every minute
    }

    stopTimer() {
        if (this.durationInterval) {
            clearInterval(this.durationInterval);
            this.durationInterval = null;
        }
    }

    updateDuration() {
        if (!this.currentRide?.startTime) return;

        const startTime = new Date(this.currentRide.startTime).getTime();
        const now = new Date().getTime();
        const diffMs = now - startTime;

        const diffMins = Math.floor(diffMs / 60000);
        const hours = Math.floor(diffMins / 60);
        const mins = diffMins % 60;

        if (hours > 0) {
            this.elapsedTime = `${hours} hr ${mins} min`;
        } else {
            this.elapsedTime = `${mins} min`;
        }
    }

    onFileSelected(event: any) {
        const file = event.target.files[0];
        if (file) {
            this.odometerImage = file;
            const reader = new FileReader();
            reader.onload = () => {
                this.odometerPreview = reader.result as string;
            };
            reader.readAsDataURL(file);
        }
    }

    startRide() {
        if (!this.currentRide || this.startingKm === null) {
            this.toastService.warning('Required', 'Please enter starting KM.');
            return;
        }

        if (!this.odometerImage) {
            this.toastService.warning('Required', 'Please upload starting odometer image.');
            return;
        }

        if (!confirm('Start this ride?')) return;

        this.isUpdating = true;

        const formData = new FormData();
        formData.append('status', 'Started');
        formData.append('startingKm', this.startingKm.toString());
        formData.append('startTime', new Date().toISOString());
        if (this.odometerImage) {
            formData.append('startOdometerImage', this.odometerImage);
        }

        this.driverService.updateBooking(this.currentRide._id, formData).subscribe({
            next: () => {
                this.toastService.success('Ride Started', 'The ride has been started successfully.');
                this.isUpdating = false;
                this.odometerImage = null;
                this.odometerPreview = null;
                this.loadCurrentRide();
            },
            error: (err: any) => {
                console.error(err);
                this.toastService.error('Error', 'Failed to start ride. Try again.');
                this.isUpdating = false;
            }
        });
    }

    cancelRide() {
        if (!this.currentRide) return;

        const reason = prompt('Please enter a reason for cancellation:');
        if (reason === null) return; // User clicked cancel on prompt

        if (!reason.trim()) {
            this.toastService.warning('Required', 'Reason is required for cancellation.');
            return;
        }

        if (!confirm('Are you sure you want to cancel this ride?')) return;

        this.isUpdating = true;
        const formData = new FormData();
        formData.append('status', 'Canceled');
        formData.append('cancelReason', reason.trim());

        this.driverService.updateBooking(this.currentRide._id, formData).subscribe({
            next: () => {
                this.toastService.success('Ride Cancelled', 'The ride has been cancelled.');
                this.isUpdating = false;
                this.loadCurrentRide();
            },
            error: (err: any) => {
                console.error(err);
                this.toastService.error('Error', 'Failed to cancel ride. Try again.');
                this.isUpdating = false;
            }
        });
    }

    completeRide() {
        if (!this.currentRide || this.endingKm === null) {
            this.toastService.warning('Required', 'Please enter ending KM.');
            return;
        }

        if (!this.odometerImage) {
            this.toastService.warning('Required', 'Please upload ending odometer image.');
            return;
        }

        if (this.startingKm !== null && this.endingKm <= this.startingKm) {
            this.toastService.warning('Invalid KM', 'Ending KM must be greater than starting KM.');
            return;
        }

        if (!confirm('Mark this ride as completed?')) return;

        this.isUpdating = true;

        const formData = new FormData();
        formData.append('status', 'Completed');
        formData.append('endingKm', this.endingKm.toString());
        formData.append('endTime', new Date().toISOString());
        if (this.odometerImage) {
            formData.append('endOdometerImage', this.odometerImage);
        }

        this.driverService.updateBooking(this.currentRide._id, formData).subscribe({
            next: () => {
                this.toastService.success('Ride Completed', 'The ride has been marked as completed.');
                this.isUpdating = false;
                this.odometerImage = null;
                this.odometerPreview = null;
                this.loadCurrentRide();
            },
            error: (err: any) => {
                console.error(err);
                this.toastService.error('Error', 'Failed to complete ride. Try again.');
                this.isUpdating = false;
            }
        });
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

    // Helper to get pickup time (supports both old and new formats)
    getPickupTime(booking: any): string {
        if (booking.pickup_datetime) {
            const dt = new Date(booking.pickup_datetime);
            const hours = dt.getHours();
            const minutes = dt.getMinutes().toString().padStart(2, '0');
            const ampm = hours >= 12 ? 'PM' : 'AM';
            const h12 = hours % 12 || 12;
            return `${h12}:${minutes} ${ampm}`;
        }
        return this.formatTime(booking.time);
    }

    // Helper to get drop time (supports both old and new formats)
    getDropTime(booking: any): string {
        if (booking.drop_datetime) {
            const dt = new Date(booking.drop_datetime);
            const hours = dt.getHours();
            const minutes = dt.getMinutes().toString().padStart(2, '0');
            const ampm = hours >= 12 ? 'PM' : 'AM';
            const h12 = hours % 12 || 12;
            return `${h12}:${minutes} ${ampm}`;
        }
        return this.formatTime(booking.expectedTime || '');
    }

    // Helper to get booking date
    getBookingDate(booking: any): Date {
        if (booking.pickup_datetime) {
            return new Date(booking.pickup_datetime);
        }
        return new Date(booking.date);
    }

    getStatusColor(status: string): string {
        switch (status?.toLowerCase()) {
            case 'started': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'pending': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case 'completed': return 'bg-green-100 text-green-700 border-green-200';
            default: return 'bg-gray-100 text-gray-700 border-gray-200';
        }
    }

    paymentReceived(ride: any) {
        if (!ride || ride.amount === null || ride.amount === undefined) {
            this.toastService.warning('Error', 'Bill amount not set yet. Please wait for admin.');
            return;
        }

        if (!confirm(`Confirm ${this.paymentMode} payment of ₹${ride.amount} received from ${ride.customerName}?`)) return;

        this.isFinishingPayment = true;
        this.bookingService.updateBooking(ride._id, {
            paymentStatus: 'Paid',
            paymentMode: this.paymentMode
        }).subscribe({
            next: () => {
                this.toastService.success('Success', 'Payment marked as received.');
                this.isFinishingPayment = false;
                this.loadCurrentRide();
            },
            error: (err) => {
                console.error(err);
                this.toastService.error('Error', 'Failed to update payment status.');
                this.isFinishingPayment = false;
            }
        });
    }
}
