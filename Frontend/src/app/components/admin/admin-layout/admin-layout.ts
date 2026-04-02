import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, ViewChildren, QueryList, ElementRef, HostListener } from '@angular/core';
import { Router, RouterLinkActive, RouterLink, RouterOutlet } from '@angular/router';
import {
  LucideAngularModule,
  LayoutDashboard,
  Users,
  UserCircle,
  Calendar,
  LogOut,
  Menu,
  X,
  Bell,
  Settings,
  Car,
  MessageCircle,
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
  selector: 'app-admin-layout',
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    DatePipe,
    LucideAngularModule,
  ],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.css',
})
export class AdminLayout implements OnInit, OnDestroy {
  currentYear = new Date().getFullYear();
  currentDate = new Date();
  currentTime = '';
  private socketSubscription?: Subscription;

  // Notification dropdown
  // Notification dropdown
  showNotificationDropdown = false;
  notifications: Notification[] = [];
  unreadCount = 0;

  private socketService = inject(SocketService);
  private notificationService = inject(NotificationService);
  private toastService = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);

  readonly LayoutDashboard = LayoutDashboard;
  readonly Users = Users;
  readonly UserCircle = UserCircle;
  readonly Car = Car;
  readonly Calendar = Calendar;
  readonly LogOut = LogOut;
  readonly Menu = Menu;
  readonly X = X;
  readonly Bell = Bell;
  readonly Settings = Settings;
  readonly MessageCircle = MessageCircle;

  menuItems = [
    { label: 'Dashboard', route: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Drivers', route: '/admin/drivers', icon: Car },
    { label: 'Customers', route: '/admin/customers', icon: Users },
    { label: 'Bookings', route: '/admin/booking', icon: Calendar },
    { label: 'Booking Calendar', route: '/admin/booking-calendar', icon: Calendar },
    { label: 'WhatsApp', route: '/admin/whatsapp', icon: MessageCircle },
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

  constructor(private router: Router) { }

  ngOnInit() {
    this.updateTime();
    setInterval(() => this.updateTime(), 60000);

    // Initialize socket connection
    this.socketService.connect();
    this.socketService.joinAdminRoom();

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
    if (this.socketSubscription) {
      this.socketSubscription.unsubscribe();
    }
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
    // Not supported with persistent storage in this interaction, or define clear all API
    // For now just hide dropdown
    this.showNotificationDropdown = false;
  }

  updateUnreadCount() {
    // Handled by service
  }

  getNotificationIcon(type: string): string {
    switch (type) {
      case 'customer_created':
        return '👤';
      case 'new_booking_request':
        return '📝';
      case 'ride_started':
        return '🚗';
      case 'ride_completed':
        return '✅';
      case 'ride_cancelled':
        return '❌';
      default:
        return '🔔';
    }
  }

  updateTime() {
    const now = new Date();
    this.currentTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  handleNotificationClick(notification: any) {
    if (['new_booking_request', 'ride_started', 'ride_completed', 'ride_cancelled'].includes(notification.type)) {
      this.router.navigate(['/admin/booking']);
    }
    this.showNotificationDropdown = false;
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('userType');
    this.socketService.disconnect();
    this.router.navigate(['/login']);
  }
}
