import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="min-h-[80vh] flex items-center justify-center">
      <div class="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 w-full max-w-md">
        <div class="text-center mb-8">
          <div class="bg-blue-600 text-white p-3 rounded-2xl inline-block mb-4">
            <mat-icon class="w-8 h-8 text-3xl flex items-center justify-center">shopping_cart</mat-icon>
          </div>
          <h1 class="text-3xl font-bold text-gray-900 font-display">Smart Cart BR</h1>
          <p class="text-gray-500 mt-2">
            {{ isForgotPassword() ? 'Recupere sua senha' : 'Faça login para gerenciar suas listas' }}
          </p>
        </div>

        @if (error()) {
          <div class="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm">
            {{ error() }}
          </div>
        }

        @if (successMessage()) {
          <div class="bg-green-50 text-green-700 p-4 rounded-xl mb-6 text-sm">
            {{ successMessage() }}
          </div>
        }

        @if (isForgotPassword()) {
          <form (ngSubmit)="onResetPassword()" class="space-y-4">
            <div>
              <label for="reset-email" class="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
              <input type="email" id="reset-email" [(ngModel)]="email" name="email" required class="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500">
            </div>
            <button type="submit" [disabled]="loading()" class="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 cursor-pointer">
              {{ loading() ? 'Enviando...' : 'Enviar link de recuperação' }}
            </button>
            <div class="mt-4 text-center">
              <button type="button" (click)="toggleForgotPassword()" class="text-gray-500 hover:text-gray-700 text-sm font-medium cursor-pointer">
                Voltar para o login
              </button>
            </div>
          </form>
        } @else {
          <form (ngSubmit)="onSubmit()" class="space-y-4">
            <div>
              <label for="email" class="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
              <input type="email" id="email" [(ngModel)]="email" name="email" required class="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500">
            </div>
            <div>
              <div class="flex justify-between items-center mb-1">
                <label for="password" class="block text-sm font-medium text-gray-700">Senha</label>
                @if (isLogin()) {
                  <button type="button" (click)="toggleForgotPassword()" class="text-blue-600 hover:underline text-xs font-medium cursor-pointer">
                    Esqueceu a senha?
                  </button>
                }
              </div>
              <input type="password" id="password" [(ngModel)]="password" name="password" required class="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500">
            </div>
            <button type="submit" [disabled]="loading()" class="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 cursor-pointer">
              {{ loading() ? 'Aguarde...' : (isLogin() ? 'Entrar' : 'Criar Conta') }}
            </button>
          </form>

          <div class="mt-6 text-center">
            <button (click)="toggleMode()" class="text-blue-600 hover:underline text-sm font-medium cursor-pointer">
              {{ isLogin() ? 'Não tem uma conta? Cadastre-se' : 'Já tem uma conta? Faça login' }}
            </button>
          </div>
        }
      </div>
    </div>
  `
})
export class AuthComponent {
  authService = inject(AuthService);
  
  isLogin = signal(true);
  isForgotPassword = signal(false);
  loading = signal(false);
  error = signal('');
  successMessage = signal('');
  
  email = '';
  password = '';

  toggleMode() {
    this.isLogin.set(!this.isLogin());
    this.error.set('');
    this.successMessage.set('');
  }

  toggleForgotPassword() {
    this.isForgotPassword.set(!this.isForgotPassword());
    this.error.set('');
    this.successMessage.set('');
  }

  async onResetPassword() {
    if (!this.email) {
      this.error.set('Por favor, informe seu e-mail.');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.successMessage.set('');

    try {
      await this.authService.resetPassword(this.email);
      this.successMessage.set('Se este e-mail estiver cadastrado, você receberá um link para redefinir sua senha.');
    } catch (err: unknown) {
      console.error(err);
      this.error.set('Ocorreu um erro ao tentar redefinir a senha.');
    } finally {
      this.loading.set(false);
    }
  }

  async onSubmit() {
    if (!this.email || !this.password) {
      this.error.set('Por favor, preencha todos os campos.');
      return;
    }
    
    if (!this.isLogin() && this.password.length < 6) {
      this.error.set('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    
    this.loading.set(true);
    this.error.set('');
    
    try {
      if (this.isLogin()) {
        await this.authService.login(this.email, this.password);
      } else {
        await this.authService.register(this.email, this.password);
      }
    } catch (err: unknown) {
      console.error(err);
      const error = err as { code?: string, message?: string };
      if (error.code === 'auth/operation-not-allowed') {
        this.error.set('Autenticação por E-mail/Senha não está habilitada. Por favor, habilite-a no Console do Firebase (Authentication > Sign-in method).');
      } else if (error.code === 'auth/weak-password') {
        this.error.set('A senha deve ter pelo menos 6 caracteres.');
      } else if (error.code === 'auth/email-already-in-use') {
        this.error.set('Este e-mail já está em uso.');
      } else if (error.code === 'auth/invalid-email') {
        this.error.set('O endereço de e-mail é inválido.');
      } else if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
        this.error.set('E-mail ou senha inválidos.');
      } else {
        this.error.set(error.message || 'Ocorreu um erro. Verifique suas credenciais.');
      }
    } finally {
      this.loading.set(false);
    }
  }
}
