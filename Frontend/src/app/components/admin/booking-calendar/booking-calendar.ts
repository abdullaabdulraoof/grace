import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { BookingService } from '../../../services/booking';

@Component({
  selector: 'app-admin-calendar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './booking-calendar.html',
  styleUrls: ['./booking-calendar.css']
})
export class AdminCalendarComponent implements OnInit {
  bookings: any[] = [];
  currentDate = new Date();
  currentMonth = this.currentDate.getMonth();
  currentYear = this.currentDate.getFullYear();

  monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  daysInMonth: any[] = [];
  weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  selectedDate: string | null = null;
  desktopView = true;

  constructor(private bookingService: BookingService, private router: Router) {
    this.checkScreenSize();
    window.addEventListener('resize', () => this.checkScreenSize());
  }

  ngOnInit(): void {
    const today = new Date();
    this.selectedDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    this.loadCalendar();
  }

  checkScreenSize() {
    this.desktopView = window.innerWidth >= 768;
  }

  loadCalendar() {
    // Get first and last day of current month in local time
    // Create first day of month at 00:00:00
    const firstDay = new Date(this.currentYear, this.currentMonth, 1, 0, 0, 0);

    // Create last day of month at 23:59:59
    const lastDay = new Date(this.currentYear, this.currentMonth + 1, 0, 23, 59, 59);

    const start = firstDay.toISOString();
    const end = lastDay.toISOString();

    console.log(`[Calendar] Loading bookings from ${start} to ${end}`);

    // Fetch bookings for the month
    this.bookingService.getCalendarBookings(start, end).subscribe({
      next: (bookings) => {
        console.log(`[Calendar] Received ${bookings.length} bookings from API`);
        this.bookings = bookings;
        this.generateCalendar();
      },
      error: (err) => {
        console.error('[Calendar] Failed to load bookings', err);
        this.generateCalendar();
      }
    });
  }

  generateCalendar() {
    const firstDay = new Date(this.currentYear, this.currentMonth, 1);
    const lastDay = new Date(this.currentYear, this.currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    this.daysInMonth = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      this.daysInMonth.push({ day: null, bookings: [] });
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${this.currentYear}-${String(this.currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      // Filter bookings for this day and remove duplicates by ID
      const dayBookings = this.bookings.filter(b => b.extendedProps?.date === dateStr);
      const uniqueBookings = Array.from(new Map(dayBookings.map(b => [b.id, b])).values());

      this.daysInMonth.push({
        day,
        date: dateStr,
        bookings: uniqueBookings,
        isToday: this.isToday(day)
      });
    }
  }

  isToday(day: number): boolean {
    const today = new Date();
    return day === today.getDate() &&
      this.currentMonth === today.getMonth() &&
      this.currentYear === today.getFullYear();
  }

  previousMonth() {
    if (this.currentMonth === 0) {
      this.currentMonth = 11;
      this.currentYear--;
    } else {
      this.currentMonth--;
    }
    this.loadCalendar();
  }

  nextMonth() {
    if (this.currentMonth === 11) {
      this.currentMonth = 0;
      this.currentYear++;
    } else {
      this.currentMonth++;
    }
    this.loadCalendar();
  }

  onDateClick(date: string) {
    if (this.desktopView) {
      this.router.navigate(['/admin/calendar', date]);
    } else {
      this.selectedDate = date;
    }
  }

  getSelectedDateBookings(): any[] {
    if (!this.selectedDate) return [];
    return this.bookings.filter(b => b.extendedProps?.date === this.selectedDate);
  }

  getStatusColor(status: string): string {
    switch (status?.toLowerCase()) {
      case 'pending': return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'started': return 'bg-blue-100 text-blue-700 border-blue-300';
      case 'completed': return 'bg-green-100 text-green-700 border-green-300';
      case 'canceled': return 'bg-red-100 text-red-700 border-red-300';
      default: return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  }
}
