import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../common/ProductCard';
import { Product } from '../../types';
import { formatBDT } from '../../utils/formatters';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Truck,
  CheckCircle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';

interface HomePageProps {
  onNavigate: (tab: string, param?: any) => void;
  onSelectProduct: (product: Product) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onSelectProduct }) => {
  const { banners, categories, products } = useStore();
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [activeShowcaseIndex, setActiveShowcaseIndex] = useState(0);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');

  const productList = Array.isArray(products) ? products : [];
  const activeProducts = productList
    .filter((p) => p && (p.status === 'active' || !p.status))
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

  // Auto rotate banners
  useEffect(() => {
    if (!banners || banners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveBannerIndex(prev => (prev + 1) % (banners?.length || 1));
    }, 5500);
    return () => clearInterval(timer);
  }, [banners?.length]);

  // Auto rotate live uploaded products in the Hero showcase ("একটা প্রোডাক্ট যাচ্ছে আরেকটা আসছে")
  useEffect(() => {
    if (activeProducts.length <= 1) return;
    const timer = setInterval(() => {
      setActiveShowcaseIndex((prev) => (prev + 1) % activeProducts.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [activeProducts.length]);

  const activeBanners = Array.isArray(banners) ? banners.filter(b => b?.active) : [];
  const currentBanner = activeBanners[activeBannerIndex] || activeBanners[0];
  const showcaseProduct =
    activeProducts.length > 0
      ? activeProducts[activeShowcaseIndex % activeProducts.length]
      : null;

  // Helper to reliably check if a Firestore category is active
  const isCategoryActive = (cat: any): boolean => {
    if (!cat) return false;
    if (typeof cat.active === 'boolean') return cat.active;
    if (typeof cat.isActive === 'boolean') return cat.isActive;
    if (typeof cat.status === 'string') return cat.status.toLowerCase() === 'active';
    if (typeof cat.active === 'string') return cat.active.toLowerCase() === 'true';
    return cat.active !== false && cat.isActive !== false && cat.status !== 'inactive';
  };

  // Only display categories with active status loaded dynamically from Firestore
  const activeCategories = Array.isArray(categories)
    ? categories.filter(isCategoryActive)
    : [];

  const featuredProducts = productList.filter(p => p?.featured && p?.status === 'active');
  const newArrivals = productList.filter(p => p?.newArrival && p?.status === 'active');

  const filteredCatalog = selectedCategoryFilter === 'All'
    ? productList.filter(p => p?.status === 'active')
    : productList.filter(p => {
        if (p?.status !== 'active') return false;
        const targetCat = activeCategories.find(
          c => c.id === selectedCategoryFilter ||
               c.slug === selectedCategoryFilter ||
               c.name.toLowerCase() === selectedCategoryFilter.toLowerCase()
        );
        const prodCat = (p.category || '').toLowerCase().trim();
        const matchesDirect = prodCat === selectedCategoryFilter.toLowerCase().trim();
        const matchesTarget = targetCat && (
          prodCat === targetCat.name.toLowerCase().trim() ||
          (targetCat.slug && prodCat === targetCat.slug.toLowerCase().trim()) ||
          prodCat === targetCat.id.toLowerCase().trim()
        );
        return matchesDirect || Boolean(matchesTarget);
      });

  return (
    <div className="space-y-8 sm:space-y-12 pb-16">
      {/* 1. Hero Feature Banner (Inspired by Clean Minimalism aesthetic) */}
      {currentBanner && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-3">
          <div className="relative overflow-hidden rounded-3xl bg-[#FDF2F8] border border-pink-100 p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xs">
            <div className="flex-1 max-w-xl">
              <span className="text-[10px] uppercase tracking-widest text-[#DB2777] font-extrabold px-2.5 py-1 bg-pink-100/80 rounded-full inline-block mb-3">
                {currentBanner.badge || 'New Season Collection'}
              </span>

              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#111827] tracking-tight leading-tight">
                {currentBanner.title}
              </h2>

              {currentBanner.titleBn && (
                <p className="text-sm font-bengali text-pink-700 font-semibold mt-1">
                  {currentBanner.titleBn}
                </p>
              )}

              <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
                {currentBanner.subtitle}
              </p>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  onClick={() => onNavigate('product-listing', { category: currentBanner.categoryLink })}
                  className="text-xs font-bold bg-black hover:bg-gray-800 text-white px-5 py-2.5 rounded-full shadow-xs transition-transform active:scale-95 flex items-center gap-1.5"
                >
                  <span>{currentBanner.ctaText || 'Shop Now'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onNavigate('offers')}
                  className="text-xs font-bold bg-white hover:bg-gray-50 text-gray-900 border border-gray-200 px-4 py-2.5 rounded-full shadow-xs transition-colors"
                >
                  View Promo Vouchers
                </button>
              </div>
            </div>

            {/* Live Rotating Product Showcase Frame (একটার পর একটা পণ্য স্লাইড হয়) */}
            <div className="relative w-52 h-56 sm:w-64 sm:h-68 rounded-2xl overflow-hidden border-4 border-white shadow-md shrink-0 bg-white group">
              {showcaseProduct ? (
                <div
                  key={showcaseProduct.id}
                  onClick={() => onSelectProduct(showcaseProduct)}
                  className="relative w-full h-full cursor-pointer animate-in fade-in duration-500"
                >
                  <SafeImage
                    src={
                      (Array.isArray(showcaseProduct.images) && showcaseProduct.images[0]) ||
                      (showcaseProduct as any).image ||
                      SAFE_FALLBACK_IMAGE
                    }
                    alt={showcaseProduct.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 pt-8 text-white">
                    <p className="text-[11px] font-bold truncate leading-snug">
                      {showcaseProduct.name}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-xs font-extrabold text-pink-200 tabular-nums">
                        {formatBDT(Number(showcaseProduct.salePrice || showcaseProduct.regularPrice || 0))}
                      </span>
                      <span className="text-[10px] font-bold bg-white text-black px-2 py-0.5 rounded-md">
                        Order now
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <SafeImage
                  src={currentBanner.image || SAFE_FALLBACK_IMAGE}
                  alt={currentBanner.title}
                  className="w-full h-full object-cover"
                />
              )}

              {activeProducts.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveShowcaseIndex(
                        (prev) => (prev - 1 + activeProducts.length) % activeProducts.length
                      );
                    }}
                    aria-label="Previous product"
                    className="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveShowcaseIndex((prev) => (prev + 1) % activeProducts.length);
                    }}
                    aria-label="Next product"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Carousel Dots */}
            {activeProducts.length > 1 ? (
              <div className="hidden md:flex items-center gap-1.5 absolute bottom-3 left-6">
                {activeProducts.slice(0, 8).map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActiveShowcaseIndex(i)}
                    className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                      activeShowcaseIndex % activeProducts.length === i
                        ? 'w-5 bg-black'
                        : 'w-1.5 bg-gray-300'
                    }`}
                    aria-label={`Product ${i + 1}`}
                  />
                ))}
              </div>
            ) : (
              activeBanners.length > 1 && (
                <div className="absolute bottom-3 left-6 flex items-center gap-1.5">
                  {activeBanners.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveBannerIndex(i)}
                      className={`h-1.5 rounded-full transition-all duration-200 ${
                        activeBannerIndex === i ? 'w-5 bg-black' : 'w-1.5 bg-gray-300'
                      }`}
                      aria-label={`Slide ${i + 1}`}
                    />
                  ))}
                </div>
              )
            )}
          </div>
        </section>
      )}

      {/* 2. Clean Category Pills Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs uppercase tracking-widest font-extrabold text-gray-400">
            Browse by Category
          </h3>
          <button
            onClick={() => onNavigate('categories')}
            className="text-xs font-bold text-black hover:underline"
          >
            All Categories →
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => setSelectedCategoryFilter('All')}
            className={`text-xs px-4 py-1.5 rounded-full whitespace-nowrap font-bold transition-all ${
              selectedCategoryFilter === 'All'
                ? 'bg-black text-white shadow-xs'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All
          </button>
          {activeCategories.map((cat) => {
            const isSelected =
              selectedCategoryFilter === cat.name ||
              selectedCategoryFilter === cat.slug ||
              selectedCategoryFilter === cat.id;

            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategoryFilter(cat.name)}
                className={`text-xs px-4 py-1.5 rounded-full whitespace-nowrap font-medium transition-all ${
                  isSelected
                    ? 'bg-black text-white font-bold shadow-xs'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Picks */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111827] tracking-tight">
              Featured Picks
            </h2>
            <p className="text-xs text-gray-500">Handcrafted Jamdani, Kundan jewellery & designer pieces</p>
          </div>
          <button
            onClick={() => onNavigate('product-listing')}
            className="text-xs font-bold text-gray-900 hover:text-black flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {featuredProducts.slice(0, 8).map(prod => (
            <ProductCard key={prod.id} product={prod} onSelect={onSelectProduct} />
          ))}
        </div>
      </section>

      {/* 4. Filtered Selection or New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111827] tracking-tight">
              {selectedCategoryFilter === 'All' ? 'New Arrivals' : selectedCategoryFilter}
            </h2>
            <p className="text-xs text-gray-500">Fresh additions to our Bangladesh boutique</p>
          </div>
          <button
            onClick={() => {
              if (selectedCategoryFilter === 'All') {
                onNavigate('new-arrivals');
              } else {
                const targetCat = activeCategories.find(
                  c => c.id === selectedCategoryFilter ||
                       c.slug === selectedCategoryFilter ||
                       c.name.toLowerCase() === selectedCategoryFilter.toLowerCase()
                );
                onNavigate('product-listing', {
                  category: targetCat ? targetCat.name : selectedCategoryFilter,
                  slug: targetCat?.slug,
                  id: targetCat?.id,
                });
              }
            }}
            className="text-xs font-bold text-gray-900 hover:text-black flex items-center gap-1"
          >
            <span>Explore</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {filteredCatalog.length === 0 && selectedCategoryFilter !== 'All' ? (
          <div className="bg-gray-50 rounded-2xl border border-gray-100 p-8 text-center">
            <p className="text-xs sm:text-sm font-semibold text-gray-700">No products available in &quot;{selectedCategoryFilter}&quot; yet.</p>
            <p className="text-xs text-gray-400 mt-1">Check back soon for new arrivals!</p>
            <button
              onClick={() => setSelectedCategoryFilter('All')}
              className="mt-3 text-xs font-bold bg-black text-white px-4 py-1.5 rounded-full"
            >
              View All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {(selectedCategoryFilter === 'All' ? newArrivals : filteredCatalog).slice(0, 8).map(prod => (
              <ProductCard key={prod.id} product={prod} onSelect={onSelectProduct} />
            ))}
          </div>
        )}
      </section>

      {/* 5. Minimalist Service Assurances */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-8 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
              <CheckCircle className="w-5 h-5 text-black" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-gray-900">Guaranteed Authenticity</h4>
              <p className="text-[11px] text-gray-500">Handpicked Bangladeshi artisan fashion</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5 text-black" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-gray-900">Cash on Delivery</h4>
              <p className="text-[11px] text-gray-500">Nationwide home delivery across Bangladesh</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-black" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-gray-900">7 Days Easy Return</h4>
              <p className="text-[11px] text-gray-500">Fast exchange and hassle-free support</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
