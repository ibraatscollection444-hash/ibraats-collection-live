import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../common/ProductCard';
import { Product } from '../../types';
import { Search, X, Sparkles } from 'lucide-react';

interface SearchPageProps {
  initialQuery?: string;
  onNavigate: (tab: string, param?: any) => void;
  onSelectProduct: (product: Product) => void;
  onOpenAiShopping?: (query?: string) => void;
}

export const SearchPage: React.FC<SearchPageProps> = ({
  initialQuery = '',
  onNavigate,
  onSelectProduct,
  onOpenAiShopping,
}) => {
  const { products, categories } = useStore();
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const popularSearches = ['Jamdani', 'Saree', 'Lipstick', 'Kundan', 'Bag', 'Heels', 'Hijab', 'Bridal'];

  const searchResults = useMemo(() => {
    return products.filter(p => {
      if (p.status !== 'active') return false;
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (!query.trim()) return true;

      const q = query.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [products, query, selectedCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Search Input Box */}
      <div className="max-w-2xl mx-auto space-y-3">
        <div className="relative">
          <input
            type="text"
            placeholder="Search products by title, category, brand, or SKU..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            autoFocus
            className="w-full bg-white text-gray-900 text-sm rounded-full pl-11 pr-10 py-3.5 border border-gray-200 focus:border-black focus:outline-none shadow-xs transition-all"
          />
          <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black p-1 rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick popular search tags */}
        <div className="flex items-center gap-1.5 flex-wrap text-xs">
          <span className="text-gray-400 text-[11px] font-medium flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-pink-500" /> Popular:
          </span>
          {popularSearches.map(term => (
            <button
              key={term}
              onClick={() => setQuery(term)}
              className="px-2.5 py-0.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-medium transition-colors"
            >
              {term}
            </button>
          ))}
        </div>

        {/* AI Shopping Assistant Interactive Banner */}
        <div className="bg-gradient-to-r from-purple-900 via-gray-900 to-pink-900 rounded-3xl p-4 sm:p-5 text-white flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md border border-purple-500/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-pink-500/20 border border-pink-400/30 flex items-center justify-center text-pink-300 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-1.5">
                <span>AI শপিং সহকারী দিয়ে খুঁজুন</span>
                <span className="text-[9px] bg-pink-500/30 text-pink-200 border border-pink-400/40 px-2 py-0.2 rounded-full font-bold">
                  স্মার্ট চ্যাট
                </span>
              </h4>
              <p className="text-[11px] text-gray-300 mt-0.5">
                আপনার বাজেট ও পছন্দের স্টাইল বাংলায় লিখুন, AI সাথে সাথে মিলিয়ে দেবে।
              </p>
            </div>
          </div>

          <button
            onClick={() => onOpenAiShopping ? onOpenAiShopping(query) : onNavigate('ai-search', query)}
            className="w-full sm:w-auto px-4 py-2 bg-white text-gray-900 hover:bg-pink-50 text-xs font-bold rounded-full transition-transform active:scale-95 shrink-0 flex items-center justify-center gap-1.5 shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-pink-600" />
            <span>AI অ্যাসিস্ট্যান্ট চালু করুন</span>
          </button>
        </div>
      </div>

      {/* Category filter pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar justify-start sm:justify-center">
        <button
          onClick={() => setSelectedCategory('All')}
          className={`text-xs px-3.5 py-1.5 rounded-full whitespace-nowrap font-bold transition-all ${
            selectedCategory === 'All'
              ? 'bg-black text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          All Categories
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.name)}
            className={`text-xs px-3.5 py-1.5 rounded-full whitespace-nowrap font-medium transition-all ${
              selectedCategory === cat.name
                ? 'bg-black text-white font-bold shadow-xs'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-3 text-xs text-gray-500">
        <span>
          Found <strong className="text-gray-900">{searchResults.length}</strong> items
          {query ? ` for "${query}"` : ''}
        </span>
        {selectedCategory !== 'All' && (
          <span className="text-pink-600 font-medium">in {selectedCategory}</span>
        )}
      </div>

      {/* Results Grid */}
      {searchResults.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center max-w-md mx-auto">
          <Search className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-gray-900">No results found</h3>
          <p className="text-xs text-gray-500 mt-1">
            Try checking for spelling errors or searching for more general terms like "Dress", "Bag", or "Lipstick".
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {searchResults.map(product => (
            <ProductCard key={product.id} product={product} onSelect={onSelectProduct} />
          ))}
        </div>
      )}
    </div>
  );
};
