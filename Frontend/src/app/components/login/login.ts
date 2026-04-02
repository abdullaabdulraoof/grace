import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { ToastService } from '../../services/toast';
import { LucideAngularModule, Mail, Lock, Eye, EyeOff, ArrowRight, Loader } from 'lucide-angular';
import { ForgotPasswordComponent } from './forgot-password/forgot-password';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, HttpClientModule, RouterLink, LucideAngularModule, ForgotPasswordComponent],
  templateUrl: './login.html',
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  showPassword = false;
  loading = false;
  showForgotPassword = false;

  private toastService = inject(ToastService);

  readonly Mail = Mail;
  readonly Lock = Lock;
  readonly Eye = Eye;
  readonly EyeOff = EyeOff;
  readonly ArrowRight = ArrowRight;
  readonly Loader = Loader;

  constructor(private fb: FormBuilder, private authService: AuthService, private router: Router) { }

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      rememberMe: [false]
    });
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  openForgotPassword() {
    this.showForgotPassword = true;
  }

  closeForgotPassword() {
    this.showForgotPassword = false;
  }

  onPasswordReset() {
    this.showForgotPassword = false;
    this.toastService.success('Password Reset', 'You can now login with your new password.');
  }

  onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.toastService.warning('Form Invalid', 'Please fill all required fields correctly.');
      return;
    }

    this.loading = true;
    const { email, password } = this.loginForm.value;

    this.authService.login({ email, password }).subscribe({
      next: (res: any) => {
        this.loading = false;

        // Store authentication data
        localStorage.setItem('token', res.token);
        localStorage.setItem('userType', res.userType);
        localStorage.setItem('userId', res.userId);

        // Show success toast
        this.toastService.success(
          'Login Successful!',
          `Welcome back! Redirecting to ${res.userType} dashboard...`
        );

        // Redirect based on user type
        setTimeout(() => {
          if (res.userType === 'admin') {
            this.router.navigate(['/admin/dashboard']);
          } else if (res.userType === 'driver') {
            this.router.navigate(['/driver']);
          } else if (res.userType === 'customer') {
            this.router.navigate(['/customer/dashboard']);
          } else {
            this.toastService.error('Error', 'Unknown user type');
          }
        }, 500);
      },
      error: (err) => {
        this.loading = false;
        this.toastService.error('Login Failed', err.error?.message || 'Invalid credentials');
      },
    });
  }
}


// import { Component, OnInit, inject } from '@angular/core';
// import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
// import { Router } from '@angular/router';
// import { CommonModule } from '@angular/common';
// import { HttpClientModule } from '@angular/common/http';
// import { RouterLink } from '@angular/router';
// import { AuthService } from '../../services/auth';
// import { ToastService } from '../../services/toast';
// import { LucideAngularModule, Mail, Lock, Eye, EyeOff, ArrowRight, Loader } from 'lucide-angular';
// import { ForgotPasswordComponent } from './forgot-password/forgot-password';

// @Component({
//   selector: 'app-login',
//   standalone: true,
//   imports: [
//     CommonModule,
//     ReactiveFormsModule,
//     HttpClientModule,
//     RouterLink,
//     LucideAngularModule,
//     ForgotPasswordComponent
//   ],
//   templateUrl: './login.html',
// })
// export class LoginComponent implements OnInit {
//   loginForm!: FormGroup;
//   showPassword = false;
//   loading = false;
//   showForgotPassword = false;

//   private toastService = inject(ToastService);

//   readonly Mail = Mail;
//   readonly Lock = Lock;
//   readonly Eye = Eye;
//   readonly EyeOff = EyeOff;
//   readonly ArrowRight = ArrowRight;
//   readonly Loader = Loader;

//   constructor(
//     private fb: FormBuilder,
//     private authService: AuthService,
//     private router: Router
//   ) {}

//   ngOnInit(): void {
//     this.loginForm = this.fb.group({
//       email: ['', [Validators.required, Validators.email]],
//       password: ['', [Validators.required, Validators.minLength(6)]],
//       rememberMe: [false]
//     });
//   }

//   togglePasswordVisibility() {
//     this.showPassword = !this.showPassword;
//   }

//   openForgotPassword() {
//     this.showForgotPassword = true;
//   }

//   closeForgotPassword() {
//     this.showForgotPassword = false;
//   }

//   onPasswordReset() {
//     this.showForgotPassword = false;
//     this.toastService.success('Password Reset', 'You can now login with your new password.');
//   }

//   onSubmit() {
//     if (this.loginForm.invalid) {
//       this.loginForm.markAllAsTouched();
//       this.toastService.warning('Form Invalid', 'Please fill all required fields correctly.');
//       return;
//     }

//     this.loading = true;
//     const { email, password } = this.loginForm.value;

//     this.authService.login({ email, password }).subscribe({
//       next: (res: any) => {
//         this.loading = false;

//         // Clear old keys ALWAYS
//         localStorage.clear();

//         // Store based on role
//         if (res.userType === 'admin') {
//           localStorage.setItem('adminToken', res.token);
//           localStorage.setItem('adminData', JSON.stringify(res.user));
//         }
//         else if (res.userType === 'driver') {
//           localStorage.setItem('driverToken', res.token);
//           localStorage.setItem('driverData', JSON.stringify(res.user));
//         }
//         else if (res.userType === 'customer') {
//           localStorage.setItem('customerToken', res.token);
//           localStorage.setItem('customerData', JSON.stringify(res.user));
//         }

//         // Success message
//         this.toastService.success(
//           'Login Successful!',
//           `Welcome back! Redirecting to ${res.userType} dashboard...`
//         );

//         // Redirect based on role
//         setTimeout(() => {
//           if (res.userType === 'admin') {
//             this.router.navigate(['/admin/dashboard']);
//           }
//           else if (res.userType === 'driver') {
//             this.router.navigate(['/driver/driver-dashboard']);
//           }
//           else if (res.userType === 'customer') {
//             this.router.navigate(['/customer/customer-dashboard']);
//           }
//           else {
//             this.toastService.error('Error', 'Unknown user type');
//           }
//         }, 500);
//       },

//       error: (err) => {
//         this.loading = false;
//         this.toastService.error('Login Failed', err.error?.message || 'Invalid credentials');
//       },
//     });
//   }
// }
