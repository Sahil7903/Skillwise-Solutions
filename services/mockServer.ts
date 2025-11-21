import { Product, InventoryLog, User, StockStatus, ImportResult } from '../types';

// --- DATABASE SIMULATION (In-Memory + LocalStorage) ---

const DB_KEYS = {
  PRODUCTS: 'pims_products',
  LOGS: 'pims_logs',
  USERS: 'pims_users',
  SESSION: 'pims_session'
};

// Initial Seed Data
const INITIAL_PRODUCTS: Product[] = [
  { id: 1, name: 'Wireless Mouse', unit: 'pcs', category: 'Electronics', brand: 'Logitech', stock: 45, status: StockStatus.IN_STOCK, image: 'https://picsum.photos/50/50?random=1' },
  { id: 2, name: 'Mechanical Keyboard', unit: 'pcs', category: 'Electronics', brand: 'Keychron', stock: 12, status: StockStatus.IN_STOCK, image: 'https://picsum.photos/50/50?random=2' },
  { id: 3, name: 'Office Chair', unit: 'pcs', category: 'Furniture', brand: 'Herman Miller', stock: 0, status: StockStatus.OUT_OF_STOCK, image: 'https://picsum.photos/50/50?random=3' },
  { id: 4, name: '27" Monitor', unit: 'pcs', category: 'Electronics', brand: 'Dell', stock: 8, status: StockStatus.IN_STOCK, image: 'https://picsum.photos/50/50?random=4' },
];

const INITIAL_USERS: User[] = [
  { username: 'admin', passwordHash: 'secret', email: 'admin@pims.com' } // Simulating hash
];

class MockServer {
  private products: Product[];
  private logs: InventoryLog[];
  private users: User[];

  constructor() {
    this.products = this.load(DB_KEYS.PRODUCTS, INITIAL_PRODUCTS);
    this.logs = this.load(DB_KEYS.LOGS, []);
    this.users = this.load(DB_KEYS.USERS, INITIAL_USERS);
  }

  private load<T>(key: string, fallback: T): T {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  }

