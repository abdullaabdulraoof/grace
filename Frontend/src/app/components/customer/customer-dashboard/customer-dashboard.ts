import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule, Car, MapPin, Clock, CheckCircle, AlertCircle, Star, User, ChevronDown } from 'lucide-angular';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AddCustomer } from '../../home/add-customer/add-customer';
import { ViewDriverProfileComponent } from '../view-driver-profile/view-driver-profile';
import { ToastService } from '../../../services/toast';
import { BookingService } from '../../../services/booking';

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [NgFor, NgIf, DatePipe, LucideAngularModule, AddCustomer, ViewDriverProfileComponent, RouterLink],
  templateUrl: './customer-dashboard.html',
  styleUrls: ['./customer-dashboard.css']
})
export class CustomerDashboard implements OnInit {
  customerName = '';
  customerData: any = null;
  recentBookings: any[] = [];
  showBookingModal = false;
  showDriverProfile = false;
  selectedDriverId: string | null = null;
  stats = {
    totalRides: 0,
    completedRides: 0,
    pendingRides: 0,
    totalSpent: 0
  };

  // Icons
  readonly Car = Car;
  readonly MapPin = MapPin;
  readonly Clock = Clock;
  readonly CheckCircle = CheckCircle;
  readonly AlertCircle = AlertCircle;
  readonly Star = Star;
  readonly User = User;
  readonly ChevronDown = ChevronDown;

  private toastService = inject(ToastService);

  constructor(private router: Router, private http: HttpClient, private bookingService: BookingService) { }

  ngOnInit() {
    // Check authentication first using standard pattern
    const token = localStorage.getItem('token');
    const userType = localStorage.getItem('userType');
    const userId = localStorage.getItem('userId');
    const customerData = localStorage.getItem('customerData');

    if (!token || userType !== 'customer' || !userId) {
      // Not authenticated as customer, redirect to home
      console.warn('[CustomerDashboard] Not authenticated, redirecting to home');
      this.router.navigate(['/home']);
      return;
    }

    this.loadCustomerData();
    // Load bookings after customer data is loaded
    if (this.customerData?._id) {
      this.loadBookings();
    }
  }

  loadCustomerData() {
    const data = localStorage.getItem('customerData');
    const token = localStorage.getItem('token');
    const userId = localStorage.getItem('userId');

    if (data && token && userId) {
      try {
        this.customerData = JSON.parse(data);
        this.customerName = this.customerData?.name || this.customerData?.contact || 'Customer';

        console.log('[CustomerDashboard] ✅ Customer data loaded:', {
          customerId: this.customerData?._id,
          customerName: this.customerName
        });

        // Load bookings after customer data is set
        if (this.customerData?._id) {
          this.loadBookings();
        }
      } catch (e) {
        console.error('[CustomerDashboard] Error parsing customer data:', e);
        this.customerData = null;
        // Clear invalid data
        localStorage.removeItem('token');
        localStorage.removeItem('userType');
        localStorage.removeItem('userId');
        localStorage.removeItem('customerData');
        this.router.navigate(['/home']);
      }
    } else {
      // No authentication, redirect to home
      console.warn('[CustomerDashboard] Missing authentication data, redirecting to home');
      this.router.navigate(['/home']);
    }
  }

  loadBookings() {
    if (!this.customerData?._id) {
      console.warn('Cannot load bookings: Customer ID not found');
      return;
    }

    // Fetch customer's bookings from backend
    this.http.get<any[]>(`${environment.apiUrl}/v1/customer/bookings/${this.customerData._id}`).subscribe({
      next: (bookings) => {
        this.recentBookings = bookings.slice(0, 3); // Show only recent 3
        this.calculateStats(bookings);
      },
      error: (err) => {
        console.error('Error loading bookings:', err);
        // Use mock data if API fails
        this.recentBookings = [];
      }
    });
  }

  calculateStats(bookings: any[]) {
    this.stats.totalRides = bookings.length;
    this.stats.completedRides = bookings.filter(b => b.status === 'Completed').length;
    this.stats.pendingRides = bookings.filter(b => b.status === 'Pending' || b.status === 'Started').length;
  }

  bookNewRide() {
    // Show booking modal with pre-filled customer data
    this.showBookingModal = true;
  }

  closeBookingModal() {
    this.showBookingModal = false;
  }

  handleBookingSubmit(formData: any) {
    // Create booking request directly
    // We don't update customer profile here to avoid auth errors
    this.createBookingRequest(formData);
  }

  createBookingRequest(formData: any) {
    // Get date/time from form
    console.log('[CustomerDashboard] creating booking with form data:', formData);
    const bookingDate = formData.date || new Date().toISOString().split('T')[0];
    const bookingTime = formData.time || new Date().toTimeString().slice(0, 5);

    const bookingData = {
      customerId: this.customerData?._id,
      customerName: formData.name || this.customerName,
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
      driverId: null, // No driver assigned yet
      status: 'Pending' // Pending until admin assigns driver
    };

    this.bookingService.createBooking(bookingData).subscribe({
      next: (res) => {
        this.toastService.success(
          'Booking Request Submitted!',
          `Your ride from ${formData.pickup} to ${formData.destination} has been requested. Admin will assign a driver soon.`
        );
        this.showBookingModal = false;
        this.loadBookings(); // Refresh bookings
        // Navigate to My Ride page to see the new booking
        this.router.navigate(['/customer/my-ride']);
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

  viewAllBookings() {
    this.router.navigate(['/customer/history']);
  }

  getStatusColor(status: string): string {
    switch (status?.toLowerCase()) {
      case 'completed': return 'bg-green-100 text-green-700';
      case 'started': return 'bg-blue-100 text-blue-700';
      case 'pending': return 'bg-yellow-100 text-yellow-700';
      case 'canceled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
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
}

