import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ShoppingService } from '../../services/shopping.service';
import { AuthService } from '../../services/auth.service';
import { ShoppingList } from '../../models/shopping.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, MatIconModule],
  template: `
    <div class="max-w-4xl mx-auto p-4">
      <header class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 class="text-3xl font-bold text-gray-900 font-display">Minhas Listas</h1>
          <p class="text-gray-500 mt-1">Gerencie suas compras domésticas</p>
        </div>
        <button (click)="openNewListForm()" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 transition-colors shadow-sm cursor-pointer">
          <mat-icon>add</mat-icon> Nova Lista
        </button>
      </header>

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

      <!-- Form -->
      @if (showForm()) {
        <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8 animate-fade-in">
          <h2 class="text-xl font-semibold mb-4">{{ editingListId() ? 'Editar Lista' : 'Criar Nova Lista' }}</h2>
          <div class="flex flex-col sm:flex-row gap-4">
            <input type="text" [(ngModel)]="listName" placeholder="Nome da lista (ex: Churrasco)" class="flex-1 border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <select [(ngModel)]="listCategoryId" class="border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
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
            <div class="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button (click)="editList(list)" class="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600 transition-colors cursor-pointer">
                <mat-icon class="text-sm">edit</mat-icon>
              </button>
              <button (click)="deleteList(list.id)" class="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-red-100 hover:text-red-600 transition-colors cursor-pointer">
                <mat-icon class="text-sm">delete</mat-icon>
              </button>
            </div>

            <a [routerLink]="['/list', list.id]" class="block cursor-pointer">
              <div class="flex items-start justify-between mb-4">
                <div class="w-12 h-12 rounded-full flex items-center justify-center text-white {{ getCategoryColor(list.categoryId) }}">
                  <mat-icon>{{ getCategoryIcon(list.categoryId) }}</mat-icon>
                </div>
                <span class="text-xs font-medium px-2.5 py-1 rounded-full" [ngClass]="list.status === 'FINISHED' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'">
                  {{ list.status === 'FINISHED' ? 'Finalizada' : 'Aberta' }}
                </span>
              </div>
              <h3 class="text-xl font-semibold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors font-display" [class.line-through]="list.status === 'FINISHED'">{{ list.name }}</h3>
              <p class="text-gray-500 text-sm mb-4">{{ getCategoryName(list.categoryId) }} • {{ list.items.length }} itens</p>
              <div class="flex justify-between items-center pt-4 border-t border-gray-50">
                <span class="text-gray-500 text-sm">Total comprado</span>
                <span class="text-lg font-bold text-gray-900">{{ list.totalValue | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</span>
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
  editingListId = signal<string | null>(null);
  listName = '';
  listCategoryId = '1';

  searchQuery = signal('');
  filterCategoryId = signal('');

  filteredLists = computed(() => {
    let lists = this.shoppingService.lists();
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
    this.listName = '';
    this.listCategoryId = '1';
    this.showForm.set(true);
  }

  editList(list: ShoppingList) {
    this.editingListId.set(list.id);
    this.listName = list.name;
    this.listCategoryId = list.categoryId;
    this.showForm.set(true);
  }

  closeForm() {
    this.showForm.set(false);
    this.editingListId.set(null);
  }

  saveList() {
    if (this.listName.trim()) {
      const id = this.editingListId();
      if (id) {
        this.shoppingService.updateList(id, this.listName, this.listCategoryId);
      } else {
        this.shoppingService.addList(this.listName, this.listCategoryId);
      }
      this.closeForm();
    }
  }

  deleteList(id: string) {
    this.shoppingService.deleteList(id);
  }
}
