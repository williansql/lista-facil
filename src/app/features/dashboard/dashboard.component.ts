import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ShoppingService } from '../../services/shopping.service';
import { AuthService } from '../../services/auth.service';
import { Establishment } from '../../models/shopping.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, MatIconModule],
  template: `
    <div class="max-w-4xl mx-auto p-4">
      <header class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 class="text-3xl font-bold text-gray-900 font-display">Meus Planos</h1>
          <p class="text-gray-500 mt-1">Organize por projetos, eventos ou sonhos</p>
        </div>
        <button (click)="openNewEstForm()" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 transition-colors shadow-sm cursor-pointer">
          <mat-icon>add</mat-icon> Novo Plano
        </button>
      </header>

      <!-- Totals -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div class="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
            <mat-icon>account_balance_wallet</mat-icon>
          </div>
          <div>
            <p class="text-sm text-gray-500 font-medium">Total Geral (Previsto)</p>
            <p class="text-2xl font-bold text-gray-900">{{ totalExpected() | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</p>
          </div>
        </div>
        <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div class="w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
            <mat-icon>check_circle</mat-icon>
          </div>
          <div>
            <p class="text-sm text-gray-500 font-medium">Total Comprado</p>
            <p class="text-2xl font-bold text-gray-900">{{ totalPurchased() | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</p>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 flex flex-col sm:flex-row gap-4">
        <div class="flex-1 relative">
          <mat-icon class="absolute left-3 top-2.5 text-gray-400">search</mat-icon>
          <input type="text" [(ngModel)]="searchQuery" placeholder="Buscar plano..." class="w-full border border-gray-300 rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
        </div>
      </div>

      <!-- Delete Modal -->
      @if (estToDelete()) {
        <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div class="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <div class="flex items-center gap-4 mb-4 text-red-600">
              <mat-icon class="text-3xl">warning</mat-icon>
              <h2 class="text-xl font-semibold text-gray-900">Excluir Plano</h2>
            </div>
            <p class="text-gray-600 mb-6">
              Deseja realmente excluir o plano <strong>"{{ estToDelete()?.name }}"</strong> e todas as suas listas?
            </p>
            <div class="flex justify-end gap-3">
              <button (click)="cancelDeleteEst()" class="px-4 py-2 rounded-xl font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer">
                Cancelar
              </button>
              <button (click)="confirmDeleteEst()" class="px-4 py-2 rounded-xl font-medium text-white bg-red-600 hover:bg-red-700 transition-colors cursor-pointer">
                Sim, excluir
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Form -->
      @if (showForm()) {
        <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8 animate-fade-in">
          <h2 class="text-xl font-semibold mb-4">{{ editingEstId() ? 'Editar Plano' : 'Novo Plano' }}</h2>
          <div class="flex flex-col sm:flex-row gap-4">
            <input type="text" [(ngModel)]="estName" placeholder="Nome do plano (ex: Compras de Natal, Reforma)" class="flex-1 border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <div class="flex gap-2">
              <button (click)="saveEst()" class="bg-blue-600 text-white px-6 py-2 rounded-xl font-medium hover:bg-blue-700 transition-colors cursor-pointer">Salvar</button>
              <button (click)="closeForm()" class="bg-gray-100 text-gray-700 px-4 py-2 rounded-xl font-medium hover:bg-gray-200 transition-colors cursor-pointer">Cancelar</button>
            </div>
          </div>
        </div>
      }

      <!-- Establishments Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        @for (est of filteredEstablishments(); track est.id) {
          <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md hover:border-blue-200 transition-all group relative">
            <a [routerLink]="['/establishment', est.id]" class="block cursor-pointer">
              <div class="flex items-start justify-between mb-4">
                <div class="w-12 h-12 rounded-full flex items-center justify-center text-white bg-blue-500">
                  <mat-icon>folder_special</mat-icon>
                </div>
              </div>
              <h3 class="text-xl font-semibold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors font-display">{{ est.name }}</h3>
              <p class="text-gray-500 text-sm mb-4">{{ est.lists.length }} listas</p>
              
              <div class="flex justify-between items-center pt-4 border-t border-gray-50">
                <div class="flex flex-col">
                  <span class="text-gray-500 text-sm">Total Comprado</span>
                  <span class="text-lg font-bold text-gray-900">{{ getEstTotalPurchased(est) | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</span>
                </div>
                <div class="flex gap-1 opacity-100 transition-opacity z-10">
                  <button (click)="editEst(est); $event.preventDefault(); $event.stopPropagation()" class="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600 transition-colors cursor-pointer">
                    <mat-icon class="text-sm">edit</mat-icon>
                  </button>
                  <button (click)="deleteEst(est); $event.preventDefault(); $event.stopPropagation()" class="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-red-100 hover:text-red-600 transition-colors cursor-pointer">
                    <mat-icon class="text-sm">delete</mat-icon>
                  </button>
                </div>
              </div>
            </a>
          </div>
        } @empty {
          <div class="col-span-full text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-300">
            <mat-icon class="text-gray-400 text-5xl mb-2 h-12 w-12">folder_open</mat-icon>
            <h3 class="text-lg font-medium text-gray-900">Nenhum plano</h3>
            <p class="text-gray-500 mt-1">Crie seu primeiro plano para começar.</p>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .animate-fade-in { animation: fadeIn 0.3s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class DashboardComponent {
  shoppingService = inject(ShoppingService);
  authService = inject(AuthService);
  
  showForm = signal(false);
  editingEstId = signal<string | null>(null);
  estToDelete = signal<Establishment | null>(null);
  estName = '';

  searchQuery = signal('');

  totalExpected = computed(() => {
    return this.shoppingService.establishments()
      .reduce((sum, e) => sum + e.lists.reduce((lSum, l) => lSum + (l.totalExpectedValue || 0), 0), 0);
  });

  totalPurchased = computed(() => {
    return this.shoppingService.establishments()
      .reduce((sum, e) => sum + e.lists.reduce((lSum, l) => lSum + l.totalValue, 0), 0);
  });

  filteredEstablishments = computed(() => {
    let ests = this.shoppingService.establishments();
    const query = this.searchQuery().toLowerCase().trim();

    if (query) {
      ests = ests.filter(e => e.name.toLowerCase().includes(query));
    }
    return ests;
  });

  getEstTotalPurchased(est: Establishment) {
    return est.lists.reduce((sum, l) => sum + l.totalValue, 0);
  }

  openNewEstForm() {
    this.editingEstId.set(null);
    this.estName = '';
    this.showForm.set(true);
  }

  editEst(est: Establishment) {
    this.editingEstId.set(est.id);
    this.estName = est.name;
    this.showForm.set(true);
  }

  closeForm() {
    this.showForm.set(false);
    this.editingEstId.set(null);
  }

  saveEst() {
    if (this.estName.trim()) {
      const id = this.editingEstId();
      if (id) {
        this.shoppingService.updateEstablishment(id, this.estName);
      } else {
        this.shoppingService.addEstablishment(this.estName);
      }
      this.closeForm();
    }
  }

  deleteEst(est: Establishment) {
    this.estToDelete.set(est);
  }

  confirmDeleteEst() {
    const est = this.estToDelete();
    if (est) {
      this.shoppingService.deleteEstablishment(est.id);
      this.estToDelete.set(null);
    }
  }

  cancelDeleteEst() {
    this.estToDelete.set(null);
  }
}
