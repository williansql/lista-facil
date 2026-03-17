import { ChangeDetectionStrategy, Component, LOCALE_ID, inject, signal } from '@angular/core';
import { RouterOutlet, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { registerLocaleData, CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import localePt from '@angular/common/locales/pt';
import { AuthService } from './services/auth.service';

registerLocaleData(localePt);

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterModule, MatIconModule, CommonModule, FormsModule],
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
                <div class="relative group">
                  <button class="text-gray-500 hover:text-blue-600 cursor-pointer flex items-center gap-1 text-sm font-medium transition-colors p-2">
                    <mat-icon class="text-sm">settings</mat-icon>
                  </button>
                  <div class="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                    <div class="py-1">
                      <button (click)="openChangePassword()" class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer">
                        <mat-icon class="text-sm">lock_reset</mat-icon> Trocar Senha
                      </button>
                      <button (click)="authService.logout()" class="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer">
                        <mat-icon class="text-sm">logout</mat-icon> Sair
                      </button>
                    </div>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
      </nav>

      <!-- Main Content -->
      <main class="py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <router-outlet></router-outlet>
      </main>

      <!-- Change Password Modal -->
      @if (showChangePassword()) {
        <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div class="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl">
            <div class="flex items-center justify-between mb-6">
              <h2 class="text-xl font-semibold text-gray-900">Trocar Senha</h2>
              <button (click)="closeChangePassword()" class="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            
            @if (changePasswordError()) {
              <div class="bg-red-50 text-red-600 p-3 rounded-xl mb-4 text-sm">
                {{ changePasswordError() }}
              </div>
            }

            @if (changePasswordSuccess()) {
              <div class="bg-green-50 text-green-700 p-3 rounded-xl mb-4 text-sm">
                Senha alterada com sucesso!
              </div>
            } @else {
              <form (ngSubmit)="onChangePassword()" class="space-y-4">
                <div>
                  <label for="current-password" class="block text-sm font-medium text-gray-700 mb-1">Senha Atual</label>
                  <input type="password" id="current-password" [(ngModel)]="currentPassword" name="currentPassword" required class="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                </div>
                <div>
                  <label for="new-password" class="block text-sm font-medium text-gray-700 mb-1">Nova Senha</label>
                  <input type="password" id="new-password" [(ngModel)]="newPassword" name="newPassword" required class="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                </div>
                <div>
                  <label for="confirm-password" class="block text-sm font-medium text-gray-700 mb-1">Confirmar Nova Senha</label>
                  <input type="password" id="confirm-password" [(ngModel)]="confirmPassword" name="confirmPassword" required class="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                </div>
                
                <div class="flex justify-end gap-3 mt-6">
                  <button type="button" (click)="closeChangePassword()" class="px-4 py-2 rounded-xl font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer">
                    Cancelar
                  </button>
                  <button type="submit" [disabled]="changePasswordLoading()" class="px-4 py-2 rounded-xl font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-2">
                    {{ changePasswordLoading() ? 'Salvando...' : 'Salvar Senha' }}
                  </button>
                </div>
              </form>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .animate-fade-in { animation: fadeIn 0.2s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class App {
  authService = inject(AuthService);
  
  showChangePassword = signal(false);
  changePasswordLoading = signal(false);
  changePasswordError = signal('');
  changePasswordSuccess = signal(false);
  
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';

  openChangePassword() {
    this.showChangePassword.set(true);
    this.changePasswordError.set('');
    this.changePasswordSuccess.set(false);
    this.currentPassword = '';
    this.newPassword = '';
    this.confirmPassword = '';
  }

  closeChangePassword() {
    this.showChangePassword.set(false);
  }

  async onChangePassword() {
    if (!this.currentPassword || !this.newPassword || !this.confirmPassword) {
      this.changePasswordError.set('Por favor, preencha todos os campos.');
      return;
    }

    if (this.newPassword.length < 6) {
      this.changePasswordError.set('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      this.changePasswordError.set('As novas senhas não coincidem.');
      return;
    }

    this.changePasswordLoading.set(true);
    this.changePasswordError.set('');

    try {
      await this.authService.changePassword(this.currentPassword, this.newPassword);
      this.changePasswordSuccess.set(true);
      setTimeout(() => {
        this.closeChangePassword();
      }, 2000);
    } catch (err: unknown) {
      console.error(err);
      this.changePasswordError.set('Erro ao alterar a senha. Verifique se a senha atual está correta.');
    } finally {
      this.changePasswordLoading.set(false);
    }
  }
}
