import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { DashboardService, DashboardStats, RecentBooking } from '../../../services/dashboard';
import { ToastService } from '../../../services/toast';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private dashboardService = inject(DashboardService);
  private toastService = inject(ToastService);

  loading = true;

  stats: DashboardStats = {
    totalDrivers: 0,
    totalCustomers: 0,
    totalBookings: 0,
    activeBookings: 0,
    completedBookings: 0,
    canceledBookings: 0,
    pendingBookings: 0,
    todayBookings: 0
  };

  recentBookings: RecentBooking[] = [];

  statCards = [
    { key: 'totalDrivers', title: 'Total Drivers', icon: '🚗', color: 'from-blue-400 to-blue-600' },
    { key: 'totalCustomers', title: 'Total Customers', icon: '👥', color: 'from-green-400 to-green-600' },
    { key: 'activeBookings', title: 'Active Bookings', icon: '📦', color: 'from-yellow-400 to-orange-500' },
    { key: 'completedBookings', title: 'Completed Rides', icon: '✅', color: 'from-purple-400 to-purple-600' },
  ];

  constructor(private router: Router) { }

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.loading = true;
    this.dashboardService.getStats().subscribe({
      next: (data) => {
        this.stats = data.stats;
        this.recentBookings = data.recentBookings;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading dashboard:', err);
        this.toastService.error('Error', 'Failed to load dashboard data');
        this.loading = false;
      }
    });
  }

  getStatValue(key: string): number {
    return (this.stats as any)[key] || 0;
  }

  showCustomers(): void {
    this.router.navigate(['/admin/customers']);
  }

  showBookings(): void {
    this.router.navigate(['/admin/booking']);
  }

  showDrivers(): void {
    this.router.navigate(['/admin/drivers']);
  }

  showCalendar(): void {
    this.router.navigate(['/admin/calendar']);
  }

  viewAllBookings(): void {
    this.router.navigate(['/admin/booking']);
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'Completed':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'Started':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'Canceled':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  }
}
