
import { Component, OnDestroy, inject, ChangeDetectorRef, ViewChildren, QueryList, ElementRef, HostListener } from '@angular/core';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { NgIf, NgFor, DatePipe } from '@angular/common';
import {
  LucideAngularModule,
  Home,
  History,
  Star,
  LogOut,
  User,
  Menu,
  X,
  Bell,
  Car,
} from 'lucide-angular';
import { SocketService } from '../../../services/socket.service';
import { NotificationService } from '../../../services/notification.service';
import { ToastService } from '../../../services/toast';
import { Subscription } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface Notification {
  _id: string;
  type: string;
  message: string;
  createdAt: string;
  isRead: boolean;
}

@Component({
  selector: 'app-customer-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgIf, NgFor, LucideAngularModule, DatePipe],
  templateUrl: './customer-layout.html',
  styleUrls: ['./customer-layout.css'],
})
export class CustomerLayout implements OnDestroy {
  sidebarOpen = false;
  customerName = '';
  customerPhone = '';
  customerId = '';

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
  private http = inject(HttpClient);

  // Icons
  readonly Home = Home;
  readonly History = History;
  readonly Star = Star;
  readonly LogOut = LogOut;
  readonly User = User;
  readonly Menu = Menu;
  readonly X = X;
  readonly Bell = Bell;
  readonly Car = Car;

  menuItems = [
    { label: 'Dashboard', route: '/customer/dashboard', icon: Home },
    { label: 'My Ride', route: '/customer/my-ride', icon: Car },
    { label: 'Ride History', route: '/customer/history', icon: History },
    { label: 'Feedback', route: '/customer/feedback', icon: Star },
    { label: 'Profile', route: '/customer/profile', icon: User },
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
    const token = localStorage.getItem('token');
    const userType = localStorage.getItem('userType');
    const userId = localStorage.getItem('userId');
    const customerData = localStorage.getItem('customerData'); // ⬅️ ADD THIS

    // ❌ No token or wrong type = redirect
    if (!token || userType !== 'customer' || !userId) {
      this.router.navigate(['/home']);
      return;
    }

    this.customerId = userId;

    if (customerData) {
      try {
        const customer = JSON.parse(customerData);
        this.customerName = customer.name ?? 'Customer';
        this.customerPhone = customer.contact ?? '';
        this.customerId = customer._id ?? userId; // fallback
      } catch (err) {
        console.error('Invalid customerData in storage');
      }
    }

    // Load additional data from backend
    this.loadCustomerInfo();

    this.startClock();

    // Initialize socket
    this.socketService.connect();
    this.socketService.joinCustomerRoom(this.customerId);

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

  loadCustomerInfo() {
    const customerToken = localStorage.getItem('token');
    const customerData = localStorage.getItem('customerData');

    if (customerToken && customerData) {
      try {
        const customer = JSON.parse(customerData);
        this.customerName = customer.name || 'Customer';
        this.customerPhone = customer.contact || '';
        this.customerId = customer._id || '';
      } catch (e) {
        localStorage.removeItem('customerToken');
        localStorage.removeItem('customerData');
        this.router.navigate(['/home']);
      }
    } else {
      this.router.navigate(['/home']);
    }
  }

  handleNotificationClick(notification: any) {
    if (['booking_confirmed', 'ride_started', 'ride_completed', 'ride_cancelled'].includes(notification.type)) {
      this.router.navigate(['/customer/history']);
    }
    this.showNotificationDropdown = false;
  }

  // ⏰ Clock update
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

  // 🔔 Notifications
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
  getNotificationIcon(type: string) {
    switch (type) {
      case 'booking_confirmed':
        return '✔️';
      case 'booking_cancelled':
        return '❌';
      case 'driver_assigned':
        return '🚗';
      case 'ride_started':
        return '🏁';
      case 'ride_completed':
        return '✅';
      default:
        return '🔔';
    }
  }

  toggleSidebar() {
    this.sidebarOpen = !this.sidebarOpen;
  }

  // 🚪 Logout
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('userType');
    localStorage.removeItem('userId');
    localStorage.removeItem('customerData');

    this.socketService.disconnect();
    this.router.navigate(['/home']);
  }
}
