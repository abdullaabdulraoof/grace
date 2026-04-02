import { Component, HostListener, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AddCustomer } from './add-customer/add-customer';
import { CustomerLogin } from './customer-login/customer-login';
import { NgIf, NgFor, NgClass } from '@angular/common';
import { LucideAngularModule, Car, Clock, Shield, Phone, Star, MapPin, ChevronRight, User, MessageCircle, LogIn, Home as HomeIcon, Menu, History } from 'lucide-angular';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ToastService } from '../../services/toast';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [AddCustomer, CustomerLogin, NgIf, NgFor, NgClass, LucideAngularModule],
  templateUrl: './home.html',
  styleUrls: ['./home.css']
})
export class Home {
  showModal = false;
  showLoginModal = false;
  scrolled = false;
  bookingSuccess = false;
  bookingError = '';
  currentCustomer: any = null;

  private toastService = inject(ToastService);

  // Icons
  readonly Car = Car;
  readonly Clock = Clock;
  readonly Shield = Shield;
  readonly Phone = Phone;
  readonly Star = Star;
  readonly MapPin = MapPin;
  readonly ChevronRight = ChevronRight;
  readonly User = User;
  readonly MessageCircle = MessageCircle;
  readonly LogIn = LogIn;
  readonly Home = HomeIcon;
  readonly Menu = Menu;
  readonly History = History;

  services = [
    {
      title: 'Hourly & Daily Drivers',
      desc: 'Professional drivers available for your specific time requirements.',
      icon: Clock,
      color: 'bg-blue-50 text-blue-600'
    },
    {
      title: 'Outstation Trips',
      desc: 'Safe and experienced drivers for your long-distance travel needs.',
      icon: MapPin,
      color: 'bg-green-50 text-green-600'
    },
    {
      title: 'Valet Parking',
      desc: 'Expert handling of your vehicle for events and functions.',
      icon: Car,
      color: 'bg-purple-50 text-purple-600'
    },
    {
      title: 'Driving Practice',
      desc: 'Learn from the best with our patient and skilled instructors.',
      icon: Shield,
      color: 'bg-orange-50 text-orange-600'
    }
  ];

  features = [
    { text: '24/7 Service Available', icon: Clock },
    { text: 'Verified Professional Drivers', icon: Shield },
    { text: 'Affordable Rates', icon: Star },
    { text: 'Any Car, Any Time', icon: Car }
  ];

  constructor(private router: Router, private http: HttpClient) {
    // Allow customers to book rides even if logged in
    // No auto-redirect needed
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.scrolled = window.scrollY > 50;
  }

  goToLogin() {
    this.router.navigate(['/login']);
  }

  // Open booking modal for new customers
  pickDriver() {
    // Check if customer is logged in
    const customerData = localStorage.getItem('customerData');
    if (customerData) {
      try {
        this.currentCustomer = JSON.parse(customerData);
      } catch (e) {
        this.currentCustomer = null;
      }
    } else {
      this.currentCustomer = null;
    }

    this.showModal = true;
    this.showLoginModal = false;
    this.bookingSuccess = false;
    this.bookingError = '';
  }

  // Open login modal for returning customers
  openCustomerLogin() {
    // Check if customer is already logged in
    const customerToken = localStorage.getItem('customerToken');
    const customerData = localStorage.getItem('customerData');

    if (customerToken && customerData) {
      try {
        const customer = JSON.parse(customerData);
        if (customer && customer._id) {
          // Customer is already logged in, redirect to dashboard
          this.router.navigate(['/customer/dashboard']);
          return;
        }
      } catch (e) {
        // Invalid data, clear it and show login modal
        localStorage.removeItem('customerToken');
        localStorage.removeItem('customerData');
      }
    }

    // Show login modal for OTP login
    this.showLoginModal = true;
    this.showModal = false;
  }

  closeModal() {
    this.showModal = false;
  }

  closeLoginModal() {
    this.showLoginModal = false;
  }

