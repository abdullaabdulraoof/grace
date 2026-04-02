import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-add-customer',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-customer.html',
  styleUrls: ['./add-customer.css'],
})
export class AddCustomer {
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();
  customerForm!: FormGroup;

  constructor(private fb: FormBuilder) {
    // Set default date to today and time to current time
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    this.customerForm = this.fb.group({
      name: ['', Validators.required],
      age: [''],
      contact: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      pickup: ['', Validators.required],
      destination: ['', Validators.required],
      vehicle: [''],
      vehicleType: ['Sedan', Validators.required],
      date: [today, Validators.required],
      time: [currentTime, Validators.required]
    });
  }


  onSubmit() {
    if (this.customerForm.valid) {
      this.save.emit(this.customerForm.value);
      this.customerForm.reset({ status: 'Active' });
    } else {
      this.customerForm.markAllAsTouched();
    }
  }

  onClose() {
    this.close.emit();
  }
}
