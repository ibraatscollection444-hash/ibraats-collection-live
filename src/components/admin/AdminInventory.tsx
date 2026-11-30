import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatBDT } from '../../utils/formatters';
import { AlertTriangle, Search, Plus, Minus, Check } from 'lucide-react';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';

export const AdminInventory: React.FC = () => {
  const { products, updateProduct, showToast } = useStore();
  const [search, setSearch] = useState('');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);

  const handleStockChange = (productId: string, newStock: number) => {
    if (newStock < 0) return;
    updateProduct(productId, { stockQuantity: newStock });
    showToast('Stock level updated', 'success');
  };

  const filteredProducts = products.filter(p => {
    if (showLowStockOnly && p.stockQuantity > 5) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (p?.name || '').toLowerCase().includes(q) ||
      (p?.sku || '').toLowerCase().includes(q) ||
      (p?.category || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
            Inventory & Warehouse Stock
          </h1>
          <p className="text-xs text-gray-500">
            Real-time item quantities, restock threshold warnings, and inline updates
          </p>
        </div>

        <button
          onClick={() => setShowLowStockOnly(!showLowStockOnly)}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors ${
            showLowStockOnly
              ? 'bg-red-600 text-white shadow-xs'
              : 'bg-white border border-gray-200 text-gray-700 hover:border-black'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Low Stock Only (&le; 5 units)</span>
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-gray-50 text-xs rounded-full pl-9 pr-4 py-2 border border-gray-200 focus:outline-none focus:border-black"
          />
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 text-[11px] bg-gray-50/50">
                <th className="py-3 px-4 font-medium">Product Name</th>
                <th className="py-3 px-4 font-medium">SKU</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Price</th>
                <th className="py-3 px-4 font-medium">Stock Status</th>
                <th className="py-3 px-4 font-medium text-right">Adjust Stock Quantity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredProducts.map(p => (
                <tr key={p.id} className="hover:bg-gray-50/50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={p.images?.[0] || (p as any).image || SAFE_FALLBACK_IMAGE}
                        alt=""
                        className="w-9 h-11 object-cover rounded-lg bg-gray-100 shrink-0"
                      />
                      <span className="font-semibold text-gray-900 line-clamp-1">{p.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-gray-600">{p.sku}</td>
                  <td className="py-3 px-4 text-gray-600">{p.category}</td>
                  <td className="py-3 px-4 font-bold text-gray-900">{formatBDT(p.salePrice)}</td>
                  <td className="py-3 px-4">
                    {p.stockQuantity <= 0 ? (
                      <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-[10px] font-bold">
                        Out of Stock
                      </span>
                    ) : p.stockQuantity <= 5 ? (
                      <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 w-fit">
                        <AlertTriangle className="w-3 h-3" />
                        Low ({p.stockQuantity})
                      </span>
                    ) : (
                      <span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full text-[10px] font-bold">
                        In Stock ({p.stockQuantity})
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5 border border-gray-200 rounded-lg p-1 bg-gray-50">
                      <button
                        onClick={() => handleStockChange(p.id, p.stockQuantity - 1)}
                        className="p-1 hover:bg-white rounded text-gray-600"
                        title="Decrease"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={p.stockQuantity}
                        onChange={e => handleStockChange(p.id, Number(e.target.value))}
                        className="w-12 text-center text-xs font-bold bg-transparent focus:outline-none"
                      />
                      <button
                        onClick={() => handleStockChange(p.id, p.stockQuantity + 1)}
                        className="p-1 hover:bg-white rounded text-gray-600"
                        title="Increase"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
