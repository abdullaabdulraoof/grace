import { Component, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { ToastService } from '../../../services/toast';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [NgFor],
  template: `
    <div class="fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      <div *ngFor="let toast of toastService.toasts$()"
        class="pointer-events-auto rounded-lg shadow-lg p-4 flex items-start gap-3 animate-slide-in"
        [class]="getToastClasses(toast.type)">
        
        <!-- Icon -->
        <span class="text-lg flex-shrink-0">
          {{ toast.type === 'success' ? '✓' : toast.type === 'error' ? '✕' : toast.type === 'warning' ? '!' : 'ℹ' }}
        </span>
        
        <!-- Content -->
        <div class="flex-1 min-w-0">
          <p class="font-medium text-sm">{{ toast.title }}</p>
          <p class="text-sm opacity-80">{{ toast.message }}</p>
        </div>
        
        <!-- Close -->
        <button (click)="toastService.remove(toast.id)" 
          class="flex-shrink-0 opacity-60 hover:opacity-100 cursor-pointer text-lg leading-none">
          ×
        </button>
      </div>
    </div>
  `,
  styles: [`
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
    .animate-slide-in {
      animation: slideIn 0.2s ease-out;
    }
  `]
})
export class ToastComponent {
  toastService = inject(ToastService);

  getToastClasses(type: string): string {
    switch (type) {
      case 'success':
        return 'bg-green-600 text-white';
      case 'error':
        return 'bg-red-600 text-white';
      case 'warning':
        return 'bg-yellow-500 text-white';
      case 'info':
        return 'bg-blue-600 text-white';
      default:
        return 'bg-gray-800 text-white';
    }
  }
}
