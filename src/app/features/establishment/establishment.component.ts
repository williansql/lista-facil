import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ShoppingService } from '../../services/shopping.service';
import { ShoppingList } from '../../models/shopping.model';

@Component({
  selector: 'app-establishment',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, MatIconModule],
  template: `
    @if (establishment()) {
      <div class="max-w-4xl mx-auto p-4">
        <nav class="mb-6">
          <a routerLink="/" class="text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium w-fit cursor-pointer">
            <mat-icon>arrow_back</mat-icon> Voltar para Meus Planos
          </a>
        </nav>

        <header class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 class="text-3xl font-bold text-gray-900 font-display">{{ establishment()?.name }}</h1>
            <p class="text-gray-500 mt-1">Gerencie as listas deste plano</p>
          </div>
          <button (click)="openNewListForm()" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 transition-colors shadow-sm cursor-pointer">
            <mat-icon>add</mat-icon> Nova Lista
          </button>
        </header>

        <!-- Totals -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div class="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
              <mat-icon>account_balance_wallet</mat-icon>
            </div>
            <div>
              <p class="text-sm text-gray-500 font-medium">Total Previsto</p>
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
            <input type="text" [(ngModel)]="searchQuery" placeholder="Buscar lista..." class="w-full border border-gray-300 rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
          </div>
          <select [(ngModel)]="filterCategoryId" class="border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
            <option value="">Todas as Categorias</option>
            @for (cat of shoppingService.categories(); track cat.id) {
              <option [value]="cat.id">{{ cat.name }}</option>
            }
          </select>
        </div>

        <!-- Delete List Modal -->
        @if (listToDelete()) {
          <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
            <div class="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
              <div class="flex items-center gap-4 mb-4 text-red-600">
                <mat-icon class="text-3xl">warning</mat-icon>
                <h2 class="text-xl font-semibold text-gray-900">Excluir Lista</h2>
              </div>
              <p class="text-gray-600 mb-6">
                Deseja realmente excluir a lista <strong>"{{ listToDelete()?.name }}"</strong>? Esta ação não pode ser desfeita.
              </p>
              <div class="flex justify-end gap-3">
                <button (click)="cancelDeleteList()" class="px-4 py-2 rounded-xl font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer">
                  Cancelar
                </button>
                <button (click)="confirmDeleteList()" class="px-4 py-2 rounded-xl font-medium text-white bg-red-600 hover:bg-red-700 transition-colors cursor-pointer">
                  Sim, excluir
                </button>
              </div>
            </div>
          </div>
        }

        <!-- Form -->
        @if (showForm()) {
          <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8 animate-fade-in">
            <h2 class="text-xl font-semibold mb-4">{{ editingListId() ? 'Editar Lista' : 'Criar Nova Lista' }}</h2>
            <div class="flex flex-col sm:flex-row gap-4">
              <input type="text" [ngModel]="listName()" (ngModelChange)="listName.set($event)" placeholder="Nome da lista (ex: Churrasco)" class="flex-1 border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <select [ngModel]="listCategoryId()" (ngModelChange)="listCategoryId.set($event)" class="border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                @for (cat of shoppingService.categories(); track cat.id) {
                  <option [value]="cat.id">{{ cat.name }}</option>
                }
              </select>
              <div class="flex gap-2">
                <button (click)="saveList()" class="bg-blue-600 text-white px-6 py-2 rounded-xl font-medium hover:bg-blue-700 transition-colors cursor-pointer">Salvar</button>
                <button (click)="closeForm()" class="bg-gray-100 text-gray-700 px-4 py-2 rounded-xl font-medium hover:bg-gray-200 transition-colors cursor-pointer">Cancelar</button>
              </div>
            </div>
          </div>
        }

        <!-- Lists Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          @for (list of filteredLists(); track list.id) {
            <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md hover:border-blue-200 transition-all group relative">
              <a [routerLink]="['/establishment', estId, 'list', list.id]" class="block cursor-pointer">
                <div class="flex items-start justify-between mb-4">
                  <div class="w-12 h-12 rounded-full flex items-center justify-center text-white {{ getCategoryColor(list.categoryId) }}">
                    <mat-icon>{{ getCategoryIcon(list.categoryId) }}</mat-icon>
                  </div>
                  <div class="flex flex-col items-end gap-2">
                    <span class="text-xs font-medium px-2.5 py-1 rounded-full" [ngClass]="list.status === 'FINISHED' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'">
                      {{ list.status === 'FINISHED' ? 'Finalizada' : 'Aberta' }}
                    </span>
                  </div>
                </div>
                <h3 class="text-xl font-semibold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors font-display" [class.line-through]="list.status === 'FINISHED'">{{ list.name }}</h3>
                <p class="text-gray-500 text-sm mb-4">{{ getCategoryName(list.categoryId) }} • {{ list.items.length }} itens</p>
                
                <div class="flex justify-between items-center pt-4 border-t border-gray-50">
                  <div class="flex flex-col">
                    <span class="text-gray-500 text-sm">Total comprado</span>
                    <span class="text-lg font-bold text-gray-900">{{ list.totalValue | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</span>
                  </div>
                  <div class="flex gap-1 opacity-100 transition-opacity z-10">
                    <button (click)="editList(list); $event.preventDefault(); $event.stopPropagation()" class="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600 transition-colors cursor-pointer">
                      <mat-icon class="text-sm">edit</mat-icon>
                    </button>
                    <button (click)="deleteList(list); $event.preventDefault(); $event.stopPropagation()" class="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-red-100 hover:text-red-600 transition-colors cursor-pointer">
                      <mat-icon class="text-sm">delete</mat-icon>
                    </button>
                  </div>
                </div>
              </a>
            </div>
          } @empty {
            <div class="col-span-full text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-300">
              <mat-icon class="text-gray-400 text-5xl mb-2 h-12 w-12">shopping_basket</mat-icon>
              <h3 class="text-lg font-medium text-gray-900">Nenhuma lista encontrada</h3>
              <p class="text-gray-500 mt-1">Crie sua primeira lista ou ajuste os filtros.</p>
            </div>
          }
        </div>
      </div>
    } @else {
      <div class="flex flex-col items-center justify-center h-64">
        <mat-icon class="text-gray-400 text-5xl mb-4 h-12 w-12">error_outline</mat-icon>
        <h2 class="text-xl font-semibold text-gray-700">Plano não encontrado</h2>
        <a routerLink="/" class="mt-4 text-blue-600 hover:underline cursor-pointer">Voltar para o início</a>
      </div>
    }
  `,
  styles: [`
    .animate-fade-in { animation: fadeIn 0.3s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class EstablishmentComponent {
  route = inject(ActivatedRoute);
  shoppingService = inject(ShoppingService);
  
  estId = this.route.snapshot.paramMap.get('id') || '';
  establishment = this.shoppingService.getEstablishment(this.estId);

  showForm = signal(false);
  editingListId = signal<string | null>(null);
  listToDelete = signal<ShoppingList | null>(null);
  listName = signal('');
  listCategoryId = signal('1');

  searchQuery = signal('');
  filterCategoryId = signal('');

  totalExpected = computed(() => {
    return this.establishment()?.lists.reduce((sum, l) => sum + (l.totalExpectedValue || 0), 0) || 0;
  });

  totalPurchased = computed(() => {
    return this.establishment()?.lists.reduce((sum, l) => sum + l.totalValue, 0) || 0;
  });

  filteredLists = computed(() => {
    let lists = this.establishment()?.lists || [];
    const query = this.searchQuery().toLowerCase().trim();
    const catId = this.filterCategoryId();

    if (query) {
      lists = lists.filter(l => l.name.toLowerCase().includes(query));
    }
    if (catId) {
      lists = lists.filter(l => l.categoryId === catId);
    }
    return lists;
  });

  getCategoryIcon(id: string) { return this.shoppingService.getCategory(id)?.icon || 'list'; }
  getCategoryColor(id: string) { return this.shoppingService.getCategory(id)?.color || 'bg-gray-500'; }
  getCategoryName(id: string) { return this.shoppingService.getCategory(id)?.name || 'Outros'; }

  openNewListForm() {
    this.editingListId.set(null);
    this.listName.set('');
    this.listCategoryId.set('1');
    this.showForm.set(true);
  }

  editList(list: ShoppingList) {
    this.editingListId.set(list.id);
    this.listName.set(list.name);
    this.listCategoryId.set(list.categoryId);
    this.showForm.set(true);
  }

  closeForm() {
    this.showForm.set(false);
    this.editingListId.set(null);
  }

  saveList() {
    if (this.listName().trim()) {
      const id = this.editingListId();
      if (id) {
        this.shoppingService.updateList(this.estId, id, this.listName(), this.listCategoryId());
      } else {
        this.shoppingService.addList(this.estId, this.listName(), this.listCategoryId());
      }
      this.closeForm();
    }
  }

  deleteList(list: ShoppingList) {
    this.listToDelete.set(list);
  }

  confirmDeleteList() {
    const list = this.listToDelete();
    if (list) {
      this.shoppingService.deleteList(this.estId, list.id);
      this.listToDelete.set(null);
    }
  }

  cancelDeleteList() {
    this.listToDelete.set(null);
  }
}