  private save() {
    localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify(this.products));
    localStorage.setItem(DB_KEYS.LOGS, JSON.stringify(this.logs));
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify(this.users));
  }

  // --- API ENDPOINTS SIMULATION ---

  // AUTH
  async login(username: string, password: string): Promise<{ success: boolean; user?: User; token?: string }> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const user = this.users.find(u => u.username === username && u.passwordHash === password);
    if (user) {
      const token = `simulated-jwt-${Date.now()}`;
      localStorage.setItem(DB_KEYS.SESSION, JSON.stringify({ user, token }));
      return { success: true, user, token };
    }
    return { success: false };
  }

  logout() {
    localStorage.removeItem(DB_KEYS.SESSION);
  }

  getCurrentUser(): User | null {
    const session = this.load<{ user: User } | null>(DB_KEYS.SESSION, null);
    return session?.user || null;
  }

  // PRODUCTS CRUD

  async getProducts(query?: string, category?: string): Promise<Product[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    let result = [...this.products];

    if (query) {
      const lowerQ = query.toLowerCase();
      result = result.filter(p => p.name.toLowerCase().includes(lowerQ));
    }
    if (category && category !== 'All') {
      result = result.filter(p => p.category === category);
    }

    return result;
  }

  async getProductHistory(productId: number): Promise<InventoryLog[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return this.logs
      .filter(log => log.productId === productId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  async createProduct(data: Omit<Product, 'id' | 'status'>): Promise<Product> {
    await new Promise(resolve => setTimeout(resolve, 400));

    // Validation: Unique Name
    if (this.products.some(p => p.name.toLowerCase() === data.name.toLowerCase())) {
      throw new Error("Product name must be unique.");
    }

    const newProduct: Product = {
      ...data,
      id: Date.now(),
      status: data.stock > 0 ? StockStatus.IN_STOCK : StockStatus.OUT_OF_STOCK
    };

    this.products.push(newProduct);
    this.save();
    return newProduct;
  }

  async updateProduct(id: number, updates: Partial<Product>, userEmail: string): Promise<Product> {
    await new Promise(resolve => setTimeout(resolve, 400));
    
    const index = this.products.findIndex(p => p.id === id);
    if (index === -1) throw new Error("Product not found");

    const oldProduct = this.products[index];
    const newName = updates.name || oldProduct.name;

    // Validation: Unique Name (excluding self)
    if (this.products.some(p => p.id !== id && p.name.toLowerCase() === newName.toLowerCase())) {
      throw new Error("Product name must be unique.");
    }

    const updatedProduct: Product = {
      ...oldProduct,
      ...updates,
      status: (updates.stock !== undefined ? updates.stock : oldProduct.stock) > 0 
        ? StockStatus.IN_STOCK 
        : StockStatus.OUT_OF_STOCK
    };

    // INVENTORY HISTORY LOGGING (Critical Requirement)
    if (updates.stock !== undefined && updates.stock !== oldProduct.stock) {
      const logEntry: InventoryLog = {
        id: Date.now(),
        productId: id,
        oldStock: oldProduct.stock,
        newStock: updates.stock,
        changedBy: userEmail,
        timestamp: new Date().toISOString()
      };
      this.logs.push(logEntry);
    }

    this.products[index] = updatedProduct;
    this.save();
    return updatedProduct;
  }

  async deleteProduct(id: number): Promise<boolean> {
    await new Promise(resolve => setTimeout(resolve, 300));
    this.products = this.products.filter(p => p.id !== id);
    // Also clean logs? Requirement doesn't specify, but we'll keep logs for audit usually.
    this.save();
    return true;
  }

  // CSV IMPORT/EXPORT

  async importProducts(csvText: string, userEmail: string): Promise<ImportResult> {
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate processing time
    
    const lines = csvText.split('\n').map(l => l.trim()).filter(l => l);
    const headers = lines[0].toLowerCase().split(',');
    
    // Expected headers: name,unit,category,brand,stock,image
    
    let added = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(','); // Simple split, assumes no commas in fields for this MVP
      if (cols.length < 5) continue;

      // Mapping based on hardcoded positions for simplicity of this demo
      // name(0), unit(1), category(2), brand(3), stock(4), image(5)
      const name = cols[0];
      const unit = cols[1];
      const category = cols[2];
      const brand = cols[3];
      const stock = parseInt(cols[4], 10);
      const image = cols[5] || 'https://picsum.photos/50/50';

      if (isNaN(stock) || stock < 0) {
        errors.push(`Row ${i}: Invalid stock value.`);
        skipped++;
        continue;
      }

      // Check Duplicate
      if (this.products.some(p => p.name.toLowerCase() === name.toLowerCase())) {
        errors.push(`Row ${i}: Duplicate product "${name}" skipped.`);
        skipped++;
        continue;
      }

      const newProduct: Product = {
        id: Date.now() + i,
        name,
        unit,
        category,
        brand,
        stock,
        status: stock > 0 ? StockStatus.IN_STOCK : StockStatus.OUT_OF_STOCK,
        image
      };

      this.products.push(newProduct);
      
      // Log initial creation
      this.logs.push({
        id: Date.now() + i,
        productId: newProduct.id,
        oldStock: 0,
        newStock: stock,
        changedBy: userEmail,
        timestamp: new Date().toISOString()
      });

      added++;
    }

    this.save();
    return { added, skipped, errors };
  }

  async exportProductsCSV(): Promise<string> {
    const headers = ['id', 'name', 'unit', 'category', 'brand', 'stock', 'status', 'image'];
    const rows = this.products.map(p => [
      p.id,
      `"${p.name.replace(/"/g, '""')}"`, // Basic CSV escaping
      p.unit,
      p.category,
      p.brand,
      p.stock,
      p.status,
      p.image
    ].join(','));
    
    return [headers.join(','), ...rows].join('\n');
  }
}

export const server = new MockServer();