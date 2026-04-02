import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DriverPanelService {
  private baseUrl = `${environment.apiUrl}/v1/driver`;

  constructor(private http: HttpClient) { }

  private getHeaders() {
    return new HttpHeaders({ Authorization: `Bearer ${localStorage.getItem('token')}` });
  }

  login(phone: string, password: string) {
    return this.http.post(`${this.baseUrl}/login`, { phone, password });
  }

  getProfile(): Observable<any> {
    return this.http.get(`${this.baseUrl}/profile`, { headers: this.getHeaders() });
  }

  updateDriverProfile(data: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/profile`, data, { headers: this.getHeaders() });
  }

  verifyPassword(password: string): Observable<any> {
    return this.http.post(
      `${this.baseUrl}/verify-password`,
      { password },
      { headers: this.getHeaders() }
    );
  }

  getBookings(): Observable<any> {
    return this.http.get(`${this.baseUrl}/bookings`, { headers: this.getHeaders() });
  }

  updateBooking(id: string, data: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/bookings/${id}`, data, { headers: this.getHeaders() });
  }
}
