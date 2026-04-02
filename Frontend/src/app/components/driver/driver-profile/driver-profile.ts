import { Component } from '@angular/core';
import { jwtDecode } from 'jwt-decode';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DriverPanelService } from '../../../services/driver/driver';
import { NgIf } from '@angular/common';

@Component({
  selector: 'app-driver-profile',
  imports: [ReactiveFormsModule, NgIf],
  templateUrl: './driver-profile.html',
})
export class DriverProfile {
  profileForm!: FormGroup;
  passwordForm!: FormGroup;

  isEditing = false;

  showPasswordModal = false;
  originalProfile: any = {};

  constructor(private fb: FormBuilder, private driverService: DriverPanelService) { }

  ngOnInit() {
    this.createForm();
    this.createPasswordForm();
    this.loadProfile();
  }

  /** PROFILE FORM **/
  createForm() {
    this.profileForm = this.fb.group({
      name: [{ value: '', disabled: true }, Validators.required],
      contact: [{ value: '', disabled: true }, Validators.required],
      email: [{ value: '', disabled: true }],
      address: [{ value: '', disabled: true }],
      aadharNumber: [{ value: '', disabled: true }],
      licenseNumber: [{ value: '', disabled: true }],
      status: [{ value: '', disabled: true }],
      // photo: [''],  <-- remove this
    });
  }

  /** PASSWORD FORM **/
  createPasswordForm() {
    this.passwordForm = this.fb.group({
      password: ['', Validators.required],
    });
  }

  // LOAD PROFILE
  loadProfile() {
    let driverId = localStorage.getItem('userId');

    // If driverId is missing, try to decode from token
    if (!driverId) {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const decoded: any = jwtDecode(token);
          if (decoded && decoded.id) {
            driverId = decoded.id;
            localStorage.setItem('userId', driverId!); // Save for future
            console.log('Recovered Driver ID from token:', driverId);
          }
        } catch (e) {
          console.error('Failed to decode token', e);
        }
      }
    }

    if (!driverId) {
      console.error('Driver ID not found in localStorage!');
      alert('Driver not logged in!');
      return;
    }

    this.driverService.getProfile().subscribe({
      next: (res: any) => {
        this.originalProfile = res.driver;
        this.profileForm.patchValue(res.driver);
      },
      error: (err) => {
        console.error('Error loading profile', err);
        alert('Driver profile not found!');
      },
    });
  }

  /** ENABLE EDIT **/
  enableEdit() {
    this.isEditing = true;
    this.profileForm.enable();
    this.profileForm.get('status')?.disable();
  }

  /** CANCEL EDIT **/
  cancelEdit() {
    this.isEditing = false;
    this.profileForm.patchValue(this.originalProfile);
    this.profileForm.disable();
  }

  /** OPEN MODAL **/
  openSaveModal() {
    this.showPasswordModal = true;
  }

  /** CONFIRM UPDATE **/
  // CONFIRM UPDATE
  confirmUpdate() {
    const pwd = this.passwordForm.value.password;

    this.driverService.verifyPassword(pwd).subscribe((res: any) => {
      if (!res.valid) {
        alert('Incorrect password!');
        return;
      }

      const updatedData = this.profileForm.getRawValue();

      this.driverService.updateDriverProfile(updatedData).subscribe(() => {
        alert('Profile updated!');

        this.showPasswordModal = false;
        this.passwordForm.reset();
        this.profileForm.disable();
        this.isEditing = false;

        this.loadProfile();
      });
    });
  }
}
