import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  message: string;
  type: 'error' | 'success' | 'info';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  currentToast = signal<ToastMessage | null>(null);

  show(message: string, type: 'error' | 'success' | 'info' = 'info') {
    this.currentToast.set({ message, type });
    setTimeout(() => {
      this.currentToast.set(null);
    }, 5000);
  }
}
