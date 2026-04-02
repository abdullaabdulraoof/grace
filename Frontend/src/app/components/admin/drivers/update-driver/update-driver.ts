import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';

@Component({
  selector: 'app-update-driver',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './update-driver.html',
  styleUrls: ['./update-driver.css'],
})
export class UpdateDriver {
  @Input() driverData: any;
  @Output() close = new EventEmitter<void>();
  @Output() update = new EventEmitter<any>();

  updateForm!: FormGroup;
  files: {
    aadharImage?: File;
    licenseImage?: File;
    policeClearanceImage?: File;
  } = {};

  constructor(private fb: FormBuilder) {}

  ngOnInit() {
    this.updateForm = this.fb.group({
      name: [this.driverData?.name || '', [Validators.required, Validators.minLength(3)]],
      contact: [
        this.driverData?.contact || '',
        [Validators.required, Validators.pattern(/^\d{10}$/)],
      ],
      email: [this.driverData?.email || '', [Validators.email]],
      password: ['', [Validators.minLength(6)]], // ✅ Added password field
      address: [this.driverData?.address || '', [Validators.minLength(3)]], // ✅ Works now if value exists
      aadharNumber: [this.driverData?.aadharNumber || '', [Validators.pattern(/^\d{12}$/)]],
      licenseNumber: [
        this.driverData?.licenseNumber || '',
        [Validators.minLength(5), Validators.maxLength(20)],
      ],
      aadharImage: [''],
      licenseImage: [''],
      policeClearanceImage: [''],
    });
  }

  onFileChange(event: any, field: 'aadharImage' | 'licenseImage' | 'policeClearanceImage') {
    const file = event.target.files[0];
    if (file) {
      this.files[field] = file;
      this.updateForm.patchValue({ [field]: file.name });
    }
  }

  onSubmit() {
    if (this.updateForm.valid) {
      const updatedData = {
        ...this.driverData,
        ...this.updateForm.value,
      };
      this.update.emit(updatedData);
    } else {
      this.updateForm.markAllAsTouched();
    }
  }

  onClose() {
    this.close.emit();
  }
}
