import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { LucideAngularModule, X, User, Phone, Mail, MapPin, Shield, FileText, CheckCircle } from 'lucide-angular';

@Component({
  selector: 'app-view-driver-profile',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './view-driver-profile.html',
  styleUrls: ['./view-driver-profile.css']
})
export class ViewDriverProfileComponent implements OnInit {
  @Input() driverId: string = '';
  @Output() closeModal = new EventEmitter<void>();

  driver: any = null;
  loading = true;
  error = '';

  // Icons
  readonly X = X;
  readonly User = User;
  readonly Phone = Phone;
  readonly Mail = Mail;
  readonly MapPin = MapPin;
  readonly Shield = Shield;
  readonly FileText = FileText;
  readonly CheckCircle = CheckCircle;

  constructor(private http: HttpClient) { }

  ngOnInit() {
    if (this.driverId) {
      this.loadDriverProfile();
    }
  }

  loadDriverProfile() {
    this.loading = true;
    this.error = '';

    this.http.get<any>(`${environment.apiUrl}/v1/customer/driver/${this.driverId}`).subscribe({
      next: (res) => {
        this.driver = res.driver || res;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading driver profile:', err);
        this.error = err.error?.message || 'Failed to load driver profile';
        this.loading = false;
      }
    });
  }

  onClose() {
    this.closeModal.emit();
  }

  getImageUrl(imagePath: string): string {
    if (!imagePath) return '';
    if (imagePath.startsWith('http')) return imagePath;
    return `${environment.apiUrl}/${imagePath}`;
  }

  openImageInNewWindow(imagePath: string) {
    if (imagePath) {
      const imageUrl = this.getImageUrl(imagePath);
      window.open(imageUrl, '_blank');
    }
  }
}

