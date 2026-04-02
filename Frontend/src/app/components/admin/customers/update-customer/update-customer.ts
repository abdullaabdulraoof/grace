import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule, FormGroup } from '@angular/forms';

@Component({
  selector: 'app-update-customer',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './update-customer.html',
  styleUrls: ['./update-customer.css']
})
export class UpdateCustomer implements OnChanges {
  @Input() customer: any; // customer to edit
  @Output() close = new EventEmitter<void>();
  @Output() update = new EventEmitter<any>();

  customerForm!: FormGroup;

  constructor(private fb: FormBuilder) {
    this.customerForm = this.fb.group({
      name: ['', Validators.required],
      age: [''],
      contact: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      pickup: ['', Validators.required],
      destination: ['', Validators.required],
      vehicle: [''],
      vehicleType: ['Sedan', Validators.required]
    });
  }

  // ✅ Whenever input customer changes, update the form fields
  ngOnChanges(changes: SimpleChanges) {
    if (changes['customer'] && this.customer) {
      this.customerForm.patchValue(this.customer);
    }
  }

  onSubmit() {
    if (this.customerForm.valid) {
      const updatedData = { ...this.customer, ...this.customerForm.value };
      this.update.emit(updatedData);
    } else {
      this.customerForm.markAllAsTouched();
    }
  }

  onClose() {
    this.close.emit();
  }
}
