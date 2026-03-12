import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { ShoppingList, ShoppingItem, Category } from '../models/shopping.model';
import { db } from '../firebase';
import { collection, doc, onSnapshot, query, where, orderBy, setDoc, updateDoc, deleteDoc, getDocs, writeBatch } from 'firebase/firestore';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ShoppingService {
  categories = signal<Category[]>([
    { id: '1', name: 'Mercado', icon: 'shopping_cart', color: 'bg-blue-500' },
    { id: '2', name: 'Construção', icon: 'build', color: 'bg-orange-500' },
    { id: '3', name: 'Eletrônicos', icon: 'devices', color: 'bg-purple-500' },
    { id: '4', name: 'Casa', icon: 'home', color: 'bg-green-500' }
  ]);

  lists = signal<ShoppingList[]>([]);
  private unsubscribeLists: (() => void) | null = null;
  private unsubscribeItemsMap = new Map<string, () => void>();
  private authService = inject(AuthService);

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      if (user) {
        this.subscribeToLists(user.uid);
      } else {
        this.unsubscribeAll();
        this.lists.set([]);
      }
    });
  }

  private subscribeToLists(userId: string) {
    if (this.unsubscribeLists) this.unsubscribeLists();
    
    const q = query(
      collection(db, 'shopping_lists'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    this.unsubscribeLists = onSnapshot(q, (snapshot) => {
      const newLists: ShoppingList[] = [];
      const currentListIds = new Set<string>();
      
      snapshot.forEach(doc => {
        currentListIds.add(doc.id);
        const data = doc.data();
        const list: ShoppingList = {
          id: doc.id,
          name: data['name'],
          categoryId: data['categoryId'],
          userId: data['userId'],
          status: data['status'],
          totalValue: data['totalValue'],
          createdAt: data['createdAt'],
          items: [] // Will be populated by item listeners
        };
        newLists.push(list);
        this.subscribeToItems(list.id);
      });
      
      // Unsubscribe from items of deleted lists
      this.unsubscribeItemsMap.forEach((unsub, listId) => {
        if (!currentListIds.has(listId)) {
          unsub();
          this.unsubscribeItemsMap.delete(listId);
        }
      });
      
      // Merge existing items to avoid flicker
      this.lists.update(current => {
        return newLists.map(nl => {
          const existing = current.find(c => c.id === nl.id);
          if (existing) nl.items = existing.items;
          return nl;
        });
      });
    }, (error) => {
      console.error('Error fetching lists:', error);
      this.handleAuthError(error);
    });
  }

  private subscribeToItems(listId: string) {
    if (this.unsubscribeItemsMap.has(listId)) return;

    const q = query(
      collection(db, `shopping_lists/${listId}/items`),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: ShoppingItem[] = [];
      let newTotal = 0;
      snapshot.forEach(doc => {
        const data = doc.data();
        const item: ShoppingItem = {
          id: doc.id,
          name: data['name'],
          quantity: data['quantity'],
          unitPrice: data['unitPrice'],
          totalPrice: data['totalPrice'],
          purchased: data['purchased'],
          createdAt: data['createdAt']
        };
        items.push(item);
        if (item.purchased) {
          newTotal += item.totalPrice;
        }
      });

      this.lists.update(lists => lists.map(list => {
        if (list.id === listId) {
          // Only update total if it changed to avoid infinite loops
          if (list.totalValue !== newTotal) {
            this.updateListTotal(listId, newTotal);
          }
          return { ...list, items, totalValue: newTotal };
        }
        return list;
      }));
    }, (error) => {
      this.handleAuthError(error);
    });

    this.unsubscribeItemsMap.set(listId, unsubscribe);
  }

  private handleAuthError(error: any) {
    const msg = error?.message || error?.code || String(error);
    if (msg.includes('unauthenticated') || msg.includes('401')) {
      console.warn('Authentication error detected. Logging out...');
      this.authService.logout();
    } else if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions') || msg.includes('403')) {
      // We silently ignore permission denied errors here because they frequently 
      // occur during normal operation, such as when a list is deleted and its 
      // items listener briefly loses permission before it gets unsubscribed.
    } else {
      console.error('Firestore error:', error);
    }
  }

  private async updateListTotal(listId: string, totalValue: number) {
    try {
      await updateDoc(doc(db, 'shopping_lists', listId), { totalValue });
    } catch (error) {
      console.error('Error updating list total:', error);
      this.handleAuthError(error);
    }
  }

  private unsubscribeAll() {
    if (this.unsubscribeLists) this.unsubscribeLists();
    this.unsubscribeItemsMap.forEach(unsub => unsub());
    this.unsubscribeItemsMap.clear();
  }

  getCategory(id: string): Category | undefined {
    return this.categories().find(c => c.id === id);
  }

  getList(id: string) {
    return computed(() => this.lists().find(l => l.id === id));
  }

  async addList(name: string, categoryId: string) {
    try {
      const user = this.authService.currentUser();
      if (!user) return;

      const listRef = doc(collection(db, 'shopping_lists'));
      await setDoc(listRef, {
        name,
        categoryId,
        userId: user.uid,
        status: 'OPEN',
        totalValue: 0,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error adding list:', error);
      this.handleAuthError(error);
    }
  }

  async updateList(id: string, name: string, categoryId: string) {
    try {
      await updateDoc(doc(db, 'shopping_lists', id), { name, categoryId });
    } catch (error) {
      console.error('Error updating list:', error);
      this.handleAuthError(error);
    }
  }

  async deleteList(id: string) {
    try {
      if (this.unsubscribeItemsMap.has(id)) {
        this.unsubscribeItemsMap.get(id)!();
        this.unsubscribeItemsMap.delete(id);
      }

      // Delete all items first (batch)
      const itemsSnapshot = await getDocs(collection(db, `shopping_lists/${id}/items`));
      const batch = writeBatch(db);
      itemsSnapshot.forEach(doc => {
        batch.delete(doc.ref);
      });
      batch.delete(doc(db, 'shopping_lists', id));
      await batch.commit();
    } catch (error) {
      console.error('Error deleting list:', error);
      this.handleAuthError(error);
    }
  }

  async toggleListStatus(id: string, currentStatus: string) {
    try {
      const newStatus = currentStatus === 'OPEN' ? 'FINISHED' : 'OPEN';
      await updateDoc(doc(db, 'shopping_lists', id), { status: newStatus });
    } catch (error) {
      console.error('Error toggling list status:', error);
      this.handleAuthError(error);
    }
  }

  async addItem(listId: string, name: string, quantity: number, unitPrice: number) {
    try {
      const itemRef = doc(collection(db, `shopping_lists/${listId}/items`));
      await setDoc(itemRef, {
        name,
        quantity,
        unitPrice,
        totalPrice: quantity * unitPrice,
        purchased: false,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error adding item:', error);
      this.handleAuthError(error);
    }
  }

  async toggleItem(listId: string, item: ShoppingItem) {
    try {
      await updateDoc(doc(db, `shopping_lists/${listId}/items`, item.id), {
        purchased: !item.purchased
      });
    } catch (error) {
      console.error('Error toggling item:', error);
      this.handleAuthError(error);
    }
  }

  async updateItem(listId: string, itemId: string, name: string, quantity: number, unitPrice: number) {
    try {
      await updateDoc(doc(db, `shopping_lists/${listId}/items`, itemId), {
        name,
        quantity,
        unitPrice,
        totalPrice: quantity * unitPrice
      });
    } catch (error) {
      console.error('Error updating item:', error);
      this.handleAuthError(error);
    }
  }

  async deleteItem(listId: string, itemId: string) {
    try {
      await deleteDoc(doc(db, `shopping_lists/${listId}/items`, itemId));
    } catch (error) {
      console.error('Error deleting item:', error);
      this.handleAuthError(error);
    }
  }
}
