import { BookingService } from './../../../../services/booking';
import { DriverService } from './../../../../services/drivers';
import { CustomerService } from './../../../../services/customer';
import { ToastService } from './../../../../services/toast';
import { Component, EventEmitter, Output, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgFor, NgIf } from '@angular/common';

@Component({
  selector: 'app-create-booking',
  standalone: true,
  imports: [ReactiveFormsModule, NgFor],
  templateUrl: './create-booking.html',
})
export class CreateBookingComponent implements OnInit {
  @Output() close = new EventEmitter();

  bookingForm!: FormGroup;
  drivers: any[] = [];
  customers: any[] = [];
  selectedCustomer: any = null;

  private toastService = inject(ToastService);

  constructor(
    private fb: FormBuilder,
    private bookingService: BookingService,
    private driverService: DriverService,
    private customerService: CustomerService
  ) { }

  ngOnInit(): void {
    this.initForm();
    this.loadDrivers();
    this.loadCustomers();
  }

  initForm() {
    const today = new Date().toISOString().split('T')[0];
    const now = new Date().toTimeString().slice(0, 5);

    this.bookingForm = this.fb.group({
      // Customer details
      customerId: [''],
      customerName: ['', Validators.required],
      customerAge: [''],
      customerContact: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      // Trip details
      pickup: ['', Validators.required],
      destination: ['', Validators.required],
      vehicle: [''],
      vehicleType: ['Sedan'],
      date: [today, Validators.required],
      time: [now, Validators.required],
      tripType: ['local'],
      // Driver assignment
      driverId: ['', Validators.required],
      // Optional tracking
      startingKm: [''],
      endingKm: [''],
      status: ['Pending', Validators.required],
    });
  }

  loadDrivers() {
    this.driverService.getDrivers().subscribe({
      next: (data) => (this.drivers = data),
      error: (err) => console.error(err),
    });
  }

  loadCustomers() {
    this.customerService.getCustomers().subscribe({
      next: (data) => (this.customers = data),
      error: (err) => console.error(err),
    });
  }

  // Auto-fill customer details when selecting existing customer
  onCustomerSelect(event: any) {
    const customerId = event.target.value;
    if (customerId) {
      const customer = this.customers.find(c => c._id === customerId);
      if (customer) {
        this.selectedCustomer = customer;
        this.bookingForm.patchValue({
          customerId: customer._id,
          customerName: customer.name,
          customerAge: customer.age || '',
          customerContact: customer.contact,
          pickup: customer.pickup || '',
          destination: customer.destination || '',
          vehicle: customer.vehicle || '',
          vehicleType: customer.vehicleType || 'Sedan'
        });
      }
    } else {
      this.selectedCustomer = null;
      this.bookingForm.patchValue({
        customerId: '',
        customerName: '',
        customerAge: '',
        customerContact: '',
        pickup: '',
        destination: '',
        vehicle: '',
        vehicleType: 'Sedan'
      });
    }
  }

  submitForm() {
    if (this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      this.toastService.warning('Form Incomplete', 'Please fill all required fields.');
      return;
    }

    const formValue = this.bookingForm.value;

    // Get driver name for notification
    const selectedDriver = this.drivers.find(d => d._id === formValue.driverId);
    const driverName = selectedDriver?.name || 'Driver';

    const bookingData = {
      customerId: formValue.customerId || undefined,
      customerName: formValue.customerName,
      customerContact: formValue.customerContact,
      customerAge: formValue.customerAge || undefined,
      date: formValue.date,
      time: formValue.time,
      pickupLocation: formValue.pickup,
      destinationLocation: formValue.destination,
      tripType: formValue.tripType,
      vehicleType: formValue.vehicleType,
      vehicle: formValue.vehicle || '',
      driverId: formValue.driverId,
      startingKm: formValue.startingKm || undefined,
      endingKm: formValue.endingKm || undefined,
      status: formValue.status
    };

    this.bookingService.createBooking(bookingData).subscribe({
      next: () => {
        this.toastService.success(
          'Booking Created!',
          `${formValue.customerName} has been assigned to ${driverName}`
        );
        this.close.emit();
      },
      error: (err) => {
        console.error('Booking error:', err);
        this.toastService.error('Booking Failed', err.error?.message || 'Failed to create booking');
      },
    });
  }
}
