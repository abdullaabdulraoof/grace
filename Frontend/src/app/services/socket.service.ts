import { Injectable, NgZone } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, BehaviorSubject } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class SocketService {
  private socket: Socket | null = null;
  private readonly SOCKET_URL = environment.socketUrl || 'http://localhost:5000';
  private activeRooms: Map<string, { type: string; id?: string }> = new Map();

  // Connection status observable
  private connectionStatus = new BehaviorSubject<boolean>(false);
  public connectionStatus$ = this.connectionStatus.asObservable();

  constructor(private ngZone: NgZone) { }

  connect(): void {
    if (this.socket) {
      if (this.socket.connected) return;
      this.socket.connect();
      return;
    }

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');

    this.socket = io(this.SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    this.socket.on('connect', () => {
      console.log('[SocketService] ✅ Socket connected:', this.socket?.id);
      this.ngZone.run(() => {
        this.connectionStatus.next(true);
      });
      this.rejoinActiveRooms();
    });

    this.socket.on('disconnect', (reason) => {
      console.warn('[SocketService] ❌ Socket disconnected:', reason);
      this.ngZone.run(() => {
        this.connectionStatus.next(false);
      });
    });

    this.socket.on('connect_error', (error) => {
      console.error('[SocketService] Connection error:', error.message);
      this.ngZone.run(() => {
        this.connectionStatus.next(false);
      });
    });
  }

  private rejoinActiveRooms(): void {
    if (!this.socket?.connected) return;

    this.activeRooms.forEach((room, key) => {
      this.socket?.emit(`join:${room.type}`, room.id);
      console.log(`[SocketService] 🔄 Rejoined room: ${key}`);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.activeRooms.clear();
      this.connectionStatus.next(false);
    }
  }

  joinAdminRoom(): void {
    const key = 'admin';
    this.activeRooms.set(key, { type: 'admin' });
    if (this.socket?.connected) {
      this.socket.emit('join:admin');
      console.log('[SocketService] ✅ Joined admin room');
    } else {
      this.connect();
    }
  }

  joinDriverRoom(driverId: string): void {
    if (!driverId) return;
    const key = `driver_${driverId}`;
    this.activeRooms.set(key, { type: 'driver', id: driverId });
    if (this.socket?.connected) {
      this.socket.emit('join:driver', driverId);
      console.log('[SocketService] ✅ Joined driver room:', driverId);
    } else {
      this.connect();
    }
  }

  joinCustomerRoom(customerId: string): void {
    if (!customerId) return;
    const key = `customer_${customerId}`;
    this.activeRooms.set(key, { type: 'customer', id: customerId });
    if (this.socket?.connected) {
      this.socket.emit('join:customer', customerId);
      console.log('[SocketService] ✅ Joined customer room:', customerId);
    } else {
      this.connect();
    }
  }

  listen<T = any>(eventName: string): Observable<T> {
    return new Observable<T>((subscriber) => {
      if (!this.socket) {
        this.connect();
      }

      const handler = (data: T) => {
        this.ngZone.run(() => {
          subscriber.next(data);
        });
      };

      this.socket?.on(eventName, handler);

      return () => {
        if (this.socket) {
          this.socket.off(eventName, handler);
        }
      };
    });
  }

  emit(eventName: string, data: any): void {
    if (this.socket?.connected) {
      this.socket.emit(eventName, data);
    } else {
      console.warn(`[SocketService] Cannot emit ${eventName} - socket not connected`);
      this.connect();
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}
