import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { Establishment, ShoppingList, ShoppingItem, Category } from '../models/shopping.model';
import { AuthService } from './auth.service';
import { db, auth } from '../firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot, query } from 'firebase/firestore';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

@Injectable({ providedIn: 'root' })
export class ShoppingService {
  categories = signal<Category[]>([
    { id: '1', name: 'Mercado', icon: 'shopping_cart', color: 'bg-blue-500' },
    { id: '2', name: 'Construção', icon: 'build', color: 'bg-orange-500' },
    { id: '3', name: 'Restaurante', icon: 'restaurant', color: 'bg-red-500' },
    { id: '4', name: 'Padaria', icon: 'bakery_dining', color: 'bg-yellow-600' },
    { id: '5', name: 'Farmácia', icon: 'local_pharmacy', color: 'bg-teal-500' },
    { id: '6', name: 'Posto de Combustível', icon: 'local_gas_station', color: 'bg-gray-600' },
    { id: '7', name: 'Vestuário', icon: 'checkroom', color: 'bg-pink-500' },
    { id: '8', name: 'Academia', icon: 'fitness_center', color: 'bg-indigo-500' },
    { id: '9', name: 'Salão de Beleza', icon: 'spa', color: 'bg-rose-400' },
    { id: '10', name: 'Escola', icon: 'school', color: 'bg-sky-500' }
  ]);

