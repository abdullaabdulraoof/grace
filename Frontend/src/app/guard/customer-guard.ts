import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class CustomerGuard implements CanActivate {
  constructor(private router: Router) { }

  canActivate(): boolean {
    const token = localStorage.getItem('token');
    const userType = localStorage.getItem('userType');
    const userId = localStorage.getItem('userId');

    // Check if user is authenticated as customer
    if (token && userType === 'customer' && userId) {
      return true;
    }

    // Also check for legacy customerToken/customerData (for backward compatibility)
    const customerToken = localStorage.getItem('customerToken');
    const customerData = localStorage.getItem('customerData');

    if (customerToken && customerData) {
      try {
        const customer = JSON.parse(customerData);
        if (customer && customer._id) {
          // Migrate to new format
          localStorage.setItem('token', customerToken);
          localStorage.setItem('userType', 'customer');
          localStorage.setItem('userId', customer._id);
          return true;
        }
      } catch (e) {
        console.error('Invalid customer data');
      }
    }

    // Clear any invalid data
    localStorage.removeItem('token');
    localStorage.removeItem('userType');
    localStorage.removeItem('userId');
    localStorage.removeItem('customerToken');
    localStorage.removeItem('customerData');

    this.router.navigate(['/home']);
    return false;
  }
}

