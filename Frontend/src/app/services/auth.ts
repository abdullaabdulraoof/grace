import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private baseUrl = `${environment.apiUrl}/v1/auth`;

  constructor(private http: HttpClient) { }

  login(credentials: { email: string; password: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}/login`, credentials);
  }

  // Helper method to check if user is logged in
  isLoggedIn(): boolean {
    const token = localStorage.getItem('token');
    const userType = localStorage.getItem('userType');
    const userId = localStorage.getItem('userId');
    return !!(token && userType && userId);
  }

  // Helper method to get current token
  getToken(): string | null {
    return localStorage.getItem('token');
  }

  // Helper method to get user type
  getUserType(): string | null {
    return localStorage.getItem('userType');
  }

  // Helper method to get user ID
  getUserId(): string | null {
    return localStorage.getItem('userId');
  }

  // Helper method to logout
  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('userType');
    localStorage.removeItem('userId');
    localStorage.removeItem('customerData'); // Clear customer data if exists
  }
}
