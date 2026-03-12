export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  purchased: boolean;
  createdAt: string;
}

export interface ShoppingList {
  id: string;
  name: string;
  categoryId: string;
  userId: string;
  status: 'OPEN' | 'FINISHED';
  totalValue: number;
  createdAt: string;
  items: ShoppingItem[];
}