  establishments = signal<Establishment[]>([]);
  private authService = inject(AuthService);
  private unsubscribeSnapshot: (() => void) | null = null;

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      if (user) {
        this.listenToFirestore(user.id);
      } else {
        if (this.unsubscribeSnapshot) {
          this.unsubscribeSnapshot();
          this.unsubscribeSnapshot = null;
        }
        this.establishments.set([]);
      }
    });
  }

  private listenToFirestore(userId: string) {
    if (this.unsubscribeSnapshot) {
      this.unsubscribeSnapshot();
    }

    const path = `users/${userId}/plans`;
    const plansRef = collection(db, path);
    const q = query(plansRef);

    this.unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
      const plans: Establishment[] = [];
      snapshot.forEach((doc) => {
        plans.push(doc.data() as Establishment);
      });
      // Sort by createdAt descending
      plans.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      this.establishments.set(plans);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  }

  private async saveToFirestore(est: Establishment) {
    const user = this.authService.currentUser();
    if (!user) return;
    const path = `users/${user.id}/plans/${est.id}`;
    try {
      await setDoc(doc(db, 'users', user.id, 'plans', est.id), est);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  getCategory(id: string): Category | undefined {
    return this.categories().find(c => c.id === id);
  }

  getEstablishment(id: string) {
    return computed(() => this.establishments().find(e => e.id === id));
  }

  getList(establishmentId: string, listId: string) {
    return computed(() => {
      const est = this.establishments().find(e => e.id === establishmentId);
      return est?.lists.find(l => l.id === listId);
    });
  }

  async addEstablishment(name: string) {
    const user = this.authService.currentUser();
    if (!user) return;
    
    const newEst: Establishment = {
      id: 'est-' + Math.random().toString(36).substring(7),
      name,
      userId: user.id,
      createdAt: new Date().toISOString(),
      lists: []
    };

    await this.saveToFirestore(newEst);
  }

  async updateEstablishment(id: string, name: string) {
    const est = this.establishments().find(e => e.id === id);
    if (est) {
      const updated = { ...est, name };
      await this.saveToFirestore(updated);
    }
  }

  async deleteEstablishment(id: string) {
    const user = this.authService.currentUser();
    if (!user) return;
    const path = `users/${user.id}/plans/${id}`;
    try {
      await deleteDoc(doc(db, 'users', user.id, 'plans', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  async addList(establishmentId: string, name: string, categoryId: string) {
    const est = this.establishments().find(e => e.id === establishmentId);
    if (!est) return;

    const newList: ShoppingList = {
      id: 'list-' + Math.random().toString(36).substring(7),
      name,
      categoryId,
      status: 'OPEN',
      totalValue: 0,
      totalExpectedValue: 0,
      createdAt: new Date().toISOString(),
      items: []
    };

    const updated = { ...est, lists: [newList, ...est.lists] };
    await this.saveToFirestore(updated);
  }

  async updateList(establishmentId: string, listId: string, name: string, categoryId: string) {
    const est = this.establishments().find(e => e.id === establishmentId);
    if (!est) return;

    const updatedLists = est.lists.map(l => 
      l.id === listId ? { ...l, name, categoryId } : l
    );
    const updated = { ...est, lists: updatedLists };
    await this.saveToFirestore(updated);
  }

  async deleteList(establishmentId: string, listId: string) {
    const est = this.establishments().find(e => e.id === establishmentId);
    if (!est) return;

    const updatedLists = est.lists.filter(l => l.id !== listId);
    const updated = { ...est, lists: updatedLists };
    await this.saveToFirestore(updated);
  }

  async toggleListStatus(establishmentId: string, listId: string, currentStatus: string) {
    const est = this.establishments().find(e => e.id === establishmentId);
    if (!est) return;

    const newStatus: 'OPEN' | 'FINISHED' = currentStatus === 'OPEN' ? 'FINISHED' : 'OPEN';
    const updatedLists = est.lists.map(l => 
      l.id === listId ? { ...l, status: newStatus } : l
    );
    const updated = { ...est, lists: updatedLists };
    await this.saveToFirestore(updated);
  }

  async addItem(establishmentId: string, listId: string, name: string, quantity: number, unitPrice: number) {
    const est = this.establishments().find(e => e.id === establishmentId);
    if (!est) return;

    const newItem: ShoppingItem = {
      id: 'item-' + Math.random().toString(36).substring(7),
      name,
      quantity,
      unitPrice,
      totalPrice: quantity * unitPrice,
      purchased: false,
      createdAt: new Date().toISOString()
    };

    const updatedLists = est.lists.map(l => {
      if (l.id === listId) {
        return { ...l, items: [...l.items, newItem] };
      }
      return l;
    });
    
    const updated = { ...est, lists: updatedLists };
    this.recalculateTotalAndSave(updated, listId);
  }

  async toggleItem(establishmentId: string, listId: string, item: ShoppingItem) {
    const est = this.establishments().find(e => e.id === establishmentId);
    if (!est) return;

    const updatedLists = est.lists.map(l => {
      if (l.id === listId) {
        const updatedItems = l.items.map(i => 
          i.id === item.id ? { ...i, purchased: !i.purchased } : i
        );
        return { ...l, items: updatedItems };
      }
      return l;
    });

    const updated = { ...est, lists: updatedLists };
    this.recalculateTotalAndSave(updated, listId);
  }

  async updateItem(establishmentId: string, listId: string, itemId: string, name: string, quantity: number, unitPrice: number) {
    const est = this.establishments().find(e => e.id === establishmentId);
    if (!est) return;

    const updatedLists = est.lists.map(l => {
      if (l.id === listId) {
        const updatedItems = l.items.map(i => {
          if (i.id === itemId) {
            const previousPrice = i.unitPrice !== unitPrice ? i.unitPrice : i.previousPrice;
            return { ...i, name, quantity, unitPrice, totalPrice: quantity * unitPrice, previousPrice };
          }
          return i;
        });
        return { ...l, items: updatedItems };
      }
      return l;
    });

    const updated = { ...est, lists: updatedLists };
    this.recalculateTotalAndSave(updated, listId);
  }

  async deleteItem(establishmentId: string, listId: string, itemId: string) {
    const est = this.establishments().find(e => e.id === establishmentId);
    if (!est) return;

    const updatedLists = est.lists.map(l => {
      if (l.id === listId) {
        const updatedItems = l.items.filter(i => i.id !== itemId);
        return { ...l, items: updatedItems };
      }
      return l;
    });

    const updated = { ...est, lists: updatedLists };
    this.recalculateTotalAndSave(updated, listId);
  }

  private recalculateTotalAndSave(est: Establishment, listId: string) {
    const updatedLists = est.lists.map(l => {
      if (l.id === listId) {
        const totalValue = l.items
          .filter(i => i.purchased)
          .reduce((sum, item) => sum + item.totalPrice, 0);
        const totalExpectedValue = l.items
          .reduce((sum, item) => sum + item.totalPrice, 0);
        return { ...l, totalValue, totalExpectedValue };
      }
      return l;
    });
    
    const updated = { ...est, lists: updatedLists };
    this.saveToFirestore(updated);
  }
}
