import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class ReviewService {
    // Assuming environment.apiUrl points to 'http://localhost:5000/api'
    private apiUrl = `${environment.apiUrl}/v1/reviews`;

    constructor(private http: HttpClient) { }

    addReview(data: any): Observable<any> {
        return this.http.post(`${this.apiUrl}/add`, data);
    }

    getDriverReviews(driverId: string): Observable<any> {
        return this.http.get(`${this.apiUrl}/driver/${driverId}`);
    }

    getReviewByBooking(bookingId: string): Observable<any> {
        return this.http.get(`${this.apiUrl}/booking/${bookingId}`);
    }

    deleteReview(reviewId: string): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${reviewId}`);
    }

    updateReview(reviewId: string, data: { rating?: number; comment?: string }): Observable<any> {
        return this.http.put(`${this.apiUrl}/${reviewId}`, data);
    }
}
