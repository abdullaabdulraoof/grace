import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private baseUrl = `${environment.apiUrl}/v1/admin`;

  constructor(private http: HttpClient) { }

  /** ✅ Get all customers */
  getCustomers(): Observable<any[]> {
    return this.http.get<any>(`${this.baseUrl}/customers`).pipe(
      map((res: any) => res.customers)
    );
  }


  /** ✅ Add a new customer */
  addCustomer(customer: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/customers`, customer);
  }

  /** ✅ Update a customer by ID */
  updateCustomer(id: string, customer: any): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/customers/${id}`, customer);
  }

  /** ✅ Delete a customer by ID */
  deleteCustomer(id: string): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/customers/${id}`);
  }
}
