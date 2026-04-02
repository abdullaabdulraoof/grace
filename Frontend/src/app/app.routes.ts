import { AuthGuard } from './guard/auth-guard';
import { RoleGuard } from './guard/role-guard';
import { CustomerGuard } from './guard/customer-guard';
// app-routing.module.ts
import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login';
import { AdminLayout } from './components/admin/admin-layout/admin-layout';
import { Dashboard } from './components/admin/dashboard/dashboard';
import { Drivers } from './components/admin/drivers/drivers';
import { Customers } from './components/admin/customers/customers';
import { BookingComponent } from './components/admin/booking/booking';
import { AdminCalendarComponent } from './components/admin/booking-calendar/booking-calendar';
import { DailyBookingsComponent } from './components/admin/daily-bookings/daily-bookings';
import { DriverLayout } from './components/driver/driver-layout/driver-layout';
import { DriverDashboard } from './components/driver/driver-dashboard/driver-dashboard';
import { DriverCurrentRideComponent } from './components/driver/driver-current-ride/driver-current-ride';
import { DriverBookings } from './components/driver/driver-bookings/driver-bookings';
import { DriverProfile } from './components/driver/driver-profile/driver-profile';
import { Home } from './components/home/home';
// Customer imports
import { CustomerLayout } from './components/customer/customer-layout/customer-layout';
import { CustomerDashboard } from './components/customer/customer-dashboard/customer-dashboard';
import { CustomerHistory } from './components/customer/customer-history/customer-history';
import { CustomerFeedback } from './components/customer/customer-feedback/customer-feedback';
import { MyRideComponent } from './components/customer/my-ride/my-ride';
import { CustomerProfileComponent } from './components/customer/customer-profile/customer-profile';
import { WhatsAppIntegrationComponent } from './components/admin/whatsapp-integration/whatsapp-integration';


export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },

  // Home Page
  { path: 'home', component: Home },

  // Login
  { path: 'login', component: LoginComponent },

  // Admin Routes
  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [AuthGuard, RoleGuard(['admin'])],
    children: [
      { path: 'dashboard', component: Dashboard },
      { path: 'drivers', component: Drivers },
      { path: 'customers', component: Customers },
      { path: 'booking', component: BookingComponent },
      { path: 'booking-calendar', component: AdminCalendarComponent },
      { path: 'calendar/:date', component: DailyBookingsComponent },
      { path: 'whatsapp', component: WhatsAppIntegrationComponent },
    ],
  },

  // Driver Routes
  {
    path: 'driver',
    component: DriverLayout,
    canActivate: [AuthGuard, RoleGuard(['driver'])],
    children: [
      { path: '', redirectTo: 'driver-dashboard', pathMatch: 'full' },
      { path: 'driver-dashboard', component: DriverDashboard },
      { path: 'driver-current-ride', component: DriverCurrentRideComponent },
      { path: 'driver-booking', component: DriverBookings },
      { path: 'driver-profile', component: DriverProfile },
    ],
  },

  // Customer Routes
  {
    path: 'customer',
    component: CustomerLayout,
    canActivate: [CustomerGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: CustomerDashboard },
      { path: 'my-ride', component: MyRideComponent },
      { path: 'history', component: CustomerHistory },
      { path: 'feedback', component: CustomerFeedback },
      { path: 'profile', component: CustomerProfileComponent },
    ],
  },
];
