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
  previousPrice?: number;
  createdAt: string;
}

export interface ShoppingList {
  id: string;
  name: string;
  categoryId: string;
  status: 'OPEN' | 'FINISHED';
  totalValue: number;
  totalExpectedValue?: number;
  createdAt: string;
  items: ShoppingItem[];
}

export interface Establishment {
  id: string;
  name: string;
  userId: string;
  createdAt: string;
  lists: ShoppingList[];
}
