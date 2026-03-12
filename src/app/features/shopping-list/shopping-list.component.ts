import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ShoppingService } from '../../services/shopping.service';

@Component({
  selector: 'app-shopping-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, MatIconModule],
  template: `
    @if (list()) {
      <div class="max-w-3xl mx-auto p-4">
        <nav class="mb-6">
          <a routerLink="/" class="text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium w-fit cursor-pointer">
            <mat-icon>arrow_back</mat-icon> Voltar para o Dashboard
          </a>
        </nav>

        <header class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div class="flex items-center gap-3 mb-1">
              <h1 class="text-3xl font-bold text-gray-900 font-display" [class.line-through]="list()?.status === 'FINISHED'">{{ list()?.name }}</h1>
              <span class="text-xs font-medium px-2.5 py-1 rounded-full" [ngClass]="list()?.status === 'FINISHED' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'">
                {{ list()?.status === 'FINISHED' ? 'Finalizada' : 'Aberta' }}
              </span>
            </div>
            <p class="text-gray-500 flex items-center gap-2">
              <mat-icon class="text-sm h-4 w-4">{{ getCategoryIcon(list()?.categoryId!) }}</mat-icon>
              {{ getCategoryName(list()?.categoryId!) }}
            </p>
          </div>
          <div class="flex flex-col items-end gap-3">
            <div class="bg-blue-50 px-6 py-3 rounded-xl border border-blue-100 text-right w-full sm:w-auto">
              <p class="text-blue-600 text-sm font-medium uppercase tracking-wider">Total Comprado</p>
              <p class="text-2xl font-bold text-blue-900">{{ list()?.totalValue | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</p>
            </div>
            <button (click)="toggleListStatus()" class="text-sm font-medium px-4 py-2 rounded-lg border transition-colors cursor-pointer w-full sm:w-auto"
                    [ngClass]="list()?.status === 'OPEN' ? 'border-green-500 text-green-600 hover:bg-green-50' : 'border-orange-500 text-orange-600 hover:bg-orange-50'">
              <mat-icon class="align-middle text-sm mr-1">{{ list()?.status === 'OPEN' ? 'check_circle' : 'replay' }}</mat-icon>
              {{ list()?.status === 'OPEN' ? 'Finalizar Compra' : 'Reabrir Lista' }}
            </button>
          </div>
        </header>

        <!-- Add Item Form -->
        @if (list()?.status === 'OPEN') {
          <div class="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-100 mb-8">
            <h2 class="text-lg font-semibold mb-4 text-gray-800">Adicionar Item</h2>
            <div class="flex flex-col sm:flex-row gap-3">
              <input type="text" [(ngModel)]="newItemName" placeholder="Nome do produto" class="flex-[2] border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <input type="number" [(ngModel)]="newItemQuantity" placeholder="Qtd" min="1" class="flex-1 border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <div class="flex-1 relative">
                <span class="absolute left-3 top-2.5 text-gray-500">R$</span>
                <input type="number" [(ngModel)]="newItemPrice" placeholder="0.00" min="0" step="0.01" class="w-full border border-gray-300 rounded-xl pl-9 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
              </div>
              <button (click)="addItem()" class="bg-blue-600 text-white px-6 py-2 rounded-xl font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 cursor-pointer">
                <mat-icon>add</mat-icon> <span class="sm:hidden">Adicionar</span>
              </button>
            </div>
          </div>
        }

        <!-- Items List -->
        <div class="space-y-3">
          <div class="flex justify-between items-center mb-4 px-2">
            <h2 class="text-lg font-semibold text-gray-800">Itens ({{ list()?.items?.length }})</h2>
            <span class="text-sm text-gray-500">{{ purchasedCount() }} comprados</span>
          </div>

          @for (item of list()?.items; track item.id) {
            <div class="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm border border-gray-100 transition-all duration-300 group"
                 [class.opacity-60]="item.purchased" [class.bg-gray-50]="item.purchased">
              
              <div class="flex items-center gap-4 flex-1">
                <button (click)="toggleItem(item)" class="flex-shrink-0 w-6 h-6 rounded-md border-2 flex items-center justify-center transition-colors cursor-pointer"
                        [class.border-green-500]="item.purchased" [class.bg-green-500]="item.purchased"
                        [class.border-gray-300]="!item.purchased" [class.hover:border-blue-500]="!item.purchased"
                        [disabled]="list()?.status === 'FINISHED'">
                  @if (item.purchased) {
                    <mat-icon class="text-white text-sm w-4 h-4 flex items-center justify-center">check</mat-icon>
                  }
                </button>
                
                <div class="flex-1 cursor-pointer" tabindex="0" (keydown.enter)="list()?.status === 'OPEN' ? toggleItem(item) : null" (click)="list()?.status === 'OPEN' ? toggleItem(item) : null">
                  <p class="font-medium text-gray-900 transition-all" [class.line-through]="item.purchased" [class.text-gray-500]="item.purchased">
                    {{ item.name }}
                  </p>
                  <p class="text-sm text-gray-500">{{ item.quantity }}x {{ item.unitPrice | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</p>
                </div>
              </div>

              <div class="flex items-center gap-4">
                <div class="font-semibold text-gray-700 text-right min-w-[80px]">
                  {{ item.totalPrice | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
                </div>
                @if (list()?.status === 'OPEN') {
                  <button (click)="deleteItem(item.id)" class="text-gray-400 hover:text-red-500 transition-colors p-1 opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer">
                    <mat-icon>delete</mat-icon>
                  </button>
                }
              </div>
            </div>
          } @empty {
            <div class="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-300">
              <mat-icon class="text-gray-300 text-5xl mb-2 h-12 w-12">receipt_long</mat-icon>
              <p class="text-gray-500">Sua lista está vazia. Adicione itens acima!</p>
            </div>
          }
        </div>
      </div>
    } @else {
      <div class="flex flex-col items-center justify-center h-64">
        <mat-icon class="text-gray-400 text-5xl mb-4 h-12 w-12">error_outline</mat-icon>
        <h2 class="text-xl font-semibold text-gray-700">Lista não encontrada</h2>
        <a routerLink="/" class="mt-4 text-blue-600 hover:underline cursor-pointer">Voltar para o início</a>
      </div>
    }
  `
})
export class ShoppingListComponent {
  route = inject(ActivatedRoute);
  shoppingService = inject(ShoppingService);
  
