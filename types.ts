export enum StockStatus {
  IN_STOCK = 'In Stock',
  OUT_OF_STOCK = 'Out of Stock'
}

export interface Product {
  id: number;
  name: string;
  unit: string;
  category: string;
  brand: string;
  stock: number;
  status: StockStatus;
  image?: string;
}

export interface InventoryLog {
  id: number;
  productId: number;
  oldStock: number;
  newStock: number;
  changedBy: string;
  timestamp: string; // ISO Date string
}

export interface User {
  username: string;
  passwordHash: string; // Simulated hash
  email: string;
}

export interface ImportResult {
  added: number;
  skipped: number;
  errors: string[];
}

export interface SortConfig {
  key: keyof Product;
  direction: 'asc' | 'desc';
}