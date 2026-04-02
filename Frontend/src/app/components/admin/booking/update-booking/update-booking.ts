import { BookingService } from './../../../../services/booking';
import { DriverService } from './../../../../services/drivers';
import { ToastService } from './../../../../services/toast';
import { Component, EventEmitter, Output, Input, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgFor, NgIf } from '@angular/common';

@Component({
  selector: 'app-update-booking',
  standalone: true,
  imports: [ReactiveFormsModule, NgFor],
  templateUrl: './update-booking.html',
})
export class UpdateBookingComponent implements OnInit {
  @Output() close = new EventEmitter();
  @Input() booking: any;

  updateForm!: FormGroup;
  drivers: any[] = [];

  private toastService = inject(ToastService);

  constructor(
    private fb: FormBuilder,
    private bookingService: BookingService,
    private driverService: DriverService
  ) { }

  ngOnInit(): void {
    this.initForm();
    this.loadDrivers();
    this.patchExistingValues();
  }

  initForm() {
    this.updateForm = this.fb.group({
      customerName: ['', Validators.required],
      customerContact: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      date: ['', Validators.required],
      time: ['', Validators.required],
      pickupLocation: ['', Validators.required],
      destinationLocation: ['', Validators.required],
      tripType: ['local'],
      vehicleType: ['Sedan'],
      vehicle: [''],
      driverId: ['', Validators.required],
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

  patchExistingValues() {
    if (!this.booking) return;

    // Format date for input
    let formattedDate = '';
    if (this.booking.date) {
      const date = new Date(this.booking.date);
      formattedDate = date.toISOString().split('T')[0];
    }

    this.updateForm.patchValue({
      customerName: this.booking.customerName,
      customerContact: this.booking.customerContact,
      date: formattedDate,
      time: this.booking.time,
      pickupLocation: this.booking.pickupLocation,
      destinationLocation: this.booking.destinationLocation,
      tripType: this.booking.tripType || 'local',
      vehicleType: this.booking.vehicleType || 'Sedan',
      vehicle: this.booking.vehicle || '',
      driverId: this.booking.driver?._id || this.booking.driver,
      startingKm: this.booking.startingKm,
      endingKm: this.booking.endingKm,
      status: this.booking.status,
    });
  }

  submitForm() {
    if (this.updateForm.invalid) {
      this.updateForm.markAllAsTouched();
      this.toastService.warning('Form Incomplete', 'Please fill all required fields.');
      return;
    }

    const formValue = this.updateForm.value;

    const updateData = {
      customerName: formValue.customerName,
      customerContact: formValue.customerContact,
      date: formValue.date,
      time: formValue.time,
      pickupLocation: formValue.pickupLocation,
      destinationLocation: formValue.destinationLocation,
      tripType: formValue.tripType,
      vehicleType: formValue.vehicleType,
      vehicle: formValue.vehicle,
      driver: formValue.driverId,
      startingKm: formValue.startingKm || null,
      endingKm: formValue.endingKm || null,
      status: formValue.status,
    };

    this.bookingService.updateBooking(this.booking._id, updateData).subscribe({
      next: () => {
        this.toastService.success('Booking Updated!', `Booking for ${formValue.customerName} has been updated.`);
        this.close.emit();
      },
      error: (err) => {
        console.error('Update error:', err);
        this.toastService.error('Update Failed', err.error?.message || 'Failed to update booking');
      },
    });
  }
}
