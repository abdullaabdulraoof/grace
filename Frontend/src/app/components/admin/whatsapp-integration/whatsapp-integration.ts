import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, MessageCircle, RefreshCw, CheckCircle2, AlertCircle, QrCode } from 'lucide-angular';
import { SocketService } from '../../../services/socket.service';
import { BookingService } from '../../../services/booking';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-whatsapp-integration',
    standalone: true,
    imports: [CommonModule, LucideAngularModule],
    templateUrl: './whatsapp-integration.html',
})
export class WhatsAppIntegrationComponent implements OnInit, OnDestroy {
    private socketService = inject(SocketService);
    private bookingService = inject(BookingService);
    private subscriptions: Subscription[] = [];

    readonly MessageCircle = MessageCircle;
    readonly RefreshCw = RefreshCw;
    readonly CheckCircle2 = CheckCircle2;
    readonly AlertCircle = AlertCircle;
    readonly QrCode = QrCode;

    qrCode: string | null = null;
    status: 'connecting' | 'loading' | 'qr' | 'ready' | 'error' | 'disconnected' | 'idle' = 'idle';
    errorMessage: string | null = null;
    loadingProgress = { percent: 0, message: '' };
    connectionSeconds: number = 0;
    private timerInterval: any;
    manualQrRequested: boolean = false;

    ngOnInit() {
        this.socketService.connect();

        // Listen for status updates
        this.subscriptions.push(
            this.socketService.listen('whatsapp:status').subscribe((data: any) => {
                this.handleStatusUpdate(data.status);
            })
        );

        // Check current status immediately
        this.socketService.emit('whatsapp:get_status', {});

        // Listen for WhatsApp events
        this.subscriptions.push(
            this.socketService.listen('whatsapp:qr').subscribe((qr: string) => {
                if (this.manualQrRequested) {
                    this.qrCode = qr;
                    this.status = 'qr';
                }
            })
        );

        this.subscriptions.push(
            this.socketService.listen('whatsapp:loading').subscribe((data: any) => {
                if (this.manualQrRequested || this.status === 'ready') {
                    this.status = 'loading';
                    this.loadingProgress = data;
                }
            })
        );

        this.subscriptions.push(
            this.socketService.listen('whatsapp:authenticated').subscribe(() => {
                this.status = 'ready'; // Transitional
            })
        );

        this.subscriptions.push(
            this.socketService.listen('whatsapp:ready').subscribe(() => {
                this.status = 'ready';
                this.qrCode = null;
                this.manualQrRequested = true; // Implicitly true if ready
            })
        );

        this.subscriptions.push(
            this.socketService.listen('whatsapp:auth_failure').subscribe((msg: string) => {
                if (this.manualQrRequested) {
                    this.status = 'error';
                    this.errorMessage = msg;
                }
            })
        );

        this.subscriptions.push(
            this.socketService.listen('whatsapp:disconnected').subscribe((reason: string) => {
                this.status = 'idle'; // Go back to idle/start screen
                this.errorMessage = reason;
                this.manualQrRequested = false; // Reset manual request
                this.qrCode = null;
                this.stopConnectionTimer();
            })
        );
    }

    private handleStatusUpdate(status: string) {
        if (status === 'ready') {
            this.status = 'ready';
            this.manualQrRequested = true;
        } else if (status === 'initializing' || status === 'connecting') {
            if (this.manualQrRequested) {
                this.status = 'connecting';
            }
        } else if (status === 'qr_ready') {
            if (this.manualQrRequested) {
                this.status = 'qr';
            }
        } else if (status === 'error') {
            if (this.manualQrRequested) {
                this.status = 'error';
            }
        } else {
            // Default or disconnected -> idle
            if (!this.manualQrRequested) {
                this.status = 'idle';
            }
        }
    }

    ngOnDestroy() {
        this.subscriptions.forEach(s => s.unsubscribe());
        this.stopConnectionTimer();
    }

    private startConnectionTimer() {
        this.stopConnectionTimer();
        this.connectionSeconds = 10; // Start from 10
        this.timerInterval = setInterval(() => {
            if (this.status === 'connecting' && this.connectionSeconds > 0) {
                this.connectionSeconds--;
            } else if (this.status !== 'connecting') {
                this.stopConnectionTimer();
            }
        }, 1000);
    }

    private stopConnectionTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    startConnection() {
        this.manualQrRequested = true;
        this.retry();
    }

    retry() {
        this.status = 'connecting';
        this.errorMessage = null;
        this.qrCode = null;
        this.startConnectionTimer();

        this.bookingService.restartWhatsApp().subscribe({
            next: () => {
                console.log('[WhatsAppIntegration] Restart initiated');
            },
            error: (err) => {
                this.status = 'error';
                this.errorMessage = 'Failed to initiate restart: ' + (err.error?.message || 'Server error');
                this.stopConnectionTimer();
            }
        });
    }

    disconnect() {
        this.bookingService.disconnectWhatsApp().subscribe({
            next: () => {
                // The socket event 'whatsapp:disconnected' will handle state update to 'idle'
                console.log('[WhatsAppIntegration] Disconnect initiated');
            },
            error: (err: any) => {
                console.error('Disconnect failed', err);
            }
        });
    }
}
