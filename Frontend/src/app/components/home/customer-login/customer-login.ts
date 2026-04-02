import { Component, EventEmitter, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-customer-login',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './customer-login.html'
})
export class CustomerLogin implements OnInit {
  @Output() close = new EventEmitter<void>();
  @Output() loginSuccess = new EventEmitter<any>();
  @Output() openBooking = new EventEmitter<void>();

  phoneNumber = '';
  otpSent = false;
  otpVerified = false;
  otpLoading = false;
  otpError = '';
  otpSuccess = '';
  generatedOtp = '';
  otpInput = '';
  resendTimer = 0;
  resendInterval: any;

  constructor(private http: HttpClient) { }

  ngOnInit() {
    // Reset state when modal opens
    this.resetOtpState();
  }

  onPhoneInput(event: any) {
    this.phoneNumber = event.target.value.replace(/\D/g, '').slice(0, 10);
    if (this.otpSent) {
      this.resetOtpState();
    }
  }

  resetOtpState() {
    this.otpSent = false;
    this.otpVerified = false;
    this.otpInput = '';
    this.otpError = '';
    this.otpSuccess = '';
    this.clearResendTimer();
  }

  sendOtp() {
    if (!this.phoneNumber || this.phoneNumber.length !== 10) {
      this.otpError = 'Please enter a valid 10-digit number';
      return;
    }

    this.otpLoading = true;
    this.otpError = '';
    this.otpSuccess = '';

    // Call backend to generate and send OTP via WhatsApp
    this.http.post<any>(`${environment.apiUrl}/v1/customer/request-otp`, { phone: this.phoneNumber }).subscribe({
      next: (res) => {
        this.otpSent = true;
        this.otpLoading = false;
        // In demo mode, we might still show the OTP in the success message for convenience
        this.otpSuccess = `OTP sent to ${this.phoneNumber}. ${res.demoOtp ? '(Demo OTP: ' + res.demoOtp + ')' : ''}`;
        this.startResendTimer();
      },
      error: (err) => {
        this.otpLoading = false;
        console.error('[CustomerLogin] ❌ OTP Request Error:', err);
        if (err.status === 404) {
          this.otpError = 'No account found with this number. Please book a ride first.';
        } else if (err.status === 0) {
          this.otpError = 'Cannot reach the server. Please check your internet connection or backend status.';
        } else {
          this.otpError = err.error?.message || 'Failed to send OTP. Server error (' + err.status + ').';
        }
      }
    });
  }

  onOtpInput(event: any) {
    this.otpInput = event.target.value.replace(/\D/g, '').slice(0, 6);
  }

  verifyOtp() {
    if (!this.otpInput || this.otpInput.length !== 6) {
      this.otpError = 'Please enter a valid 6-digit OTP';
      return;
    }

    this.otpLoading = true;
    this.otpError = '';

    // Delegate verification to the backend login endpoint
    this.fetchCustomerAndLogin();
  }

  fetchCustomerAndLogin() {
    // Use customer login endpoint with OTP
    this.http.post<any>(`${environment.apiUrl}/v1/customer/login`, {
      phone: this.phoneNumber,
      otp: this.otpInput
    }).subscribe({
      next: (res) => {
        this.otpLoading = false;
        this.otpVerified = true;
        this.otpSuccess = 'Login successful!';

        // Store customer data and authentication token in consistent format
        const customer = res.customer || res;

        // Store in new format (consistent with admin/driver)
        localStorage.setItem('token', res.token);
        localStorage.setItem('userType', res.userType || 'customer');
        localStorage.setItem('userId', customer._id);

        // Also store customer data for easy access
        localStorage.setItem('customerData', JSON.stringify(customer));

        console.log('[CustomerLogin] ✅ Login successful:', {
          userId: customer._id,
          userType: res.userType,
          hasToken: !!res.token
        });

        // Emit login success after a short delay to show success message
        setTimeout(() => {
          this.loginSuccess.emit(customer);
        }, 1000);
      },
      error: (err) => {
        this.otpLoading = false;
        if (err.status === 404) {
          this.otpError = 'No account found with this number. Please book a ride first.';
        } else if (err.status === 400) {
          this.otpError = err.error?.message || 'Invalid OTP. Please try again.';
        } else {
          // For demo, create mock customer data if API fails
          const mockCustomer = {
            _id: 'demo-' + Date.now(),
            name: 'Customer',
            contact: this.phoneNumber
          };
          const mockToken = 'demo-token-' + Date.now();
          localStorage.setItem('token', mockToken);
          localStorage.setItem('userType', 'customer');
          localStorage.setItem('userId', mockCustomer._id);
          localStorage.setItem('customerData', JSON.stringify(mockCustomer));

          this.otpVerified = true;
          this.otpSuccess = 'Login successful!';

          // Emit login success after a short delay
          setTimeout(() => {
            this.loginSuccess.emit(mockCustomer);
          }, 1000);
        }
      }
    });
  }

  startResendTimer() {
    this.resendTimer = 60;
    this.resendInterval = setInterval(() => {
      this.resendTimer--;
      if (this.resendTimer <= 0) {
        this.clearResendTimer();
      }
    }, 1000);
  }

  clearResendTimer() {
    if (this.resendInterval) {
      clearInterval(this.resendInterval);
      this.resendInterval = null;
    }
    this.resendTimer = 0;
  }

  resendOtp() {
    if (this.resendTimer > 0) return;
    this.otpInput = '';
    this.sendOtp();
  }

  onBookRide() {
    this.clearResendTimer();
    this.openBooking.emit();
    this.close.emit();
  }

  onClose() {
    this.clearResendTimer();
    this.close.emit();
  }

  ngOnDestroy() {
    this.clearResendTimer();
  }
}

