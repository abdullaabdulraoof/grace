import { Component, EventEmitter, Output, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { LocationPickerComponent } from '../../shared/location-picker/location-picker';

@Component({
  selector: 'app-add-customer',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LocationPickerComponent],
  templateUrl: './add-customer.html'
})
export class AddCustomer implements OnInit {

  @Input() customerData: any = null;
  @Input() isBookingMode: boolean = false;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();

  customerForm!: FormGroup;
  showMapModal = false;

  // OTP related properties
  otpSent = false;
  otpVerified = false;
  otpLoading = false;
  otpError = '';
  otpSuccess = '';
  generatedOtp = ''; // For demo purposes - in production, this would be on backend
  otpInput = '';
  resendTimer = 0;
  resendInterval: any;

  constructor(private fb: FormBuilder, private http: HttpClient) {
    this.customerForm = this.fb.group({
      name: ['', Validators.required],
      age: [''],
      contact: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      pickup: ['', Validators.required],
      pickupLink: [''],
      destination: ['', Validators.required],
      vehicle: [''],
      vehicleType: ['Sedan', Validators.required],
      transmission: ['Manual', Validators.required],
      date: [''],
      time: ['']
    });
  }

  ngOnInit() {
    // Auto-fill form if customer data is provided
    if (this.customerData) {
      this.customerForm.patchValue({
        name: this.customerData.name || '',
        contact: this.customerData.contact || '',
        age: this.customerData.age || '',
        pickup: this.customerData.pickup || '',
        pickupLink: this.customerData.pickupLink || '',
        destination: this.customerData.destination || '',
        vehicle: this.customerData.vehicle || '',
        vehicleType: this.customerData.vehicleType || 'Sedan',
        transmission: this.customerData.transmission || 'Manual',
        date: this.customerData.date || '',
        time: this.customerData.time || ''
      });

      // If contact is pre-filled, mark OTP as verified (especially in booking mode)
      if (this.customerData.contact) {
        this.otpVerified = true;
        this.otpSuccess = this.isBookingMode ? 'Phone verified (logged in)' : 'Phone number verified (logged in)';
      }

      // Set default date/time for booking mode ONLY if not already provided (Edit Mode preservation)
      if (this.isBookingMode && !this.customerData.date) {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        // Use local date string instead of UTC to avoid timezone shifts
        const year = tomorrow.getFullYear();
        const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
        const day = String(tomorrow.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;

        const timeStr = '09:00'; // Default time

        this.customerForm.patchValue({
          date: dateStr,
          time: timeStr
        });
      }
    } else if (this.isBookingMode) {
      // Set default date/time even if no customer data
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const year = tomorrow.getFullYear();
      const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
      const day = String(tomorrow.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;

      const timeStr = '09:00';

      this.customerForm.patchValue({
        date: dateStr,
        time: timeStr
      });
    }
  }

  // Send OTP
  sendOtp() {
    const contact = this.customerForm.get('contact')?.value;

    if (!contact || !/^\d{10}$/.test(contact)) {
      this.otpError = 'Please enter a valid 10-digit number';
      return;
    }

    this.otpLoading = true;
    this.otpError = '';
    this.otpSuccess = '';

    // Generate a 6-digit OTP (in production, this would be sent via SMS from backend)
    this.generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();

    // Simulate API call delay
    setTimeout(() => {
      this.otpSent = true;
      this.otpLoading = false;
      this.otpSuccess = `OTP sent to ${contact}. (Demo OTP: ${this.generatedOtp})`;
      this.startResendTimer();
    }, 1000);

    // In production, you would call your backend API:
    // this.http.post(`${environment.apiUrl}/v1/auth/send-otp`, { phone: contact }).subscribe({
    //   next: (res) => {
    //     this.otpSent = true;
    //     this.otpLoading = false;
    //     this.otpSuccess = `OTP sent to ${contact}`;
    //     this.startResendTimer();
    //   },
    //   error: (err) => {
    //     this.otpLoading = false;
    //     this.otpError = 'Failed to send OTP. Please try again.';
    //   }
    // });
  }

  // Verify OTP
  verifyOtp() {
    if (!this.otpInput || this.otpInput.length !== 6) {
      this.otpError = 'Please enter a valid 6-digit OTP';
      return;
    }

    this.otpLoading = true;
    this.otpError = '';

    // Simulate verification delay
    setTimeout(() => {
      if (this.otpInput === this.generatedOtp) {
        this.otpVerified = true;
        this.otpLoading = false;
        this.otpSuccess = 'Phone number verified successfully!';
        this.clearResendTimer();
      } else {
        this.otpLoading = false;
        this.otpError = 'Invalid OTP. Please try again.';
      }
    }, 500);

    // In production:
    // this.http.post(`${environment.apiUrl}/v1/auth/verify-otp`, { 
    //   phone: this.customerForm.get('contact')?.value, 
    //   otp: this.otpInput 
    // }).subscribe({
    //   next: (res) => {
    //     this.otpVerified = true;
    //     this.otpLoading = false;
    //     this.otpSuccess = 'Phone number verified successfully!';
    //   },
    //   error: (err) => {
    //     this.otpLoading = false;
    //     this.otpError = 'Invalid OTP. Please try again.';
    //   }
    // });
  }

  // Start resend timer (60 seconds)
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

  // Resend OTP
  resendOtp() {
    if (this.resendTimer > 0) return;
    this.otpInput = '';
    this.sendOtp();
  }

  // Handle OTP input
  onOtpInput(event: any) {
    this.otpInput = event.target.value.replace(/\D/g, '').slice(0, 6);
  }

  // Reset OTP state when contact changes
  onContactChange() {
    if (this.otpSent) {
      this.otpSent = false;
      this.otpVerified = false;
      this.otpInput = '';
      this.otpError = '';
      this.otpSuccess = '';
      this.clearResendTimer();
    }
  }

  submit() {
    // In booking mode, OTP verification is optional if customer is already logged in
    if (!this.isBookingMode && !this.otpVerified) {
      this.otpError = 'Please verify your phone number first';
      return;
    }

    // In booking mode, if customer is logged in, skip OTP check
    if (this.isBookingMode && this.customerData?.contact && !this.otpVerified) {
      // Auto-verify if customer is logged in
      this.otpVerified = true;
    }

    // Validate date and time for booking mode
    if (this.isBookingMode) {
      const date = this.customerForm.get('date')?.value;
      const time = this.customerForm.get('time')?.value;

      if (!date || !time) {
        this.otpError = 'Please select date and time for your ride';
        return;
      }

      // Validate date is not in the past
      const selectedDate = new Date(date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (selectedDate < today) {
        this.otpError = 'Please select a future date';
        return;
      }
    }

    if (this.customerForm.valid) {
      this.save.emit(this.customerForm.value);
    } else {
      this.customerForm.markAllAsTouched();
    }
  }

  onClose() {
    this.clearResendTimer();
    this.close.emit();
  }

  getMinDate(): string {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  openMap() {
    this.showMapModal = true;
  }

  closeMap() {
    this.showMapModal = false;
  }

  onLocationSelected(link: string) {
    this.customerForm.patchValue({
      pickupLink: link
    });
    this.showMapModal = false;
  }

  ngOnDestroy() {
    this.clearResendTimer();
  }
}