  listId = this.route.snapshot.paramMap.get('id') || '';
  list = this.shoppingService.getList(this.listId);

  newItemName = '';
  newItemQuantity = 1;
  newItemPrice: number | null = null;

  purchasedCount = computed(() => this.list()?.items?.filter(i => i.purchased).length || 0);

  getCategoryIcon(id: string) { return this.shoppingService.getCategory(id)?.icon || 'list'; }
  getCategoryName(id: string) { return this.shoppingService.getCategory(id)?.name || 'Outros'; }

  addItem() {
    if (this.newItemName.trim() && this.newItemQuantity > 0 && this.newItemPrice !== null && this.newItemPrice >= 0) {
      this.shoppingService.addItem(this.listId, this.newItemName, this.newItemQuantity, this.newItemPrice);
      this.newItemName = '';
      this.newItemQuantity = 1;
      this.newItemPrice = null;
    }
  }

  toggleItem(item: import('../../models/shopping.model').ShoppingItem) {
    if (this.list()?.status === 'OPEN') {
      this.shoppingService.toggleItem(this.listId, item);
    }
  }

  deleteItem(itemId: string) {
    this.shoppingService.deleteItem(this.listId, itemId);
  }

  toggleListStatus() {
    const currentStatus = this.list()?.status;
    if (currentStatus) {
      this.shoppingService.toggleListStatus(this.listId, currentStatus);
    }
  }
}
