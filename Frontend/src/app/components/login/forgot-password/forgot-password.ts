import { Component, EventEmitter, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIf } from '@angular/common';
import { PasswordService } from '../../../services/password';
import { ToastService } from '../../../services/toast';

type Step = 'email' | 'otp' | 'newPassword' | 'success';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf],
  templateUrl: './forgot-password.html',
})
export class ForgotPasswordComponent {
  @Output() close = new EventEmitter();
  @Output() passwordReset = new EventEmitter();

  private passwordService = inject(PasswordService);
  private toastService = inject(ToastService);

  currentStep: Step = 'email';
  loading = false;
  email = '';
  resetToken = '';

  emailForm: FormGroup;
  otpForm: FormGroup;
  passwordForm: FormGroup;

  constructor(private fb: FormBuilder) {
    this.emailForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });

    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
    });

    this.passwordForm = this.fb.group({
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    });
  }

  // Step 1: Request OTP
  requestOTP() {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    const { email } = this.emailForm.value;
    this.email = email;

    this.passwordService.requestReset(email).subscribe({
      next: (res) => {
        this.loading = false;
        this.currentStep = 'otp';
        this.toastService.success('OTP Sent', 'Check your email for the OTP');
        
        // For development
        if (res.otp) {
          console.log('Dev OTP:', res.otp);
        }
      },
      error: (err) => {
        this.loading = false;
        this.toastService.error('Failed', err.error?.message || 'Failed to send OTP');
      }
    });
  }

  // Step 2: Verify OTP
  verifyOTP() {
    if (this.otpForm.invalid) {
      this.otpForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    const { otp } = this.otpForm.value;

    this.passwordService.verifyOTP(this.email, otp).subscribe({
      next: (res) => {
        this.loading = false;
        this.resetToken = res.resetToken;
        this.currentStep = 'newPassword';
        this.toastService.success('Verified', 'OTP verified successfully');
      },
      error: (err) => {
        this.loading = false;
        this.toastService.error('Invalid OTP', err.error?.message || 'Please try again');
      }
    });
  }

  // Step 3: Reset Password
  resetPassword() {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const { newPassword, confirmPassword } = this.passwordForm.value;

    if (newPassword !== confirmPassword) {
      this.toastService.error('Mismatch', 'Passwords do not match');
      return;
    }

    this.loading = true;

    this.passwordService.resetPassword(this.email, this.resetToken, newPassword).subscribe({
      next: () => {
        this.loading = false;
        this.currentStep = 'success';
        this.toastService.success('Success', 'Password reset successfully');
      },
      error: (err) => {
        this.loading = false;
        this.toastService.error('Failed', err.error?.message || 'Failed to reset password');
      }
    });
  }

  goBack() {
    switch (this.currentStep) {
      case 'otp':
        this.currentStep = 'email';
        break;
      case 'newPassword':
        this.currentStep = 'otp';
        break;
      default:
        this.close.emit();
    }
  }

  resendOTP() {
    this.requestOTP();
  }

  done() {
    this.passwordReset.emit();
    this.close.emit();
  }
}
