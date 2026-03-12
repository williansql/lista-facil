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
          <p class="text-gray-500 mt-2">Faça login para gerenciar suas listas</p>
        </div>

        @if (error()) {
          <div class="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm">
            {{ error() }}
          </div>
        }

        <form (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label for="email" class="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
            <input type="email" id="email" [(ngModel)]="email" name="email" required class="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500">
          </div>
          <div>
            <label for="password" class="block text-sm font-medium text-gray-700 mb-1">Senha</label>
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
      </div>
    </div>
  `
})
export class AuthComponent {
  authService = inject(AuthService);
  
  isLogin = signal(true);
  loading = signal(false);
  error = signal('');
  
  email = '';
  password = '';

  toggleMode() {
    this.isLogin.set(!this.isLogin());
    this.error.set('');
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
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/operation-not-allowed') {
        this.error.set('Autenticação por E-mail/Senha não está habilitada. Por favor, habilite-a no Console do Firebase (Authentication > Sign-in method).');
      } else if (err.code === 'auth/weak-password') {
        this.error.set('A senha deve ter pelo menos 6 caracteres.');
      } else if (err.code === 'auth/email-already-in-use') {
        this.error.set('Este e-mail já está em uso.');
      } else if (err.code === 'auth/invalid-email') {
        this.error.set('O endereço de e-mail é inválido.');
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        this.error.set('E-mail ou senha inválidos.');
      } else {
        this.error.set(err.message || 'Ocorreu um erro. Verifique suas credenciais.');
      }
    } finally {
      this.loading.set(false);
    }
  }
}
