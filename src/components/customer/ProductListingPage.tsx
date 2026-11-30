import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../common/ProductCard';
import { Product } from '../../types';
import { Filter, SlidersHorizontal, ArrowUpDown, X } from 'lucide-react';
import { formatBDT } from '../../utils/formatters';

interface ProductListingPageProps {
  initialCategory?: string;
  onNavigate: (tab: string, param?: any) => void;
  onSelectProduct: (product: Product) => void;
}

export const ProductListingPage: React.FC<ProductListingPageProps> = ({
  initialCategory,
  onNavigate,
  onSelectProduct,
}) => {
  const { products, categories } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest'>('featured');
  const [priceRange, setPriceRange] = useState<number>(10000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  // Sync selected category if initialCategory changes from navigation
  React.useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  const activeCategories = useMemo(() => {
    return Array.isArray(categories)
      ? categories.filter(
          (c) =>
            Boolean(c) &&
            (c.active === true ||
              c.isActive === true ||
              (c as any).status === 'active' ||
              (c.active !== false && c.isActive !== false && (c as any).status !== 'inactive'))
        )
      : [];
  }, [categories]);

  const activeCategoryObj = useMemo(() => {
    if (selectedCategory === 'All') return null;
    return activeCategories.find(
      c => c.id === selectedCategory ||
           c.slug === selectedCategory ||
           c.name.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [activeCategories, selectedCategory]);

  const filteredProducts = useMemo(() => {
    return products
      .filter(p => {
        if (p.status !== 'active') return false;
        if (selectedCategory !== 'All') {
          const targetCat = activeCategories.find(
            c => c.id === selectedCategory ||
                 c.slug === selectedCategory ||
                 c.name.toLowerCase() === selectedCategory.toLowerCase()
          );
          const prodCat = (p.category || '').toLowerCase().trim();
          const matchesDirect = prodCat === selectedCategory.toLowerCase().trim();
          const matchesTarget = targetCat && (
            prodCat === targetCat.name.toLowerCase().trim() ||
            (targetCat.slug && prodCat === targetCat.slug.toLowerCase().trim()) ||
            prodCat === targetCat.id.toLowerCase().trim()
          );
          if (!matchesDirect && !matchesTarget) return false;
        }
        if (p.salePrice > priceRange) return false;
        if (inStockOnly && p.stockQuantity <= 0) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.salePrice - b.salePrice;
        if (sortBy === 'price-desc') return b.salePrice - a.salePrice;
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        return b.featured ? 1 : -1;
      });
  }, [products, selectedCategory, activeCategories, sortBy, priceRange, inStockOnly]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
            {selectedCategory === 'All' ? 'Complete Collection' : (activeCategoryObj?.name || selectedCategory)}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Showing {filteredProducts.length} items in BDT (Bangladesh Taka)
          </p>
        </div>

        {/* Sorting & Filter toggle */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Mobile Filter Trigger */}
          <button
            onClick={() => setShowMobileFilter(true)}
            className="md:hidden flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-900 text-xs font-bold rounded-full"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>

          {/* Sort selector */}
          <div className="flex items-center gap-1.5 bg-gray-100 px-3 py-1.5 rounded-full text-xs font-medium text-gray-800">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="bg-transparent border-none focus:outline-none text-xs font-semibold text-gray-900 cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Customer Rating</option>
              <option value="newest">Newest First</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex gap-8 items-start">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden md:flex flex-col w-60 shrink-0 bg-white p-5 rounded-2xl border border-gray-100 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <span className="text-xs uppercase font-extrabold tracking-wider text-gray-900 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5" />
              <span>Filters</span>
            </span>
            {(selectedCategory !== 'All' || priceRange < 10000 || inStockOnly) && (
              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setPriceRange(10000);
                  setInStockOnly(false);
                }}
                className="text-[10px] font-bold text-pink-600 hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          {/* Category List */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
              Category
            </h4>
            <div className="flex flex-col gap-1 text-xs">
              <button
                onClick={() => setSelectedCategory('All')}
                className={`text-left px-2.5 py-1.5 rounded-lg font-medium transition-colors ${
                  selectedCategory === 'All'
                    ? 'bg-black text-white font-bold'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                All Categories
              </button>
              {activeCategories.map(cat => {
                const isSelected =
                  selectedCategory === cat.name ||
                  selectedCategory === cat.slug ||
                  selectedCategory === cat.id;

                const count = products.filter(p => {
                  if (p.status !== 'active') return false;
                  const prodCat = (p.category || '').toLowerCase().trim();
                  return (
                    prodCat === cat.name.toLowerCase().trim() ||
                    (cat.slug && prodCat === cat.slug.toLowerCase().trim()) ||
                    prodCat === cat.id.toLowerCase().trim()
                  );
                }).length;

                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`text-left px-2.5 py-1.5 rounded-lg font-medium transition-colors flex items-center justify-between ${
                      isSelected
                        ? 'bg-black text-white font-bold'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span className="text-[10px] opacity-70">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price Range Slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-bold uppercase tracking-wider text-[11px] text-gray-400">
                Max Price
              </span>
              <span className="font-bold text-gray-900">{formatBDT(priceRange)}</span>
            </div>
            <input
              type="range"
              min="500"
              max="10000"
              step="250"
              value={priceRange}
              onChange={e => setPriceRange(Number(e.target.value))}
              className="w-full accent-black cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-gray-400 mt-1">
              <span>৳500</span>
              <span>৳10,000</span>
            </div>
          </div>

          {/* Stock Filter */}
          <div className="pt-2 border-t border-gray-100">
            <label className="flex items-center gap-2 text-xs font-medium text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={e => setInStockOnly(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-black focus:ring-black"
              />
              <span>In Stock Only</span>
            </label>
          </div>
        </aside>

        {/* Product Grid Area */}
        <main className="flex-1">
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center flex flex-col items-center justify-center">
              <p className="text-sm font-semibold text-gray-900">No products found matching your filters.</p>
              <p className="text-xs text-gray-500 mt-1">Try resetting the price or category filter.</p>
              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setPriceRange(10000);
                  setInStockOnly(false);
                }}
                className="mt-4 px-4 py-2 bg-black text-white text-xs font-bold rounded-full hover:bg-gray-800 transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
              {filteredProducts.map(prod => (
                <ProductCard key={prod.id} product={prod} onSelect={onSelectProduct} />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Mobile Filters Drawer */}
      {showMobileFilter && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setShowMobileFilter(false)}
          />
          <div className="relative ml-auto w-4/5 max-w-xs bg-white h-full shadow-2xl p-5 flex flex-col z-10 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <h3 className="font-bold text-sm text-gray-900">Filter Products</h3>
              <button
                onClick={() => setShowMobileFilter(false)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-6 flex-1">
              {/* Category */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Category</h4>
                <div className="flex flex-col gap-1 text-xs">
                  <button
                    onClick={() => {
                      setSelectedCategory('All');
                      setShowMobileFilter(false);
                    }}
                    className={`text-left px-2 py-1.5 rounded-lg ${
                      selectedCategory === 'All' ? 'bg-black text-white font-bold' : 'text-gray-700'
                    }`}
                  >
                    All Categories
                  </button>
                  {activeCategories.map(cat => {
                    const isSelected =
                      selectedCategory === cat.name ||
                      selectedCategory === cat.slug ||
                      selectedCategory === cat.id;

                    return (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setSelectedCategory(cat.name);
                          setShowMobileFilter(false);
                        }}
                        className={`text-left px-2 py-1.5 rounded-lg ${
                          isSelected ? 'bg-black text-white font-bold' : 'text-gray-700'
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price */}
              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="font-bold text-gray-400">Max Price</span>
                  <span className="font-bold">{formatBDT(priceRange)}</span>
                </div>
                <input
                  type="range"
                  min="500"
                  max="10000"
                  step="250"
                  value={priceRange}
                  onChange={e => setPriceRange(Number(e.target.value))}
                  className="w-full accent-black cursor-pointer"
                />
              </div>

              {/* In stock */}
              <div>
                <label className="flex items-center gap-2 text-xs font-medium text-gray-800">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={e => setInStockOnly(e.target.checked)}
                    className="w-4 h-4 text-black focus:ring-black"
                  />
                  <span>In Stock Only</span>
                </label>
              </div>
            </div>

            <button
              onClick={() => setShowMobileFilter(false)}
              className="mt-4 w-full py-2.5 bg-black text-white text-xs font-bold rounded-full"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
