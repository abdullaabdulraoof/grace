import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DriverService } from '../../../../services/drivers';

@Component({
  selector: 'app-view-driver',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './view-driver.html',
  styleUrls: ['./view-driver.css'],
})
export class ViewDriver implements OnInit {
  @Input() driverId!: string; // Receive driver ID from parent
  @Output() close = new EventEmitter<void>();

  driverData: any;
  loading = true;
  errorMessage = '';

  constructor(private driverService: DriverService) {}

  ngOnInit(): void {
    if (this.driverId) {
      this.fetchDriverDetails(this.driverId);
    }
  }

  fetchDriverDetails(id: string) {
    this.driverService.getDriverById(id).subscribe({
      next: (driver) => {
        this.driverData = driver;
        this.loading = false;
        console.log(this.driverData);
        
      },
      error: (err) => {
        console.error('Error fetching driver details:', err);
        this.errorMessage = 'Failed to load driver details.';
        this.loading = false;
      },
    });
  }

  onClose() {
    this.close.emit();
  }
}
