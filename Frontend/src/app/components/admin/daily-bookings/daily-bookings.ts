import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { BookingService } from '../../../services/booking';
import { DatePipe } from '@angular/common';
import { ViewBookingDetailsComponent } from '../booking/view-booking-details/view-booking-details';

@Component({
    selector: 'app-daily-bookings',
    standalone: true,
    imports: [CommonModule, DatePipe, ViewBookingDetailsComponent],
    templateUrl: './daily-bookings.html'
})
export class DailyBookingsComponent implements OnInit {
    selectedDate: string = '';
    bookings: any[] = [];
    isLoading = true;

    // For modal
    showViewModal = false;
    selectedViewBooking: any = null;

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private bookingService: BookingService
    ) { }

    ngOnInit() {
        this.route.params.subscribe(params => {
            this.selectedDate = params['date'];
            if (this.selectedDate) {
                this.loadBookingsForDate(this.selectedDate);
            }
        });
    }

    loadBookingsForDate(date: string) {
        this.isLoading = true;
        // We can reuse getBookings and filter client-side or use getCalendarBookings with same start/end date
        // Or filtering client side if volume is low. 
        // Ideally we should have a getBookingsByDate endpoint, but for now let's reuse Calendar API which takes start/end

        // Construct single day range
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(date);
        end.setHours(23, 59, 59, 999);

        this.bookingService.getCalendarBookings(start.toISOString(), end.toISOString()).subscribe({
            next: (bookings) => {
                // The calendar API returns formatted events, we might want raw bookings.
                // Let's check what 'getCalendarBookings' actually returns.
                // It seems it returns { title, start, end, extendedProps... } based on previous usage.
                // We probably need 'getAllBookings' and filter, OR create a new service method.
                // Let's try to filter from getAllBookings first as it gives full details.

                this.bookingService.getBookings().subscribe({
                    next: (allBookings) => {
                        this.bookings = allBookings.filter((b: any) => {
                            return b.date && b.date.startsWith(date);
                        });
                        this.isLoading = false;
                    },
                    error: (err) => {
                        console.error('Error loading bookings', err);
                        this.isLoading = false;
                    }
                });
            },
            error: (err) => {
                console.error('Error fetching calendar data', err);
                this.isLoading = false;
            }
        });
    }

    goBack() {
        this.router.navigate(['/admin/booking-calendar']);
    }

    openView(booking: any) {
        this.selectedViewBooking = booking;
        this.showViewModal = true;
    }

    closeViewModal() {
        this.showViewModal = false;
        this.selectedViewBooking = null;
    }

    getStatusColor(status: string): string {
        switch (status?.toLowerCase()) {
            case 'pending': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case 'started': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'completed': return 'bg-green-100 text-green-700 border-green-200';
            case 'canceled': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-gray-100 text-gray-700 border-gray-200';
        }
    }
}
