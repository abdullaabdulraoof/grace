import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-add-driver',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-driver.html',
  styleUrls: ['./add-driver.css'],
})
export class AddDriver {
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();

  driverForm!: FormGroup;
  isSubmitting = false;

  // File storage
  files: {
    aadharImage?: File;
    licenseImage?: File;
  } = {};

  // Image previews
  previews: {
    aadharImage?: string;
    licenseImage?: string;
  } = {};

  constructor(private fb: FormBuilder, private http: HttpClient) { }

  ngOnInit() {
    this.driverForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      contact: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      address: [''],
      aadharNumber: ['', [Validators.pattern(/^\d{12}$/)]],
      licenseNumber: ['', [Validators.minLength(5), Validators.maxLength(20)]]
    });
  }

  // Handle file selection with preview
  onFileChange(event: any, field: 'aadharImage' | 'licenseImage') {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        alert('Please select a valid image file (JPG, PNG, or WebP)');
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size should be less than 5MB');
        return;
      }

      this.files[field] = file;

      // Create preview
      const reader = new FileReader();
      reader.onload = () => {
        this.previews[field] = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  // Remove uploaded file
  removeFile(field: 'aadharImage' | 'licenseImage') {
    delete this.files[field];
    delete this.previews[field];
  }

  // Submit form with FormData
  onSubmit() {
    if (!this.driverForm.valid) {
      this.driverForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const formData = new FormData();

    // Add all form fields
    Object.keys(this.driverForm.value).forEach((key) => {
      if (this.driverForm.value[key]) {
        formData.append(key, this.driverForm.value[key]);
      }
    });

    // Add image files
    if (this.files.aadharImage) {
      formData.append('aadharImage', this.files.aadharImage);
    }
    if (this.files.licenseImage) {
      formData.append('licenseImage', this.files.licenseImage);
    }

    // Send to backend
    this.http.post(`${environment.apiUrl}/v1/admin/drivers`, formData).subscribe({
      next: (res) => {
        console.log('Driver added successfully:', res);
        this.isSubmitting = false;
        this.save.emit(res);
        this.onClose();
      },
      error: (err) => {
        console.error('Error while saving driver:', err);
        this.isSubmitting = false;
        alert(err.error?.message || 'Failed to add driver');
      },
    });
  }

  onClose() {
    this.close.emit();
  }
}


