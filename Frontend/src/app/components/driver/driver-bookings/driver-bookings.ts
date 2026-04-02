import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { ViewBooking } from './view-booking/view-booking';
import { DriverPanelService } from '../../../services/driver/driver';
import { LucideAngularModule, Eye } from 'lucide-angular';
import { SocketService } from '../../../services/socket.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-driver-bookings',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, ViewBooking, DatePipe, LucideAngularModule],
  templateUrl: './driver-bookings.html',
  styleUrls: ['./driver-bookings.css'],
})
export class DriverBookings implements OnInit, OnDestroy {
  bookings: any[] = [];
  showBookingModal = false;
  selectedBooking: any = null;

  readonly Eye = Eye;

  private socketService = inject(SocketService);
  private socketSub?: Subscription;

  constructor(private driverService: DriverPanelService) { }

  ngOnInit(): void {
    this.loadBookings();

    this.socketSub = this.socketService.listen('notification:driver').subscribe((notification: any) => {
      if (['booking_assigned', 'ride_cancelled', 'ride_completed'].includes(notification.type)) {
        this.loadBookings();
      }
    });
  }

  ngOnDestroy() {
    if (this.socketSub) this.socketSub.unsubscribe();
  }

  // Fetch bookings from backend
  loadBookings() {
    this.driverService.getBookings().subscribe({
      next: (res: any) => {
        this.bookings = res.bookings;

        console.log(this.bookings);
      },
      error: (err) => {
        console.error('Error loading bookings', err);
        alert('Failed to load bookings');
      },
    });
  }

  viewBooking(booking: any) {
    this.selectedBooking = { ...booking };
    this.showBookingModal = true;
  }

  updateBooking(updated: any) {
    const index = this.bookings.findIndex((b) => b._id === updated._id);
    if (index !== -1) this.bookings[index] = updated;
  }
}
