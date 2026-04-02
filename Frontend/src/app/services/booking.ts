import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface BookingData {
  customerId?: string;
  customerName: string;
  customerContact: string;
  customerAge?: number;
  date: string;
  time: string;
  pickupLocation: string;
  pickupLink?: string;
  destinationLocation: string;
  tripType?: string;
  vehicleType?: string;
  vehicle?: string;
  driverId?: string | null;
  startingKm?: number;
  endingKm?: number;
  status?: string;
}

@Injectable({
  providedIn: 'root',
})
export class BookingService {
  private baseUrl = `${environment.apiUrl}/v1/bookings`;

  constructor(private http: HttpClient) { }

  // Get all bookings
  getBookings(): Observable<any[]> {
    return this.http.get<any[]>(this.baseUrl);
  }

  // Get single booking by ID
  getBookingById(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/${id}`);
  }

  // Create booking with customer details
  createBooking(data: BookingData): Observable<any> {
    return this.http.post<any>(this.baseUrl, data);
  }

  // Update booking
  updateBooking(id: string, data: any): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/${id}`, data);
  }

  // Delete booking
  deleteBooking(id: string): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/${id}`);
  }

  // Get bookings for calendar view (with date range)
  getCalendarBookings(start: string, end: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/calendar?start=${start}&end=${end}`);
  }

  // Get bookings by customer
  getBookingsByCustomer(customerId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/customer/${customerId}`);
  }

  // Send custom WhatsApp message
  sendWhatsApp(number: string, message: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/v1/admin/whatsapp/send`, { number, message });
  }

  // Restart WhatsApp Client
  restartWhatsApp(): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/v1/admin/whatsapp/restart`, {});
  }

  // Disconnect WhatsApp Client
  disconnectWhatsApp(): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/v1/admin/whatsapp/disconnect`, {});
  }

  // Check driver availability for conflict detection
  checkDriverAvailability(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/check-driver-availability`, payload);
  }
}
