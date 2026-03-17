import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ShoppingService } from '../../services/shopping.service';
import { ShoppingItem } from '../../models/shopping.model';

@Component({
  selector: 'app-shopping-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, MatIconModule],
  template: `
    @if (list()) {
      <div class="max-w-3xl mx-auto p-4">
        <nav class="mb-6">
          <a [routerLink]="['/establishment', estId]" class="text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium w-fit cursor-pointer">
            <mat-icon>arrow_back</mat-icon> Voltar para o Plano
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

        <!-- Modals -->
        @if (editingItemId()) {
          <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
            <div class="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl">
              <div class="flex items-center justify-between mb-6">
                <h2 class="text-xl font-semibold text-gray-900">Editar Item</h2>
                <button (click)="cancelEdit()" class="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                  <mat-icon>close</mat-icon>
                </button>
              </div>
              
              <div class="space-y-4">
                <div>
                  <label for="edit-item-name" class="block text-sm font-medium text-gray-700 mb-1">Nome do produto</label>
                  <input id="edit-item-name" type="text" [(ngModel)]="newItemName" placeholder="Ex: Arroz 5kg" class="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                </div>
                
                <div class="flex gap-4">
                  <div class="flex-1">
                    <label for="edit-item-quantity" class="block text-sm font-medium text-gray-700 mb-1">Quantidade</label>
                    <input id="edit-item-quantity" type="number" [(ngModel)]="newItemQuantity" placeholder="Qtd" min="1" class="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  </div>
                  <div class="flex-1">
                    <label for="edit-item-price" class="block text-sm font-medium text-gray-700 mb-1">Preço Unitário</label>
                    <div class="relative">
                      <span class="absolute left-3 top-2.5 text-gray-500">R$</span>
                      <input id="edit-item-price" type="number" [(ngModel)]="newItemPrice" placeholder="0.00" min="0" step="0.01" class="w-full border border-gray-300 rounded-xl pl-9 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    </div>
                  </div>
                </div>

                @if (editingItemPreviousPrice() !== null) {
                  <div class="mt-4 p-4 rounded-xl border" [ngClass]="getSavingsClass()">
                    <div class="flex justify-between items-center mb-1">
                      <span class="text-sm font-medium">Preço Anterior:</span>
                      <span class="text-sm">{{ editingItemPreviousPrice() | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</span>
                    </div>
                    <div class="flex justify-between items-center">
                      <span class="text-sm font-medium">Diferença:</span>
                      <span class="text-sm font-bold flex items-center gap-1">
                        @if (getSavingsAmount() > 0) {
                          <mat-icon class="text-sm">arrow_downward</mat-icon>
                          Economia de {{ getSavingsAmount() | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
                        } @else if (getSavingsAmount() < 0) {
                          <mat-icon class="text-sm">arrow_upward</mat-icon>
                          Aumento de {{ (getSavingsAmount() * -1) | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
                        } @else {
                          <mat-icon class="text-sm">drag_handle</mat-icon>
                          Mesmo preço
                        }
                      </span>
                    </div>
                  </div>
                }
              </div>

              <div class="flex justify-end gap-3 mt-8">
                <button (click)="cancelEdit()" class="px-4 py-2 rounded-xl font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer">
                  Cancelar
                </button>
                <button (click)="saveEditItem()" class="px-4 py-2 rounded-xl font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer flex items-center gap-2">
                  <mat-icon class="text-sm">save</mat-icon> Salvar
                </button>
              </div>
            </div>
          </div>
        }

        @if (itemToDelete()) {
          <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
            <div class="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
              <div class="flex items-center gap-4 mb-4 text-red-600">
                <mat-icon class="text-3xl">warning</mat-icon>
                <h2 class="text-xl font-semibold text-gray-900">Excluir Item</h2>
              </div>
              <p class="text-gray-600 mb-6">
                Deseja realmente excluir o item <strong>"{{ itemToDelete()?.name }}"</strong>?
              </p>
              <div class="flex justify-end gap-3">
                <button (click)="cancelDeleteItem()" class="px-4 py-2 rounded-xl font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer">
                  Cancelar
                </button>
                <button (click)="confirmDeleteItem()" class="px-4 py-2 rounded-xl font-medium text-white bg-red-600 hover:bg-red-700 transition-colors cursor-pointer">
                  Sim, excluir
                </button>
              </div>
            </div>
          </div>
        }

        @if (confirmFinishList()) {
          <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
            <div class="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
              <div class="flex items-center gap-4 mb-4 text-green-600">
                <mat-icon class="text-3xl">check_circle</mat-icon>
                <h2 class="text-xl font-semibold text-gray-900">Finalizar Lista</h2>
              </div>
              <p class="text-gray-600 mb-6">
                Deseja realmente finalizar a lista <strong>"{{ list()?.name }}"</strong>?
              </p>
              <div class="flex justify-end gap-3">
                <button (click)="cancelFinishList()" class="px-4 py-2 rounded-xl font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer">
                  Cancelar
                </button>
                <button (click)="confirmFinishListAction()" class="px-4 py-2 rounded-xl font-medium text-white bg-green-600 hover:bg-green-700 transition-colors cursor-pointer">
                  Sim, finalizar
                </button>
              </div>
            </div>
          </div>
        }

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
              <div class="flex gap-2">
                <button (click)="addItem()" class="bg-blue-600 text-white px-6 py-2 rounded-xl font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto">
                  <mat-icon>add</mat-icon> <span class="sm:hidden">Adicionar</span>
                </button>
              </div>
            </div>
          </div>
        }

        <!-- Filter -->
        <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 flex items-center gap-3">
          <mat-icon class="text-gray-400">search</mat-icon>
          <input type="text" [(ngModel)]="searchItemQuery" placeholder="Buscar item na lista..." class="w-full border-none focus:outline-none focus:ring-0 bg-transparent">
        </div>

        <!-- Items List -->
        <div class="space-y-3">
          <div class="flex justify-between items-center mb-4 px-2">
            <h2 class="text-lg font-semibold text-gray-800">Itens ({{ filteredItems().length }})</h2>
            <span class="text-sm text-gray-500">{{ purchasedCount() }} comprados</span>
          </div>

          @for (item of filteredItems(); track item.id) {
            <div class="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white rounded-xl shadow-sm border border-gray-100 transition-all duration-300 group gap-4 sm:gap-0"
                 [class.opacity-60]="item.purchased" [class.bg-gray-50]="item.purchased">
              
              <div class="flex items-start sm:items-center gap-4 flex-1">
                <button (click)="toggleItem(item)" class="flex-shrink-0 w-6 h-6 mt-1 sm:mt-0 rounded-md border-2 flex items-center justify-center transition-colors cursor-pointer"
                        [class.border-green-500]="item.purchased" [class.bg-green-500]="item.purchased"
                        [class.border-gray-300]="!item.purchased" [class.hover:border-blue-500]="!item.purchased"
                        [disabled]="list()?.status === 'FINISHED'">
                  @if (item.purchased) {
                    <mat-icon class="text-white text-sm w-4 h-4 flex items-center justify-center">check</mat-icon>
                  }
                </button>
                
                <div class="flex-1 cursor-pointer" tabindex="0" (keydown.enter)="list()?.status === 'OPEN' ? toggleItem(item) : null" (click)="list()?.status === 'OPEN' ? toggleItem(item) : null">
                  <p class="font-medium text-gray-900 transition-all text-base sm:text-lg" [class.line-through]="item.purchased" [class.text-gray-500]="item.purchased">
                    {{ item.name }}
                  </p>
                  <div class="flex flex-wrap items-center gap-2 mt-1">
                    <span class="text-sm text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">{{ item.quantity }}x</span>
                    <span class="text-sm text-gray-500">{{ item.unitPrice | currency:'BRL':'symbol':'1.2-2':'pt-BR' }} un.</span>
                    @if (item.previousPrice !== undefined && item.previousPrice !== null && item.previousPrice !== item.unitPrice) {
                      <span class="text-xs px-2 py-0.5 rounded-md" [ngClass]="item.previousPrice > item.unitPrice ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                        <mat-icon class="text-[10px] w-3 h-3 align-middle">{{ item.previousPrice > item.unitPrice ? 'arrow_downward' : 'arrow_upward' }}</mat-icon>
                        {{ math.abs(item.previousPrice - item.unitPrice) | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
                      </span>
                    }
                  </div>
                </div>
              </div>

              <div class="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto border-t sm:border-t-0 border-gray-100 pt-3 sm:pt-0 mt-1 sm:mt-0">
                <div class="flex flex-col sm:items-end">
                  <span class="text-xs text-gray-400 sm:hidden uppercase tracking-wider font-medium">Total</span>
                  <div class="font-bold text-gray-800 text-lg sm:text-base sm:font-semibold sm:text-gray-700 text-left sm:text-right min-w-[80px]">
                    {{ item.totalPrice | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
                  </div>
                </div>
                @if (list()?.status === 'OPEN') {
                  <div class="flex gap-2 opacity-100 transition-opacity">
                    <button (click)="editItem(item)" class="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600 transition-colors cursor-pointer">
                      <mat-icon class="text-sm sm:text-base">edit</mat-icon>
                    </button>
                    <button (click)="deleteItem(item)" class="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-red-100 hover:text-red-600 transition-colors cursor-pointer">
                      <mat-icon class="text-sm sm:text-base">delete</mat-icon>
                    </button>
                  </div>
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
  
  estId = this.route.snapshot.paramMap.get('estId') || '';
  listId = this.route.snapshot.paramMap.get('listId') || '';
  list = this.shoppingService.getList(this.estId, this.listId);

  searchItemQuery = signal('');
  editingItemId = signal<string | null>(null);
  editingItemPreviousPrice = signal<number | null>(null);
  itemToDelete = signal<ShoppingItem | null>(null);
  confirmFinishList = signal<boolean>(false);

  newItemName = '';
  newItemQuantity = 1;
  newItemPrice: number | null = null;
  
  math = Math;

  filteredItems = computed(() => {
    const items = this.list()?.items || [];
    const query = this.searchItemQuery().toLowerCase().trim();
    if (!query) return items;
    return items.filter(i => i.name.toLowerCase().includes(query));
  });

  purchasedCount = computed(() => this.list()?.items?.filter(i => i.purchased).length || 0);

  getCategoryIcon(id: string) { return this.shoppingService.getCategory(id)?.icon || 'list'; }
  getCategoryName(id: string) { return this.shoppingService.getCategory(id)?.name || 'Outros'; }

  editItem(item: ShoppingItem) {
    this.editingItemId.set(item.id);
    this.editingItemPreviousPrice.set(item.previousPrice ?? null);
    this.newItemName = item.name;
    this.newItemQuantity = item.quantity;
    this.newItemPrice = item.unitPrice;
  }

  cancelEdit() {
    this.editingItemId.set(null);
    this.editingItemPreviousPrice.set(null);
    this.newItemName = '';
    this.newItemQuantity = 1;
    this.newItemPrice = null;
  }

  getSavingsAmount(): number {
    const prev = this.editingItemPreviousPrice();
    const curr = this.newItemPrice;
    if (prev === null || curr === null) return 0;
    return prev - curr;
  }

  getSavingsClass(): string {
    const savings = this.getSavingsAmount();
    if (savings > 0) return 'bg-green-50 border-green-200 text-green-800';
    if (savings < 0) return 'bg-red-50 border-red-200 text-red-800';
    return 'bg-gray-50 border-gray-200 text-gray-800';
  }

  addItem() {
    if (this.newItemName.trim() && this.newItemQuantity > 0 && this.newItemPrice !== null && this.newItemPrice >= 0) {
      this.shoppingService.addItem(this.estId, this.listId, this.newItemName, this.newItemQuantity, this.newItemPrice);
      this.newItemName = '';
      this.newItemQuantity = 1;
      this.newItemPrice = null;
    }
  }

  saveEditItem() {
    if (this.editingItemId() && this.newItemName.trim() && this.newItemQuantity > 0 && this.newItemPrice !== null && this.newItemPrice >= 0) {
      this.shoppingService.updateItem(this.estId, this.listId, this.editingItemId()!, this.newItemName, this.newItemQuantity, this.newItemPrice);
      this.cancelEdit();
    }
  }

  toggleItem(item: ShoppingItem) {
    if (this.list()?.status === 'OPEN') {
      this.shoppingService.toggleItem(this.estId, this.listId, item);
    }
  }

  deleteItem(item: ShoppingItem) {
    this.itemToDelete.set(item);
  }

  confirmDeleteItem() {
    const item = this.itemToDelete();
    if (item) {
      this.shoppingService.deleteItem(this.estId, this.listId, item.id);
      this.itemToDelete.set(null);
    }
  }

  cancelDeleteItem() {
    this.itemToDelete.set(null);
  }

  toggleListStatus() {
    const currentStatus = this.list()?.status;
    if (currentStatus === 'OPEN') {
      this.confirmFinishList.set(true);
    } else if (currentStatus === 'FINISHED') {
      // Reopen directly without confirmation
      this.shoppingService.toggleListStatus(this.estId, this.listId, currentStatus);
    }
  }

  confirmFinishListAction() {
    const currentStatus = this.list()?.status;
    if (currentStatus) {
      this.shoppingService.toggleListStatus(this.estId, this.listId, currentStatus);
      this.confirmFinishList.set(false);
    }
  }

  cancelFinishList() {
    this.confirmFinishList.set(false);
  }
}
