import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import { formatBDT } from '../../utils/formatters';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';
import { ProductCard } from '../common/ProductCard';
import { StoreLogo } from '../common/StoreLogo';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Share2,
  ShoppingBag,
  Search,
  Sparkles,
  Check,
  Radio,
  Zap,
  Heart,
  MessageCircle,
  Play,
  LayoutGrid,
  Smartphone,
  BadgeCheck,
  Globe,
  X,
} from 'lucide-react';

interface FacebookLiveCatalogPageProps {
  onNavigate: (tab: string, param?: any) => void;
  onSelectProduct: (product: Product) => void;
}

const LiveFeedPostCard: React.FC<{
  product: Product;
  pageTitle: string;
  storeHost: string;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onQuickOrderModal: (product: Product) => void;
  onQuickAddCart: (product: Product) => void;
  onAskInbox: () => void;
  onCopyProductLink: (product: Product) => void;
}> = ({
  product,
  pageTitle,
  storeHost,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onQuickOrderModal,
  onQuickAddCart,
  onAskInbox,
  onCopyProductLink,
}) => {
  const images = useMemo(() => {
    const list = Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : (product as any).image
      ? [(product as any).image]
      : [SAFE_FALLBACK_IMAGE];
    return list.filter(Boolean);
  }, [product]);

  const [activeSlide, setActiveSlide] = useState(0);
  const [expandedDesc, setExpandedDesc] = useState(false);

  const salePrice = Number(product.salePrice ?? product.regularPrice ?? 0);
  const regPrice = Number(product.regularPrice ?? salePrice);
  const discount =
    regPrice > salePrice ? Math.round(((regPrice - salePrice) / regPrice) * 100) : 0;
  const inStock = Number(product.stockQuantity || 0) > 0;
  const hasVideo = Boolean(product.videoUrl && product.videoUrl.trim());

  // Gentle auto-slide when a product has multiple images and no video
  useEffect(() => {
    if (hasVideo || images.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % images.length);
    }, 3600);
    return () => clearInterval(timer);
  }, [hasVideo, images.length]);

  const descText =
    product.description ||
    `${product.name} — প্রিমিয়াম কোয়ালিটি ${product.category || 'কালেকশন'}। সারা বাংলাদেশে দ্রুত ক্যাশ অন ডেলিভারি (COD) সুবিধা।`;

  return (
    <article className="bg-white rounded-2xl border border-gray-200/90 shadow-xs overflow-hidden">
      {/* 1. Facebook / Daraz Live Post Header (Store Profile on top) */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center shrink-0">
            <StoreLogo size="sm" showText={false} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="font-extrabold text-sm text-gray-900 truncate">
                {pageTitle}
              </span>
              <BadgeCheck className="w-4 h-4 text-[#1877F2] shrink-0" />
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-gray-500">
              <span className="font-semibold text-pink-600">লাইভ প্রোডাক্ট</span>
              <span>·</span>
              <span className="truncate">{product.category || 'Collection'}</span>
              <span>·</span>
              <span className="tabular-nums">
                {inStock ? `${product.stockQuantity}টি স্টকে` : 'স্টক শেষ'}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onCopyProductLink(product)}
          className="p-2 rounded-full hover:bg-gray-100 text-gray-500 hover:text-black transition-colors cursor-pointer shrink-0"
          title="পণ্যের লিংক কপি করুন"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* 2. Post Caption (Like Photo 2 top text + See more) */}
      <div className="px-4 pb-3 space-y-1.5 text-xs sm:text-[13px] text-gray-800 font-bengali">
        <p className="font-bold text-gray-900 leading-snug">
          ✨ {product.name} — মাত্র <span className="text-pink-600">{formatBDT(salePrice)}</span>
          {discount > 0 && (
            <span className="ml-1.5 text-[11px] text-emerald-700 font-extrabold">
              ({discount}% ছাড়!)
            </span>
          )}
        </p>

        <p className="text-gray-600 leading-relaxed">
          {expandedDesc || descText.length <= 105
            ? descText
            : `${descText.slice(0, 105)}... `}
          {descText.length > 105 && (
            <button
              type="button"
              onClick={() => setExpandedDesc(!expandedDesc)}
              className="font-bold text-gray-900 hover:underline ml-1 cursor-pointer"
            >
              {expandedDesc ? 'কম দেখুন' : 'আরও দেখুন'}
            </button>
          )}
        </p>

        {(product.colors?.length > 0 || product.sizes?.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-gray-500">
            {product.colors?.length > 0 && (
              <span>রঙ: {product.colors.slice(0, 4).join(', ')}</span>
            )}
            {product.colors?.length > 0 && product.sizes?.length > 0 && <span>·</span>}
            {product.sizes?.length > 0 && (
              <span>সাইজ: {product.sizes.slice(0, 5).join(', ')}</span>
            )}
          </div>
        )}
      </div>

      {/* 3. Center Media Stage (Video Player OR Multi-Image Live Reel with Center Order Overlay like Photo 2!) */}
      <div
        onClick={() => !hasVideo && onSelectProduct(product)}
        className={`relative bg-black aspect-[4/5] sm:aspect-square overflow-hidden ${
          !hasVideo ? 'cursor-pointer group' : ''
        }`}
      >
        {hasVideo ? (
          <video
            src={product.videoUrl}
            poster={images[0]}
            autoPlay
            muted
            loop
            playsInline
            controls
            className="w-full h-full object-contain bg-black"
          />
        ) : (
          <>
            <SafeImage
              src={images[activeSlide] || images[0]}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
            />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/25 to-transparent pointer-events-none" />
          </>
        )}

        {/* Top-left Discount / Live badge */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="bg-rose-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-xs uppercase tracking-wider flex items-center gap-1">
            {hasVideo ? <Play className="w-2.5 h-2.5 fill-current" /> : <Radio className="w-2.5 h-2.5" />}
            <span>{hasVideo ? 'LIVE VIDEO' : 'LIVE'}</span>
          </span>
          {discount > 0 && (
            <span className="bg-black/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-md tabular-nums">
              -{discount}%
            </span>
          )}
        </div>

        {/* Center-bottom floating store order badge (matching Photo 2 center icon + domain!) */}
        {!hasVideo && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickOrderModal(product);
            }}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/65 hover:bg-black/85 backdrop-blur-sm border border-white/25 text-white px-3.5 py-2 rounded-full flex items-center gap-2 shadow-lg cursor-pointer transition-all"
          >
            <span className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center shrink-0">
              <Globe className="w-3.5 h-3.5" />
            </span>
            <span className="text-left leading-tight">
              <span className="block text-[11px] font-extrabold">Order now</span>
              <span className="block text-[10px] text-gray-200">{storeHost}</span>
            </span>
          </button>
        )}

        {/* Multi-image Carousel Controls */}
        {!hasVideo && images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSlide((prev) => (prev - 1 + images.length) % images.length);
              }}
              aria-label="Previous image"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSlide((prev) => (prev + 1) % images.length);
              }}
              aria-label="Next image"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/55 px-2 py-1 rounded-full">
              {images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSlide(i);
                  }}
                  aria-label={`Slide ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === activeSlide ? 'w-4 bg-white' : 'w-1.5 bg-white/45'
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {!inStock && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
            <span className="bg-white text-black text-xs font-extrabold uppercase tracking-wider px-4 py-1.5 rounded-lg">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* 4. Bottom Commerce Strip — EXACTLY matching Photo 2 (Left: Store + Title + Price | Right: Order Now CTA) */}
      <div className="bg-gray-100/90 border-t border-gray-200 px-4 py-3 flex items-center justify-between gap-3">
        <div
          onClick={() => onSelectProduct(product)}
          className="min-w-0 cursor-pointer space-y-0.5"
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 truncate">
            {storeHost}
          </p>
          <h3 className="text-xs sm:text-sm font-extrabold text-gray-900 truncate">
            {product.name}
          </h3>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-sm font-black text-gray-950">
              {formatBDT(salePrice)}
            </span>
            {regPrice > salePrice && (
              <span className="text-[11px] text-gray-400 line-through">
                {formatBDT(regPrice)}
              </span>
            )}
            <span className="text-[10px] text-emerald-700 font-bold">· COD Available</span>
          </div>
        </div>

        <button
          type="button"
          disabled={!inStock}
          onClick={() => onQuickOrderModal(product)}
          className="shrink-0 px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-black disabled:bg-gray-300 disabled:text-gray-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-transform active:scale-95 cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5 text-amber-300" />
          <span>{inStock ? 'Order now' : 'স্টক শেষ'}</span>
        </button>
      </div>

      {/* 5. Social Engagement Footer Bar (Like / Cart / AI Inbox / Share) */}
      <div className="px-3 py-2 border-t border-gray-100 grid grid-cols-4 gap-1 text-[11px] font-bold text-gray-600">
        <button
          type="button"
          onClick={() => onToggleWishlist(product)}
          className={`py-2 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            isWishlisted ? 'text-rose-600' : ''
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
          <span>পছন্দ</span>
        </button>

        <button
          type="button"
          disabled={!inStock}
          onClick={() => onQuickAddCart(product)}
          className="py-2 rounded-lg hover:bg-gray-50 disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>কার্ট</span>
        </button>

        <button
          type="button"
          onClick={onAskInbox}
          className="py-2 rounded-lg hover:bg-gray-50 text-emerald-700 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>ইনবক্স</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="py-2 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>বিস্তারিত</span>
        </button>
      </div>
    </article>
  );
};

