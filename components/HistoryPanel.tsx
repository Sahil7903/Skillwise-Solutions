import React from 'react';
import { InventoryLog, Product } from '../types';
import { X, History, TrendingUp, TrendingDown, Clock } from 'lucide-react';

interface HistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  logs: InventoryLog[];
  loading: boolean;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({ isOpen, onClose, product, logs, loading }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-gray-900 bg-opacity-50 transition-opacity" 
        onClick={onClose}
      />

      {/* Panel */}
      <div className="absolute inset-y-0 right-0 max-w-md w-full flex">
        <div className="w-full h-full bg-white shadow-xl flex flex-col animate-slideInRight">
          
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-indigo-600 text-white">
            <div className="flex items-center space-x-2">
              <History className="w-5 h-5" />
              <h2 className="text-lg font-semibold">Inventory Logs</h2>
            </div>
            <button onClick={onClose} className="text-white hover:text-gray-200 transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Subheader / Product Info */}
          {product && (
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Tracking History For</h3>
              <div className="mt-2 flex items-center">
                {product.image && (
                  <img src={product.image} alt={product.name} className="w-10 h-10 rounded-full object-cover mr-3 border border-gray-300" />
                )}
                <div>
                  <p className="text-lg font-bold text-gray-900">{product.name}</p>
                  <p className="text-sm text-gray-600">{product.brand} - {product.category}</p>
                </div>
              </div>
            </div>
          )}

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
            {loading ? (
              <div className="flex justify-center items-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              </div>
            ) : logs.length === 0 ? (
              <div className="text-center text-gray-500 py-10">
                No history available for this product.
              </div>
            ) : (
              <ul className="space-y-6">
                {logs.map((log) => {
                  const diff = log.newStock - log.oldStock;
                  const isPositive = diff > 0;
                  const date = new Date(log.timestamp);
                  
                  return (
                    <li key={log.id} className="relative flex gap-x-4">
                      {/* Timeline Line */}
                      <div className="absolute left-0 top-0 flex w-6 justify-center -bottom-6">
                        <div className="w-px bg-gray-200"></div>
                      </div>
                      
                      {/* Icon */}
                      <div className="relative flex h-6 w-6 flex-none items-center justify-center bg-white">
                        {isPositive ? (
                          <TrendingUp className="h-5 w-5 text-green-600" />
                        ) : diff < 0 ? (
                          <TrendingDown className="h-5 w-5 text-red-600" />
                        ) : (
                          <div className="h-2 w-2 rounded-full bg-gray-400 ring-1 ring-gray-300" />
                        )}
                      </div>

                      {/* Card */}
                      <div className="flex-auto rounded-lg p-4 ring-1 ring-gray-200 bg-white shadow-sm">
                        <div className="flex justify-between gap-x-4">
                          <div className="py-0.5 text-xs leading-5 text-gray-500">
                            <span className="font-medium text-gray-900">{log.changedBy}</span> updated stock
                          </div>
                          <time dateTime={log.timestamp} className="flex-none py-0.5 text-xs leading-5 text-gray-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {date.toLocaleDateString()} {date.toLocaleTimeString()}
                          </time>
                        </div>
                        <div className="mt-2 text-sm font-medium text-gray-900 flex items-center gap-2">
                           <span className="text-gray-500 line-through">{log.oldStock}</span>
                           <span className="text-gray-400">→</span>
                           <span className={isPositive ? 'text-green-700 font-bold' : 'text-red-700 font-bold'}>
                             {log.newStock}
                           </span>
                           <span className="ml-2 text-xs font-normal text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                             {isPositive ? '+' : ''}{diff}
                           </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};