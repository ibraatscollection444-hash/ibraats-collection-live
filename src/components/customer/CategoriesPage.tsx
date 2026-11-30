import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { ArrowRight, Search, Sparkles, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';
import { INITIAL_CATEGORIES } from '../../data/initialData';

interface CategoriesPageProps {
  onNavigate: (tab: string, param?: any) => void;
}

export const CategoriesPage: React.FC<CategoriesPageProps> = ({ onNavigate }) => {
  const { categories, products, categoriesLoading, categoriesError, refetchCategories } = useStore();
  const [search, setSearch] = useState('');

  // Fallback to INITIAL_CATEGORIES only if categories is empty and not loading
  const rawCategories = Array.isArray(categories) && categories.length > 0 ? categories : (categoriesLoading ? [] : INITIAL_CATEGORIES);

  // Support both active and isActive field names from Firestore documents
  const isCategoryActive = (cat: any): boolean => {
    if (!cat) return false;
    if (typeof cat.active === 'boolean') return cat.active;
    if (typeof cat.isActive === 'boolean') return cat.isActive;
    if (typeof cat.active === 'string') return cat.active.toLowerCase() === 'true';
    if (typeof cat.isActive === 'string') return cat.isActive.toLowerCase() === 'true';
    if (typeof cat.active === 'number') return cat.active === 1;
    if (typeof cat.isActive === 'number') return cat.isActive === 1;
    if (cat.status === 'active') return true;
    if (cat.status === 'inactive') return false;
    return cat.active == true || cat.isActive == true;
  };

  const q = search.trim().toLowerCase();
  const filteredCategories = rawCategories.filter((cat) => {
    if (!isCategoryActive(cat)) return false;
    if (!q) return true;
    const name = (cat.name || '').toLowerCase();
    const nameBn = (cat.nameBn || '').toLowerCase();
    const slug = (cat.slug || '').toLowerCase();
    const id = (cat.id || '').toLowerCase();
    return name.includes(q) || nameBn.includes(q) || slug.includes(q) || id.includes(q);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-rose-800 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Catalog Directory</span>
          </span>
          <h1 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-stone-900 mt-1">
            Product Categories
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 font-bengali">
            সকল ক্যাটাগরি ব্রাউজ করুন এবং সেরা পণ্যটি খুঁজে নিন
          </p>
        </div>

        {/* Search bar */}
        <div className="relative w-full md:w-72">
          <input
            type="text"
            placeholder="Search categories..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-stone-100 text-stone-900 text-sm rounded-xl pl-9 pr-4 py-2 border border-stone-200 focus:outline-none focus:border-rose-900"
          />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Loading State Spinner */}
      {categoriesLoading && rawCategories.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-stone-200 p-8 space-y-3">
          <Loader2 className="w-8 h-8 text-rose-700 animate-spin" />
          <p className="text-stone-800 font-semibold text-sm">ক্যাটাগরি লোড হচ্ছে...</p>
          <p className="text-stone-400 text-xs">Loading categories live from Firestore...</p>
        </div>
      ) : categoriesError && rawCategories.length === 0 ? (
        /* Error State Message */
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center space-y-3 max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-red-900">ক্যাটাগরি ডেটা লোড ব্যর্থ হয়েছে</h3>
          <p className="text-xs text-red-700">{categoriesError}</p>
          <button
            onClick={() => refetchCategories()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>পুনরায় চেষ্টা করুন (Retry)</span>
          </button>
        </div>
      ) : filteredCategories.length === 0 ? (
        /* Empty State */
        <div className="text-center py-16 bg-white rounded-2xl border border-stone-200 p-8 space-y-3">
          <p className="text-stone-600 font-medium">
            {search ? `No categories found matching "${search}"` : 'বর্তমানে কোনো একটিভ ক্যাটাগরি পাওয়া যায়নি (No active categories available).'}
          </p>
          {search ? (
            <button
              onClick={() => setSearch('')}
              className="px-4 py-2 text-xs font-semibold bg-stone-900 text-white rounded-xl hover:bg-stone-800 transition-colors"
            >
              Clear Search
            </button>
          ) : (
            <button
              onClick={() => refetchCategories()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {filteredCategories.map(cat => {
            const count = products.filter(p => {
              if (p.status !== 'active') return false;
              const prodCat = (p.category || '').toLowerCase().trim();
              const catName = (cat.name || '').toLowerCase().trim();
              const catSlug = (cat.slug || '').toLowerCase().trim();
              const catId = (cat.id || '').toLowerCase().trim();
              return (
                (catName && prodCat === catName) ||
                (catSlug && prodCat === catSlug) ||
                (catId && prodCat === catId)
              );
            }).length;

            return (
              <div
                key={cat.id}
                onClick={() => onNavigate('product-listing', { category: cat.name, slug: cat.slug, id: cat.id })}
                className="group relative h-64 sm:h-72 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer border border-stone-200"
              >
                {/* Background Image */}
                <SafeImage
                  src={cat.image || SAFE_FALLBACK_IMAGE}
                  alt={cat.name}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/30 to-transparent" />

                {/* Category Info */}
                <div className="absolute inset-x-0 bottom-0 p-5 flex flex-col justify-end text-white">
                  <span className="text-[11px] font-semibold text-rose-300 uppercase tracking-widest font-bengali">
                    {cat.nameBn}
                  </span>
                  <h3 className="font-serif-luxury text-xl sm:text-2xl font-bold mt-0.5 group-hover:text-rose-200 transition-colors">
                    {cat.name}
                  </h3>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/20 text-xs text-stone-300">
                    <span>{count} {count === 1 ? 'Product' : 'Products'} Available</span>
                    <div className="w-7 h-7 rounded-full bg-white/20 group-hover:bg-rose-700 flex items-center justify-center transition-colors">
                      <ArrowRight className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

