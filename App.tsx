import React, { useEffect, useState, useRef } from 'react';
import { server } from './services/mockServer';
import { User, Product, InventoryLog, StockStatus, SortConfig } from './types';
import { HistoryPanel } from './components/HistoryPanel';
import { ProductModal } from './components/ProductModal';
import { 
  LayoutDashboard, 
  LogOut, 
  Plus, 
  Search, 
  Upload, 
  Download, 
  Trash2, 
  Edit2, 
  Save, 
  X, 
  ChevronUp, 
  ChevronDown, 
  Filter,
  FileSpreadsheet
} from 'lucide-react';

export default function App() {
  // --- State ---
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Data State
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'name', direction: 'asc' });

  // UI State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [historyLogs, setHistoryLogs] = useState<InventoryLog[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<Product>>({});
  
  // CSV Import Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Effects ---

  useEffect(() => {
    const currentUser = server.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
      fetchProducts();
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user) {
      fetchProducts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, categoryFilter]);

  // --- Actions ---

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await server.login(username, password);
    if (res.success && res.user) {
      setUser(res.user);
      setLoginError('');
      fetchProducts();
    } else {
      setLoginError('Invalid credentials. Try admin / secret');
    }
  };

  const handleLogout = () => {
    server.logout();
    setUser(null);
    setProducts([]);
  };

  const fetchProducts = async () => {
    const data = await server.getProducts(searchQuery, categoryFilter);
    setProducts(data);
  };

  const handleSort = (key: keyof Product) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
    
    const sorted = [...products].sort((a, b) => {
      const aVal = a[key] ?? '';
      const bVal = b[key] ?? '';
      if (aVal < bVal) return direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return direction === 'asc' ? 1 : -1;
      return 0;
    });
    setProducts(sorted);
  };

  const handleCreateProduct = async (data: Omit<Product, 'id' | 'status'>) => {
    await server.createProduct(data);
    fetchProducts();
  };

  const handleEditClick = (product: Product) => {
    setEditingId(product.id);
    setEditForm(product);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const handleSaveEdit = async (id: number) => {
    if (!user) return;
    try {
      // Optimistic Update
      setProducts(prev => prev.map(p => p.id === id ? { ...p, ...editForm } as Product : p));
      setEditingId(null);
      
      await server.updateProduct(id, editForm, user.email);
      
      // Refresh to get calculated fields like status correctly confirmed
      fetchProducts();
    } catch (error) {
      alert("Failed to update product. Check console.");
      fetchProducts(); // Revert
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      await server.deleteProduct(id);
      fetchProducts();
    }
  };

  const handleShowHistory = async (product: Product) => {
    setSelectedProduct(product);
    setIsHistoryOpen(true);
    setHistoryLoading(true);
    const logs = await server.getProductHistory(product.id);
    setHistoryLogs(logs);
    setHistoryLoading(false);
  };

  // CSV Logic
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const text = evt.target?.result as string;
      try {
        const result = await server.importProducts(text, user.email);
        alert(`Import Complete:\nAdded: ${result.added}\nSkipped: ${result.skipped}\nErrors: ${result.errors.length}`);
        if(result.errors.length > 0) console.warn(result.errors);
        fetchProducts();
      } catch (err) {
        alert("Failed to parse CSV");
      }
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleExport = async () => {
    const csv = await server.exportProductsCSV();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // --- Render: Loading ---
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // --- Render: Login ---
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center">
            <div className="bg-indigo-600 p-3 rounded-xl shadow-lg">
              <LayoutDashboard className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">InvManage Pro</h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Sign in to access the inventory system
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <form className="space-y-6" onSubmit={handleLogin}>
              <div>
                <label className="block text-sm font-medium text-gray-700">Username</label>
                <div className="mt-1">
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Enter 'admin'"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Password</label>
                <div className="mt-1">
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Enter 'secret'"
                  />
                </div>
              </div>

              {loginError && <div className="text-red-600 text-sm text-center">{loginError}</div>}

              <div>
                <button
                  type="submit"
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Sign in
                </button>
              </div>
            </form>
            <div className="mt-6 text-center text-xs text-gray-500">
              <p>Demo Credentials: admin / secret</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- Render: Dashboard ---
  const uniqueCategories = ['All', ...new Set(products.map(p => p.category))];

  return (
    <div className="min-h-screen bg-slate-50 relative">
      {/* Top Navigation */}
      <nav className="bg-white shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center gap-2">
                <div className="bg-indigo-600 p-1.5 rounded-lg">
                  <LayoutDashboard className="w-6 h-6 text-white" />
                </div>
                <span className="font-bold text-xl text-gray-900">InvManage</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
               <span className="text-sm text-gray-600 hidden sm:block">Welcome, <span className="font-semibold">{user.username}</span></span>
               <button 
                onClick={handleLogout}
                className="p-2 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                title="Logout"
               >
                 <LogOut className="w-5 h-5" />
               </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Action Bar */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          
          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row gap-3 flex-1 max-w-2xl">
            <div className="relative rounded-md shadow-sm flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" aria-hidden="true" />
              </div>
              <input
                type="text"
                className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md py-2.5"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="sm:w-48">
               <div className="relative rounded-md shadow-sm">
                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                   <Filter className="h-4 w-4 text-gray-400" />
                 </div>
                 <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-9 sm:text-sm border-gray-300 rounded-md py-2.5"
                 >
                    {uniqueCategories.map(c => <option key={c} value={c}>{c}</option>)}
                 </select>
               </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center gap-2">
             <button onClick={handleImportClick} className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
               <Upload className="h-4 w-4 mr-2" /> Import
             </button>
             <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
             
             <button onClick={handleExport} className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
               <Download className="h-4 w-4 mr-2" /> Export
             </button>

             <button 
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
             >
               <Plus className="h-4 w-4 mr-2" /> Add Product
             </button>
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white shadow rounded-lg overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    { key: 'name', label: 'Product' },
                    { key: 'category', label: 'Category' },
                    { key: 'brand', label: 'Brand' },
                    { key: 'stock', label: 'Stock' },
                    { key: 'status', label: 'Status' }
                  ].map((header) => (
                    <th 
                      key={header.key}
                      scope="col" 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort(header.key as keyof Product)}
                    >
                      <div className="flex items-center">
                        {header.label}
                        {sortConfig.key === header.key && (
                          sortConfig.direction === 'asc' ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />
                        )}
                      </div>
                    </th>
                  ))}
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-gray-500">
                      No products found. Try adjusting your search.
                    </td>
                  </tr>
                ) : (
                  products.map((product) => {
                    const isEditing = editingId === product.id;

                    return (
                      <tr key={product.id} className={`hover:bg-gray-50 transition-colors ${isEditing ? 'bg-yellow-50' : ''}`}>
                        {/* Product Name + Image */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10">
                              <img className="h-10 w-10 rounded-full object-cover border border-gray-200" src={product.image || "https://picsum.photos/40/40"} alt="" />
                            </div>
                            <div className="ml-4">
                              {isEditing ? (
                                <input 
                                  type="text" 
                                  className="text-sm font-medium text-gray-900 border rounded px-2 py-1 w-full"
                                  value={editForm.name}
                                  onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                                />
                              ) : (
                                <div 
                                  className="text-sm font-medium text-gray-900 cursor-pointer hover:text-indigo-600"
                                  onClick={() => handleShowHistory(product)}
                                >
                                  {product.name}
                                </div>
                              )}
                              <div className="text-sm text-gray-500">{product.unit}</div>
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          {isEditing ? (
                            <input 
                                type="text" 
                                className="text-sm text-gray-500 border rounded px-2 py-1 w-24"
                                value={editForm.category}
                                onChange={(e) => setEditForm({...editForm, category: e.target.value})}
                              />
                          ) : (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-indigo-100 text-indigo-800">
                              {product.category}
                            </span>
                          )}
                        </td>

                        {/* Brand */}
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {isEditing ? (
                             <input 
                                type="text" 
                                className="text-sm text-gray-500 border rounded px-2 py-1 w-24"
                                value={editForm.brand}
                                onChange={(e) => setEditForm({...editForm, brand: e.target.value})}
                              />
                          ) : product.brand}
                        </td>

                        {/* Stock */}
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">
                          {isEditing ? (
                             <input 
                                type="number" 
                                min="0"
                                className="text-sm text-gray-500 border rounded px-2 py-1 w-20"
                                value={editForm.stock}
                                onChange={(e) => setEditForm({...editForm, stock: parseInt(e.target.value)})}
                              />
                          ) : product.stock}
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${product.status === StockStatus.IN_STOCK ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {product.status}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end space-x-2">
                            {isEditing ? (
                              <>
                                <button 
                                  onClick={() => handleSaveEdit(product.id)}
                                  className="text-green-600 hover:text-green-900 p-1 rounded hover:bg-green-50"
                                  title="Save"
                                >
                                  <Save className="w-5 h-5" />
                                </button>
                                <button 
                                  onClick={handleCancelEdit}
                                  className="text-gray-500 hover:text-gray-700 p-1 rounded hover:bg-gray-50"
                                  title="Cancel"
                                >
                                  <X className="w-5 h-5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button 
                                  onClick={() => handleShowHistory(product)}
                                  className="text-gray-400 hover:text-indigo-600 p-1 rounded hover:bg-indigo-50"
                                  title="View History"
                                >
                                  <FileSpreadsheet className="w-5 h-5" />
                                </button>
                                <button 
                                  onClick={() => handleEditClick(product)}
                                  className="text-indigo-600 hover:text-indigo-900 p-1 rounded hover:bg-indigo-50"
                                  title="Edit"
                                >
                                  <Edit2 className="w-5 h-5" />
                                </button>
                                <button 
                                  onClick={() => handleDelete(product.id)}
                                  className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50"
                                  title="Delete"
                                >
                                  <Trash2 className="w-5 h-5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Modals & Panels */}
      <ProductModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleCreateProduct}
      />
      
      <HistoryPanel 
        isOpen={isHistoryOpen} 
        onClose={() => setIsHistoryOpen(false)} 
        product={selectedProduct}
        logs={historyLogs}
        loading={historyLoading}
      />
    </div>
  );
}