export const FacebookLiveCatalogPage: React.FC<FacebookLiveCatalogPageProps> = ({
  onNavigate,
  onSelectProduct,
}) => {
  const {
    products,
    categories,
    settings,
    isInWishlist,
    toggleWishlist,
    buyNow,
    addToCart,
    showToast,
  } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'feed' | 'grid'>('feed');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const carouselRef = useRef<HTMLDivElement>(null);

  // Instant 1-Step Quick Order Drawer / Modal state
  const [quickOrderProduct, setQuickOrderProduct] = useState<Product | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [orderQty, setOrderQty] = useState<number>(1);

  const fbConfig = settings.facebookIntegration;
  const pageTitle = fbConfig?.pageName || settings.storeName || "Ibraat's Collection";
  const pageUrl = fbConfig?.pageUrl || '';

  const effectiveOrigin = useMemo(() => {
    const pub = fbConfig?.publicStoreUrl?.trim().replace(/\/+$/, '');
    if (pub && /^https?:\/\//i.test(pub)) return pub;
    if (typeof window !== 'undefined') return window.location.origin;
    return '';
  }, [fbConfig?.publicStoreUrl]);

  const storeHost = useMemo(() => {
    try {
      const host = new URL(effectiveOrigin).hostname.replace(/^www\./i, '');
      return /^ais-(dev|pre)-/i.test(host) ? "IBRAATSCOLLECTION.COM" : host.toUpperCase();
    } catch {
      return "IBRAATSCOLLECTION.COM";
    }
  }, [effectiveOrigin]);

  const liveCatalogShareUrl = `${effectiveOrigin}/?view=live-catalog`;

  // All active products ordered newest first
  const activeProducts = useMemo(() => {
    return [...products]
      .filter((p) => p && (p.status === 'active' || !p.status))
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [products]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    activeProducts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    categories.forEach((c) => {
      if (c.active !== false && c.name) set.add(c.name);
    });
    return ['All', ...Array.from(set)];
  }, [activeProducts, categories]);

  const filteredProducts = useMemo(() => {
    return activeProducts.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q)
      );
    });
  }, [activeProducts, selectedCategory, searchQuery]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    const el = carouselRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.78));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  const handleCopyLiveLink = async () => {
    try {
      await navigator.clipboard.writeText(liveCatalogShareUrl);
      setCopiedLink(true);
      showToast('লাইভ ক্যাটালগ লিংক কপি হয়েছে!', 'success');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      showToast('লিংক কপি করতে সমস্যা হয়েছে', 'warning');
    }
  };

  const handleCopyProductLink = async (product: Product) => {
    const url = `${effectiveOrigin}/?product=${encodeURIComponent(product.id)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`"${product.name}"-এর সরাসরি অর্ডার লিংক কপি হয়েছে!`, 'success');
    } catch {
      showToast('লিংক কপি করতে সমস্যা হয়েছে', 'warning');
    }
  };

  const openQuickOrderModal = (product: Product) => {
    setQuickOrderProduct(product);
    setSelectedColor(product.colors?.[0] || 'Standard');
    setSelectedSize(product.sizes?.[0] || 'Free Size');
    setOrderQty(1);
  };

  const handleConfirmQuickOrder = () => {
    if (!quickOrderProduct) return;
    buyNow(quickOrderProduct, orderQty, selectedSize, selectedColor);
    setQuickOrderProduct(null);
    onNavigate('checkout');
  };

  const handleQuickAddCart = (product: Product) => {
    if (product.stockQuantity <= 0) return;
    addToCart(product, 1, product.sizes?.[0], product.colors?.[0]);
  };

  return (
    <div className="bg-[#F0F2F5] min-h-screen pb-16">
      {/* 1. Daraz Live / Facebook Page Top Profile Bar */}
      <section className="bg-[#111827] text-white border-b border-gray-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white p-1 border-2 border-rose-500 shrink-0 flex items-center justify-center overflow-hidden">
                <StoreLogo size="md" showText={false} />
              </div>
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h1 className="text-lg sm:text-2xl font-black tracking-tight text-white font-serif-luxury truncate">
                    {pageTitle}
                  </h1>
                  <BadgeCheck className="w-5 h-5 text-[#1877F2] shrink-0" />
                  <span className="bg-rose-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
                    <Radio className="w-3 h-3" />
                    <span>LIVE STORE</span>
                  </span>
                </div>
                <p className="text-xs text-gray-300 font-bengali">
                  একটির পর একটি সব লাইভ পণ্য ({activeProducts.length}টি) স্ক্রল করে দেখুন এবং নিচের <strong>Order now</strong> বাটনে সরাসরি অর্ডার করুন।
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {pageUrl && (
                <a
                  href={pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold transition-colors"
                >
                  <span>Facebook Page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              <button
                type="button"
                onClick={() => onNavigate('inbox')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>মেসেজ করুন</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLiveLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'কপি হয়েছে' : 'লিংক কপি'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-5 space-y-6">
        {/* 2. Quick Horizontal Swipe Reel Bar (Daraz Live Mini Carousel) */}
        {filteredProducts.length > 0 && (
          <section className="bg-white rounded-2xl border border-gray-200/80 p-3.5 sm:p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-rose-600" />
                <h2 className="text-xs sm:text-sm font-extrabold text-gray-900">
                  ডানে-বামে সোয়াইপ করুন ({filteredProducts.length})
                </h2>
              </div>
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollCarousel('left')}
                  aria-label="Scroll left"
                  className="w-7 h-7 rounded-lg border border-gray-200 hover:border-black flex items-center justify-center text-gray-700 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel('right')}
                  aria-label="Scroll right"
                  className="w-7 h-7 rounded-lg border border-gray-200 hover:border-black flex items-center justify-center text-gray-700 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              ref={carouselRef}
              className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1"
              style={{ scrollbarWidth: 'thin' }}
            >
              {filteredProducts.map((p) => {
                const thumb =
                  (Array.isArray(p.images) && p.images[0]) ||
                  (p as any).image ||
                  SAFE_FALLBACK_IMAGE;
                const price = Number(p.salePrice ?? p.regularPrice ?? 0);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => openQuickOrderModal(p)}
                    className="snap-start shrink-0 w-28 sm:w-32 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-200 overflow-hidden text-left cursor-pointer transition-all group"
                  >
                    <div className="relative aspect-square bg-gray-200 overflow-hidden">
                      <SafeImage
                        src={thumb}
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {p.videoUrl && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center">
                          <Play className="w-2.5 h-2.5 fill-current" />
                        </span>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="text-[11px] font-bold text-gray-900 truncate">{p.name}</p>
                      <p className="text-[11px] font-black text-rose-600 tabular-nums mt-0.5">
                        {formatBDT(price)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. Filter, Search & Feed/Grid Switcher */}
        <div className="bg-white rounded-2xl border border-gray-200/80 p-3 sm:p-4 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {availableCategories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111827] text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex-1 md:w-56">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="পণ্য খুঁজুন..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-8 pr-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-black"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="flex items-center bg-gray-100 p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('feed')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                  viewMode === 'feed'
                    ? 'bg-white text-black shadow-2xs'
                    : 'text-gray-600 hover:text-black'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>লাইভ ফিড</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-black shadow-2xs'
                    : 'text-gray-600 hover:text-black'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>গ্রিড</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4. Main Feed / Grid Content */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-2">
            <p className="text-sm font-bold text-gray-900">এই ক্যাটাগরিতে কোন পণ্য পাওয়া যায়নি</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-black text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              সব লাইভ পণ্য দেখুন
            </button>
          </div>
        ) : viewMode === 'feed' ? (
          <div className="max-w-xl mx-auto space-y-5">
            {filteredProducts.map((product) => (
              <LiveFeedPostCard
                key={product.id}
                product={product}
                pageTitle={pageTitle}
                storeHost={storeHost}
                isWishlisted={isInWishlist(product.id)}
                onToggleWishlist={toggleWishlist}
                onSelectProduct={onSelectProduct}
                onQuickOrderModal={openQuickOrderModal}
                onQuickAddCart={handleQuickAddCart}
                onAskInbox={() => onNavigate('inbox')}
                onCopyProductLink={handleCopyProductLink}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onSelect={onSelectProduct} />
            ))}
          </div>
        )}
      </div>

      {/* 5. Instant 1-Step Order Modal (Opened from "Order now" button on any live post!) */}
      {quickOrderProduct && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-200">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <SafeImage
                  src={
                    (Array.isArray(quickOrderProduct.images) && quickOrderProduct.images[0]) ||
                    SAFE_FALLBACK_IMAGE
                  }
                  alt={quickOrderProduct.name}
                  className="w-12 h-14 rounded-xl object-cover bg-gray-100 border border-gray-200 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
                    তাৎক্ষণিক অর্ডার (Instant COD)
                  </p>
                  <h3 className="font-extrabold text-sm text-gray-900 truncate">
                    {quickOrderProduct.name}
                  </h3>
                  <p className="text-sm font-black text-gray-950 tabular-nums">
                    {formatBDT(Number(quickOrderProduct.salePrice || quickOrderProduct.regularPrice || 0))}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickOrderProduct(null)}
                className="p-2 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 text-xs">
              {quickOrderProduct.colors?.length > 0 && (
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-800 block">রঙ নির্বাচন করুন (Color):</label>
                  <div className="flex flex-wrap gap-1.5">
                    {quickOrderProduct.colors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        className={`px-3 py-1.5 rounded-xl font-bold border transition-colors cursor-pointer ${
                          selectedColor === c
                            ? 'bg-black text-white border-black'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-400'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {quickOrderProduct.sizes?.length > 0 && (
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-800 block">সাইজ নির্বাচন করুন (Size):</label>
                  <div className="flex flex-wrap gap-1.5">
                    {quickOrderProduct.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`px-3 py-1.5 rounded-xl font-bold border transition-colors cursor-pointer ${
                          selectedSize === s
                            ? 'bg-black text-white border-black'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-400'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-gray-800">পরিমাণ (Quantity):</span>
                <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOrderQty((q) => Math.max(1, q - 1))}
                    className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 font-bold text-gray-900 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-4 py-1.5 font-extrabold tabular-nums">{orderQty}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setOrderQty((q) =>
                        Math.min(Math.max(1, quickOrderProduct.stockQuantity || 10), q + 1)
                      )
                    }
                    className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 font-bold text-gray-900 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    addToCart(quickOrderProduct, orderQty, selectedSize, selectedColor);
                    setQuickOrderProduct(null);
                  }}
                  className="py-3 px-4 rounded-xl border border-gray-300 hover:border-black text-gray-900 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>কার্টে রাখুন</span>
                </button>
                <button
                  type="button"
                  onClick={handleConfirmQuickOrder}
                  className="py-3 px-4 rounded-xl bg-[#111827] hover:bg-black text-white font-extrabold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-amber-300" />
                  <span>অর্ডার কনফার্ম করুন</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
