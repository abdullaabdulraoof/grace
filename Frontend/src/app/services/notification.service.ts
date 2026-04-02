import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { SocketService } from './socket.service';

export interface Notification {
    _id: string;
    role: string;
    type: string;
    message: string;
    data: any;
    isRead: boolean;
    createdAt: string;
}

@Injectable({
    providedIn: 'root'
})
export class NotificationService {
    private apiUrl = `${environment.apiUrl}/v1/notifications`;

    private notificationsSubject = new BehaviorSubject<Notification[]>([]);
    public notifications$ = this.notificationsSubject.asObservable();

    private unreadCountSubject = new BehaviorSubject<number>(0);
    public unreadCount$ = this.unreadCountSubject.asObservable();

    constructor(
        private http: HttpClient,
        private socketService: SocketService
    ) { }

    initialize() {
        this.setupSocketListeners();
        this.fetchNotifications().subscribe();
    }

    fetchNotifications() {
        return this.http.get<any>(this.apiUrl).pipe(
            tap(response => {
                this.notificationsSubject.next(response.notifications);
                this.unreadCountSubject.next(response.unreadCount);
            })
        );
    }

    markAsRead(id: string) {
        return this.http.put(`${this.apiUrl}/${id}/read`, {}).pipe(
            tap(() => {
                const current = this.notificationsSubject.value;
                const updated = current.map(n =>
                    n._id === id ? { ...n, isRead: true } : n
                );
                this.notificationsSubject.next(updated);
                this.updateUnreadCount(updated);
            })
        );
    }

    markAllAsRead() {
        return this.http.put(`${this.apiUrl}/read-all`, {}).pipe(
            tap(() => {
                const current = this.notificationsSubject.value;
                const updated = current.map(n => ({ ...n, isRead: true }));
                this.notificationsSubject.next(updated);
                this.unreadCountSubject.next(0);
            })
        );
    }

    private updateUnreadCount(notifications: Notification[]) {
        const count = notifications.filter(n => !n.isRead).length;
        this.unreadCountSubject.next(count);
    }

    private setupSocketListeners() {
        const userType = localStorage.getItem('userType');
        let eventName = '';

        if (userType === 'admin') eventName = 'notification:admin';
        else if (userType === 'driver') eventName = 'notification:driver';
        else if (userType === 'customer') eventName = 'notification:customer';

        if (eventName) {
            console.log(`[NotificationService] Initializing listener for ${eventName}`);
            this.socketService.listen(eventName).subscribe((notification: Notification) => {
                console.log('[NotificationService] Real-time notification received:', notification);
                const current = this.notificationsSubject.value;

                // Check if duplicate (just in case)
                if (!current.find(n => n._id === notification._id)) {
                    // If notification comes from socket without _id (legacy code), we might have issues marking it as read.
                    // However, my updated backend sends _id.
                    const newNotification = { ...notification, isRead: false, createdAt: notification.createdAt || new Date().toISOString() };
                    this.notificationsSubject.next([newNotification, ...current]);
                    this.updateUnreadCount([newNotification, ...current]);

                    // Play sound if needed (user asked to REMOVE sound in previous chat, so we do nothing here)
                }
            });
        } else {
            console.warn('[NotificationService] No userType found, skipping socket listener setup');
        }
    }
}
