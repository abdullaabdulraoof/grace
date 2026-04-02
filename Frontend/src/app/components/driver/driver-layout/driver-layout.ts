import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, ViewChildren, QueryList, ElementRef, HostListener } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideAngularModule,
  LayoutDashboard,
  Calendar,
  User,
  LogOut,
  Menu,
  X,
  Bell,
  Car,
} from 'lucide-angular';
import { SocketService } from '../../../services/socket.service';
import { NotificationService } from '../../../services/notification.service';
import { ToastService } from '../../../services/toast';
import { Subscription } from 'rxjs';

interface Notification {
  _id: string;
  type: string;
  message: string;
  createdAt: string;
  isRead: boolean;
}

@Component({
  selector: 'app-driver-layout',
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    DatePipe,
    LucideAngularModule,
  ],
  templateUrl: './driver-layout.html',
  styleUrls: ['./driver-layout.css'],
})
export class DriverLayout implements OnInit, OnDestroy {
  currentYear = new Date().getFullYear();
  currentDate = new Date();
  currentTime = '';
  private timer: any;
  private socketSubscription?: Subscription;

  // Notification dropdown
  showNotificationDropdown = false;
  notifications: Notification[] = [];
  unreadCount = 0;

  private socketService = inject(SocketService);
  private notificationService = inject(NotificationService);
  private toastService = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);

  readonly LayoutDashboard = LayoutDashboard;
  readonly Calendar = Calendar;
  readonly User = User;
  readonly LogOut = LogOut;
  readonly Menu = Menu;
  readonly X = X;
  readonly Bell = Bell;
  readonly Car = Car;

  menuItems = [
    { label: 'Dashboard', route: '/driver/driver-dashboard', icon: LayoutDashboard },
    { label: 'Current Ride', route: '/driver/driver-current-ride', icon: Car },
    { label: 'My Bookings', route: '/driver/driver-booking', icon: Calendar },
    { label: 'Profile', route: '/driver/driver-profile', icon: User },
  ];

  @ViewChildren('notificationContainer') notificationContainers!: QueryList<ElementRef>;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    let clickedInside = false;
    this.notificationContainers?.forEach(container => {
      if (container.nativeElement.contains(event.target)) {
        clickedInside = true;
      }
    });

    if (!clickedInside) {
      this.showNotificationDropdown = false;
    }
  }

  constructor(private router: Router) {
    this.startClock();
  }

  ngOnInit() {
    // Use consistent authentication pattern
    const token = localStorage.getItem('token');
    const userType = localStorage.getItem('userType');
    const userId = localStorage.getItem('userId');

    if (!token || userType !== 'driver' || !userId) {
      this.router.navigate(['/login']);
      return;
    }

    const driverId = userId;

    // Connect socket for driver
    this.socketService.connect();
    this.socketService.joinDriverRoom(driverId);

    // Initialize notifications (setup listeners and fetch initial)
    this.notificationService.initialize();

    // Subscribe to notifications stream
    this.socketSubscription = this.notificationService.notifications$.subscribe(notifications => {
      this.notifications = notifications;
      this.cdr.detectChanges();
    });

    this.notificationService.unreadCount$.subscribe(count => {
      this.unreadCount = count;
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
    if (this.socketSubscription) this.socketSubscription.unsubscribe();
    this.socketService.disconnect();
  }

  addNotification(notification: any) {
    // Handled by service
  }

  toggleNotificationDropdown() {
    this.showNotificationDropdown = !this.showNotificationDropdown;
  }

  markAsRead(notificationId: string) {
    this.notificationService.markAsRead(notificationId).subscribe();
  }

  markAllAsRead() {
    this.notificationService.markAllAsRead().subscribe();
  }

  clearNotifications() {
    this.showNotificationDropdown = false;
  }

  updateUnreadCount() {
    // Handled by service
  }

  getNotificationIcon(type: string): string {
    switch (type) {
      case 'booking_assigned':
        return '📋';
      default:
        return '🔔';
    }
  }

  startClock() {
    this.updateTime();
    this.timer = setInterval(() => this.updateTime(), 1000);
  }

  updateTime() {
    const now = new Date();
    this.currentTime = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }

  handleNotificationClick(notification: any) {
    if (notification.type === 'booking_assigned') {
      this.router.navigate(['/driver/driver-booking']);
    }
    this.showNotificationDropdown = false;
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('userType');
    localStorage.removeItem('userId');
    this.socketService.disconnect();
    this.router.navigate(['/login']);
  }
}
