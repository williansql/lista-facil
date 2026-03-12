import { ChangeDetectionStrategy, Component, LOCALE_ID, inject } from '@angular/core';
import { RouterOutlet, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { registerLocaleData, CommonModule } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { AuthService } from './services/auth.service';

registerLocaleData(localePt);

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterModule, MatIconModule, CommonModule],
  providers: [{ provide: LOCALE_ID, useValue: 'pt-BR' }],
  template: `
    <div class="min-h-screen bg-slate-50 font-sans">
      <!-- Navbar -->
      <nav class="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex justify-between h-16">
            <div class="flex items-center cursor-pointer" routerLink="/">
              <div class="flex-shrink-0 flex items-center gap-2">
                <div class="bg-blue-600 text-white p-1.5 rounded-lg">
                  <mat-icon>shopping_cart</mat-icon>
                </div>
                <span class="font-bold text-xl tracking-tight text-gray-900 font-display">SmartCart</span>
              </div>
            </div>
            <div class="flex items-center gap-4">
              @if (authService.currentUser()) {
                <span class="text-sm text-gray-600 hidden sm:inline-block">{{ authService.currentUser()?.email }}</span>
                <button (click)="authService.logout()" class="text-gray-500 hover:text-red-600 cursor-pointer flex items-center gap-1 text-sm font-medium transition-colors">
                  <mat-icon class="text-sm">logout</mat-icon> Sair
                </button>
              }
            </div>
          </div>
        </div>
      </nav>

      <!-- Main Content -->
      <main class="py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    :host { display: block; }
  `]
})
export class App {
  authService = inject(AuthService);
}
