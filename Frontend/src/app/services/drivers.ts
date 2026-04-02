import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class DriverService {
  private baseUrl = `${environment.apiUrl}/v1/admin`;
  private driverUrl = `${environment.apiUrl}/v1/driver`;

  constructor(private http: HttpClient) { }

  // ====================
  // Driver Portal Methods
  // ====================

  getMyProfile(): Observable<any> {
    return this.http.get<any>(`${this.driverUrl}/profile`).pipe(map((res: any) => res.driver));
  }

  getMyBookings(): Observable<any[]> {
    return this.http.get<any>(`${this.driverUrl}/bookings`).pipe(map((res: any) => res.bookings));
  }

  updateBooking(id: string, data: FormData): Observable<any> {
    return this.http.put(`${this.driverUrl}/bookings/${id}`, data);
  }

  // ====================
  // Admin Methods
  // ====================

  //getalldrivers
  getDrivers(params?: any): Observable<any[]> {
    return this.http.get<any>(`${this.baseUrl}/drivers`, { params }).pipe(map((res: any) => res.drivers));
  }

  // Get only available drivers
  getAvailableDrivers(): Observable<any[]> {
    return this.http.get<any>(`${this.baseUrl}/drivers/available`).pipe(map((res: any) => res.drivers));
  }

  //adddriver
  addDriver(driver: any): Observable<any> {
    const formData = new FormData();

    for (const key in driver) {
      if (driver[key] instanceof File) {
        formData.append(key, driver[key]);
      } else {
        formData.append(key, driver[key]);
      }
    }

    return this.http.post(`${this.baseUrl}/drivers`, formData);
  }
  // deletedriver
  deleteDriver(id: string) {
    return this.http.delete<any>(`${this.baseUrl}/drivers/${id}`);
  }
  // update driver
  updateDriver(id: string, driver: any): Observable<any> {
    const formData = new FormData();

    for (const key in driver) {
      if (driver[key] instanceof File) {
        formData.append(key, driver[key]);
      } else {
        formData.append(key, driver[key]);
      }
    }

    return this.http.put(`${this.baseUrl}/drivers/${id}`, formData);
  }

  // View driver by ID
  getDriverById(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/drivers/${id}`).pipe(map((res: any) => res.driver));
  }
}