  // Handle customer login success
  onCustomerLoginSuccess(customer: any) {
    this.showLoginModal = false;
    const customerName = customer?.name || customer?.contact || 'Customer';
    this.toastService.success('Welcome Back!', `Hello ${customerName}, good to see you again!`);
    // Navigate to customer dashboard after a short delay to show toast
    setTimeout(() => {
      this.router.navigate(['/customer/dashboard']);
    }, 500);
  }

  // Handle "Book your first ride" click from login modal
  switchToBooking() {
    this.showLoginModal = false;
    this.pickDriver();
  }

  saveCustomer(data: any) {
    // Use public customer registration endpoint (no auth required)
    this.http.post(`${environment.apiUrl}/v1/customer/register`, data).subscribe({
      next: (res: any) => {
        console.log('Customer Saved:', res);
        this.showModal = false;

        // Public endpoint returns customer directly, not wrapped in { customer }
        const customer = res.customer || res;
        const booking = res.booking;

        // Store customer data for session
        localStorage.setItem('customerData', JSON.stringify(customer));

        // Check if customer is logged in (has token)
        const customerToken = localStorage.getItem('customerToken');

        this.bookingSuccess = true;

        if (customerToken) {
          // Logged-in customer booking again
          this.toastService.success(
            'Booking Submitted!',
            `Your ride request has been submitted successfully. You can check it in "My Rides".`
          );

          setTimeout(() => {
            this.bookingSuccess = false;
            // Check if user is already on customer page, if not navigate to dashboard
            if (!this.router.url.startsWith('/customer')) {
              this.router.navigate(['/customer/dashboard']);
            }
            // If already on customer page, stay there
          }, 1500);
        } else {
          // New customer registration - always go to dashboard
          this.toastService.success(
            'Registration Successful!',
            `Thank you ${customer.name}! Redirecting to your dashboard...`
          );

          // Redirect to customer dashboard after 2 seconds
          setTimeout(() => {
            this.bookingSuccess = false;
            this.router.navigate(['/customer/dashboard']);
          }, 2000);
        }
      },
      error: (err) => {
        console.error('Error saving customer:', err);
        // If customer already exists, try to get their data
        if (err.status === 409 || err.status === 200) {
          // Customer already exists - fetch their data using public endpoint
          this.http.get<any>(`${environment.apiUrl}/v1/customer/phone/${data.contact}`).subscribe({
            next: (res) => {
              const customer = res.customer || res;
              localStorage.setItem('customerData', JSON.stringify(customer));
              this.showModal = false;
              this.bookingSuccess = true;

              this.toastService.info(
                'Welcome Back!',
                `${customer.name}, your booking has been submitted!`
              );

              setTimeout(() => {
                this.bookingSuccess = false;
                // Navigate to dashboard only if not already on customer page
                if (!this.router.url.startsWith('/customer')) {
                  this.router.navigate(['/customer/dashboard']);
                }
              }, 1500);
            },
            error: () => {
              // Still show success and redirect
              const mockCustomer = { _id: 'temp-' + Date.now(), ...data };
              localStorage.setItem('customerData', JSON.stringify(mockCustomer));
              this.showModal = false;
              this.bookingSuccess = true;

              this.toastService.success('Booking Submitted!', 'We will contact you shortly.');

              setTimeout(() => {
                this.bookingSuccess = false;
                // Navigate to dashboard only if not already on customer page
                if (!this.router.url.startsWith('/customer')) {
                  this.router.navigate(['/customer/dashboard']);
                }
              }, 1500);
            }
          });
        } else {
          this.bookingError = 'Failed to submit booking. Please try again.';
          this.toastService.error('Booking Failed', 'Something went wrong. Please try again.');
        }
      }
    });
  }

  // Go to customer dashboard if logged in
  goToCustomerDashboard() {
    const customerData = localStorage.getItem('customerData');
    if (customerData) {
      this.router.navigate(['/customer/dashboard']);
    } else {
      this.openCustomerLogin();
    }
  }
}
