import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { LucideAngularModule, User, Phone, MapPin, Calendar, LogOut, ChevronLeft, Edit2, Save, X, Car, Star, CheckCircle } from 'lucide-angular';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../services/toast';

@Component({
    selector: 'app-customer-profile',
    standalone: true,
    imports: [CommonModule, LucideAngularModule, FormsModule],
    templateUrl: './customer-profile.html',
    styleUrls: ['./customer-profile.css']
})
export class CustomerProfileComponent implements OnInit {
    customer: any = null;
    isEditing = false;
    editData: any = {};
    isSaving = false;

    // Stats
    totalRides = 0;
    completedRides = 0;
    averageRatingGiven = 0;
    reviewCount = 0;

    private http = inject(HttpClient);
    private toast = inject(ToastService);

    // Icons
    readonly User = User;
    readonly Phone = Phone;
    readonly MapPin = MapPin;
    readonly Calendar = Calendar;
    readonly LogOut = LogOut;
    readonly ChevronLeft = ChevronLeft;
    readonly Edit2 = Edit2;
    readonly Save = Save;
    readonly X = X;
    readonly Car = Car;
    readonly Star = Star;
    readonly CheckCircle = CheckCircle;

    constructor(private router: Router) { }

    ngOnInit() {
        this.loadProfile();
        this.loadStats();
    }

    loadProfile() {
        const data = localStorage.getItem('customerData');
        if (data) {
            this.customer = JSON.parse(data);
            this.editData = { ...this.customer };
        }
    }

    loadStats() {
        if (!this.customer?._id) {
            // Retry after customer data is loaded
            setTimeout(() => {
                const data = localStorage.getItem('customerData');
                if (data) {
                    this.customer = JSON.parse(data);
                    this.fetchStats();
                }
            }, 100);
        } else {
            this.fetchStats();
        }
    }

    fetchStats() {
        if (!this.customer?._id) return;

        // Fetch bookings
        this.http.get<any[]>(`${environment.apiUrl}/v1/customer/bookings/${this.customer._id}`).subscribe({
            next: (bookings) => {
                this.totalRides = bookings.length;
                this.completedRides = bookings.filter(b => b.status === 'Completed').length;
            },
            error: (err) => console.error('Error loading bookings:', err)
        });

        // Fetch reviews to calculate average rating given
        this.http.get<any[]>(`${environment.apiUrl}/v1/customer/reviews/${this.customer._id}`).subscribe({
            next: (reviews) => {
                this.reviewCount = reviews.length;
                if (reviews.length > 0) {
                    const totalRating = reviews.reduce((sum, review) => sum + (review.rating || 0), 0);
                    this.averageRatingGiven = parseFloat((totalRating / reviews.length).toFixed(1));
                }
            },
            error: (err) => console.error('Error loading reviews:', err)
        });
    }

    toggleEdit() {
        this.isEditing = !this.isEditing;
        if (this.isEditing) {
            this.editData = { ...this.customer };
        }
    }

    saveProfile() {
        if (!this.editData.name || !this.editData.age) {
            this.toast.warning('Validation Error', 'Please fill in all required fields');
            return;
        }

        this.isSaving = true;
        this.http.put(`${environment.apiUrl}/v1/customer/${this.customer._id}`, {
            name: this.editData.name,
            age: this.editData.age,
            email: this.editData.email // optional
        }).subscribe({
            next: (res: any) => {
                this.customer = res.customer;
                localStorage.setItem('customerData', JSON.stringify(this.customer));
                this.isEditing = false;
                this.isSaving = false;
                this.toast.success('Success', 'Profile Updated Successfully');
            },
            error: (err) => {
                console.error('Error updating profile:', err);
                this.isSaving = false;
                this.toast.error('Error', 'Failed to update profile');
            }
        });
    }

    goBack() {
        this.router.navigate(['/customer/dashboard']);
    }

    logout() {
        localStorage.clear();
        this.router.navigate(['/home']);
    }
}
// Forced Rebuild
