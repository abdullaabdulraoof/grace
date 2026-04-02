import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, NgClass } from '@angular/common';
import { DriverService } from '../../../services/drivers';

@Component({
  selector: 'app-driver-dashboard',
  templateUrl: './driver-dashboard.html',
  styleUrls: ['./driver-dashboard.css'],
  standalone: true,
  imports: [CommonModule, NgClass],
})
export class DriverDashboard implements OnInit {
  driverName = '';
  totalBookings = 0;
  completedBookings = 0;
  pendingBookings = 0;
  recentBookings: any[] = [];

  private driverService = inject(DriverService);

  ngOnInit() {
    this.loadProfile();
    this.loadBookings();
  }

  loadProfile() {
    this.driverService.getMyProfile().subscribe({
      next: (driver) => {
        this.driverName = driver.name;
      },
      error: (err) => console.error('Failed to load profile', err),
    });
  }

  loadBookings() {
    this.driverService.getMyBookings().subscribe({
      next: (bookings) => {
        this.totalBookings = bookings.length;
        this.completedBookings = bookings.filter((b) => b.status === 'Completed').length;
        this.pendingBookings = bookings.filter((b) => b.status === 'Pending').length;

        // Map to view model
        this.recentBookings = bookings.map((b) => ({
          logid: b._id.slice(-6).toUpperCase(), // Generate a short ID for display
          customer: b.customer?.name || 'Unknown',
          startingKm: b.startingKm || '-',
          endKm: b.endingKm || '-',
          startingTime: b.startTime ? new Date(b.startTime).toLocaleString() : '-',
          endTime: b.endTime ? new Date(b.endTime).toLocaleString() : '-',
          status: b.status
        }));
      },
      error: (err) => console.error('Failed to load bookings', err),
    });
  }
}
