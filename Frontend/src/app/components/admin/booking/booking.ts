import { BookingService } from './../../../services/booking';
import { DriverService } from './../../../services/drivers';
import { ToastService } from './../../../services/toast';
import { SocketService } from './../../../services/socket.service';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { UpdateBookingComponent } from "./update-booking/update-booking";
import { CreateBookingComponent } from './create-booking/create-booking';
import { AssignDriverComponent } from './assign-driver/assign-driver';
import { ViewBookingDetailsComponent } from './view-booking-details/view-booking-details';

@Component({
    selector: 'app-booking',
    standalone: true,
    imports: [NgFor, NgIf, NgClass, DatePipe, FormsModule, CreateBookingComponent, UpdateBookingComponent, AssignDriverComponent, ViewBookingDetailsComponent],
    templateUrl: './booking.html',
})
export class BookingComponent implements OnInit, OnDestroy {
    bookings: any[] = [];
    pendingRequests: any[] = [];
    assignedBookings: any[] = [];
    showModal = false;
    selectedBooking: any = null;
    showAssignModal = false;
    selectedRequest: any = null;
    activeTab: 'pending' | 'all' | 'daily_bookings' = 'pending';
    driverEarnings: any[] = [];
    allDrivers: any[] = [];
    driverDailySummaries: any[] = [];
    showViewModal = false;
    selectedViewBooking: any = null;
    selectedDate: string = new Date().toLocaleDateString('en-CA');
    today = new Date();

    private toastService = inject(ToastService);
    private socketService = inject(SocketService);
    private driverService = inject(DriverService);
    private socketSub?: Subscription;

    constructor(private bookingService: BookingService) { }

    ngOnInit(): void {
        this.loadBookings();

        this.socketService.connect();
        this.socketService.joinAdminRoom();

        this.socketSub = this.socketService.listen('notification:admin').subscribe((notification: any) => {
            if (['new_booking_request', 'ride_started', 'ride_completed', 'ride_cancelled', 'booking_assigned', 'payment_received'].includes(notification.type)) {
                this.loadBookings();
            }
        });
    }

    ngOnDestroy() {
        if (this.socketSub) this.socketSub.unsubscribe();
    }

    loadBookings() {
        this.bookingService.getBookings().subscribe({
            next: (res) => {
                this.bookings = res;
                // Separate pending requests (no driver assigned) from assigned bookings
                this.pendingRequests = res.filter((b: any) => !b.driver && b.status === 'Pending');
                this.assignedBookings = res.filter((b: any) => b.driver || b.status !== 'Pending');
                this.loadDriversAndCalculate();
            },
            error: (err) => {
                console.error('Error loading bookings:', err);
                this.toastService.error('Error', 'Failed to load bookings');
            },
        });
    }

    openCreate() {
        this.selectedBooking = null;
        this.showModal = true;
    }

    openEdit(booking: any) {
        this.selectedBooking = { ...booking };
        this.showModal = true;
    }

    openAssignDriver(booking: any) {
        this.selectedRequest = { ...booking };
        this.showAssignModal = true;
    }

    closeModal() {
        this.showModal = false;
        this.selectedBooking = null;
        this.loadBookings();
    }

    closeAssignModal() {
        this.showAssignModal = false;
        this.selectedRequest = null;
        this.loadBookings();
    }

    openView(booking: any) {
        this.selectedViewBooking = booking;
        this.showViewModal = true;
    }

    closeViewModal() {
        this.showViewModal = false;
        this.selectedViewBooking = null;
    }

    deleteBooking(id: string) {
        if (!confirm('Are you sure you want to delete this booking?')) return;

        this.bookingService.deleteBooking(id).subscribe({
            next: () => {
                this.toastService.success('Deleted!', 'Booking has been deleted successfully');
                this.loadBookings();
            },
            error: (err) => {
                console.error(err);
                this.toastService.error('Error', 'Failed to delete booking');
            },
        });
    }

    switchTab(tab: 'pending' | 'all' | 'daily_bookings') {
        this.activeTab = tab;
    }

    onDateChange() {
        this.calculateDailyEarnings(this.bookings);
    }

    sendDailySummaryToWhatsApp() {
        if (!confirm('Send daily summary for ' + this.selectedDate + ' to Admin via WhatsApp?')) return;

        const total = this.getDailyTotal();
        const upi = this.getDailyModeTotal('UPI');
        const cash = this.getDailyModeTotal('Cash');
        const dateStr = new Date(this.selectedDate).toLocaleDateString('en-IN', { dateStyle: 'long' });

        let message = `📊 *Grace Daily Summary - ${dateStr}*\n\n`;
        message += `💰 *Total Revenue:* ₹${total}\n`;
        message += `💳 *UPI Collections:* ₹${upi}\n`;
        message += `💵 *Cash Collections:* ₹${cash}\n\n`;
        message += `*Driver Breakdown:*\n`;

        this.driverEarnings.forEach(d => {
            message += `• ${d.name}: ₹${d.total} (${d.rides} rides)\n`;
        });

        message += `\n_Generated automatically from Grace Admin Panel_`;

        // Assuming admin number is 919830500732 from common context or could be dynamic
        this.bookingService.sendWhatsApp('919830500732', message).subscribe({
            next: () => this.toastService.success('Success', 'Summary sent to Admin WhatsApp'),
            error: (err) => this.toastService.error('Error', err.error?.message || 'Failed to send WhatsApp summary')
        });
    }

    private loadDriversAndCalculate() {
        this.driverService.getDrivers().subscribe({
            next: (drivers) => {
                this.allDrivers = drivers;
                this.calculateDailyEarnings(this.bookings);
            },
            error: (err) => {
                console.error('Error loading drivers:', err);
                this.calculateDailyEarnings(this.bookings);
            }
        });
    }

    private calculateDailyEarnings(bookings: any[]) {
        const targetDate = this.selectedDate;

        // Initialize summary for all drivers
        const summaries = this.allDrivers.map(driver => ({
            driverId: driver._id,
            name: driver.name,
            contact: driver.contact,
            vehicle: driver.vehicleDetails,
            bookings: [] as any[],
            total: 0,
            cash: 0,
            upi: 0,
            rides: 0
        }));

        // Filter bookings for target date
        const todaysBookings = bookings.filter((b: any) => {
            const bookingDate = new Date(b.date).toLocaleDateString('en-CA');
            return bookingDate === targetDate;
        });

        todaysBookings.forEach((b: any) => {
            const driverId = b.driver?._id || b.driver;
            let summary = summaries.find(s => s.driverId === driverId);

            if (summary) {
                summary.bookings.push(b);
                if (b.status === 'Completed' && b.paymentStatus === 'Paid') {
                    const amount = b.amount || 0;
                    const mode = b.paymentMode || 'Cash';
                    summary.total += amount;
                    summary.rides += 1;
                    if (mode === 'Cash') summary.cash += amount;
                    if (mode === 'UPI') summary.upi += amount;
                }
            }
        });

        this.driverDailySummaries = summaries;
        // Keep driverEarnings for the cards (only those who had rides)
        this.driverEarnings = summaries.filter(s => s.bookings.length > 0);
    }

    getDailyTotal(): number {
        return this.driverEarnings.reduce((acc, curr) => acc + curr.total, 0);
    }

    getDailyModeTotal(mode: 'Cash' | 'UPI'): number {
        return this.driverEarnings.reduce((acc, curr) => {
            return acc + (mode === 'Cash' ? curr.cash : curr.upi);
        }, 0);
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
