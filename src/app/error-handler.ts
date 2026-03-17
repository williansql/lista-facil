import { ErrorHandler, Injectable, NgZone, inject } from '@angular/core';
import { ToastService } from './services/toast.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private toastService = inject(ToastService);
  private zone = inject(NgZone);

  handleError(error: any): void {
    console.error('Global Error Handler caught:', error);
    
    let message = 'An unexpected error occurred.';
    
    if (error instanceof Error) {
      try {
        // Try to parse as FirestoreErrorInfo
        const errInfo = JSON.parse(error.message);
        if (errInfo && errInfo.error) {
          if (errInfo.error.includes('Missing or insufficient permissions')) {
            message = 'You do not have permission to perform this action.';
          } else {
            message = 'A database error occurred: ' + errInfo.error;
          }
        } else {
          message = error.message;
        }
      } catch {
        // Not a JSON string, just use the message
        if (error.message.includes('Missing or insufficient permissions')) {
          message = 'You do not have permission to perform this action.';
        } else {
          message = error.message;
        }
      }
    }

    this.zone.run(() => {
      this.toastService.show(message, 'error');
    });
  }
}
