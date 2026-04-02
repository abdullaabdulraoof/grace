import { Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DriverService } from '../../../../services/drivers';
import { BookingService } from '../../../../services/booking';
import { ToastService } from '../../../../services/toast';

@Component({
  selector: 'app-assign-driver',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './assign-driver.html',
  styleUrls: ['./assign-driver.css']
})
export class AssignDriverComponent implements OnInit {
  @Input() booking: any;
  @Output() close = new EventEmitter<void>();

  assignForm: FormGroup;
  drivers: any[] = [];
  isLoading = false;
  conflictWarning: string = '';
  hasConflict: boolean = false;
  conflictingBookings: any[] = [];

  private fb = inject(FormBuilder);
  private driverService = inject(DriverService);
  private bookingService = inject(BookingService);
  private toastService = inject(ToastService);

  constructor() {
    this.assignForm = this.fb.group({
      driverId: ['', Validators.required],
      pickup_datetime: ['', Validators.required],
      drop_datetime: [''],
      distance_km: [0]
    });
  }

  ngOnInit() {
    this.loadDrivers();

    if (this.booking) {
      this.assignForm.patchValue({
        pickup_datetime: this.booking.pickup_datetime || '',
        drop_datetime: this.booking.drop_datetime || '',
        distance_km: this.booking.distance_km || 0
      });
    }

    // Check conflicts when driver or datetime changes
    this.assignForm.get('driverId')?.valueChanges.subscribe(() => this.checkDriverConflict());
    this.assignForm.get('pickup_datetime')?.valueChanges.subscribe(() => this.checkDriverConflict());
    this.assignForm.get('drop_datetime')?.valueChanges.subscribe(() => this.checkDriverConflict());
  }

  checkDriverConflict() {
    const driverId = this.assignForm.value.driverId;
    const pickup = this.assignForm.value.pickup_datetime;
    const drop = this.assignForm.value.drop_datetime;

    if (!driverId || !pickup || !drop || !this.booking) return;

    const payload = {
      driverId,
      pickup_datetime: pickup,
      drop_datetime: drop,
      excludeBookingId: this.booking._id
    };

    this.bookingService.checkDriverAvailability(payload).subscribe({
      next: (result) => {
        this.hasConflict = !result.available;
        this.conflictingBookings = result.conflicts || [];
        if (this.hasConflict) {
          this.conflictWarning = `Driver has ${result.conflicts.length} conflicting booking(s)`;
        } else {
          this.conflictWarning = '';
        }
      },
      error: (err) => {
        console.error('Error checking availability:', err);
        this.hasConflict = false;
        this.conflictWarning = '';
      }
    });
  }

  loadDrivers() {
    const params = this.booking ? { bookingId: this.booking._id } : {};
    this.driverService.getDrivers(params).subscribe({
      next: (drivers: any) => {
        this.drivers = drivers;
      },
      error: (err: any) => {
        console.error('Error loading drivers:', err);
        this.toastService.error('Error', 'Failed to load drivers');
      }
    });
  }

  assignDriver() {
    if (this.assignForm.invalid) {
      Object.keys(this.assignForm.controls).forEach(key => {
        this.assignForm.get(key)?.markAsTouched();
      });
      return;
    }

    this.isLoading = true;
    const driverId = this.assignForm.value.driverId;

    const updateData = {
      driver: driverId,
      status: 'Pending',
      pickup_datetime: this.assignForm.value.pickup_datetime,
      drop_datetime: this.assignForm.value.drop_datetime,
      distance_km: this.assignForm.value.distance_km
    };

    this.bookingService.updateBooking(this.booking._id, updateData).subscribe({
      next: (response) => {
        this.toastService.success('Success', 'Driver assigned successfully!');
        this.close.emit();
      },
      error: (err) => {
        console.error('Error assigning driver:', err);
        this.toastService.error('Error', err.error?.message || 'Failed to assign driver');
        this.isLoading = false;
      }
    });
  }

  selectDriver(driver: any) {
    this.assignForm.patchValue({ driverId: driver._id });
    this.checkDriverConflict();
  }

  getDriverCardClass(driver: any): string {
    const isSelected = this.assignForm.get('driverId')?.value === driver._id;
    const isAvailable = driver.status === 'Available';

    if (isSelected) {
      return 'border-orange-500 bg-orange-50';
    }
    if (isAvailable) {
      return 'border-green-200 bg-green-50 hover:border-green-400';
    }
    return 'border-yellow-200 bg-yellow-50 hover:border-yellow-400';
  }

  getAvatarClass(driver: any): string {
    const isAvailable = driver.status === 'Available';
    return isAvailable ? 'bg-green-500' : 'bg-yellow-500';
  }

  getStatusBadgeClass(driver: any): string {
    const isAvailable = driver.status === 'Available';
    return isAvailable
      ? 'bg-green-100 text-green-700'
      : 'bg-yellow-100 text-yellow-700';
  }

  onClose() {
    this.close.emit();
  }
}
