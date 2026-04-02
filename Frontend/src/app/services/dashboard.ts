import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface DashboardStats {
  totalDrivers: number;
  totalCustomers: number;
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  canceledBookings: number;
  pendingBookings: number;
  todayBookings: number;
}

export interface RecentBooking {
  _id: string;
  customerName: string;
  driverName: string;
  pickupLocation: string;
  destinationLocation: string;
  date: string;
  time: string;
  status: string;
  createdAt: string;
}

export interface DashboardData {
  stats: DashboardStats;
  recentBookings: RecentBooking[];
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private baseUrl = `${environment.apiUrl}/v1/dashboard`;

  constructor(private http: HttpClient) { }

  getStats(): Observable<DashboardData> {
    return this.http.get<DashboardData>(`${this.baseUrl}/stats`);
  }
}

