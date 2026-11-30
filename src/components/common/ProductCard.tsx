import React from 'react';
import { Product } from '../../types';
import { formatBDT } from '../../utils/formatters';
import { useStore } from '../../context/StoreContext';
import { Heart, Star, ShoppingBag } from 'lucide-react';
import { SafeImage, SAFE_FALLBACK_IMAGE } from './SafeImage';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect }) => {
  const { isInWishlist, toggleWishlist, addToCart } = useStore();

  if (!product) return null;

  const productId = product.id || (product as any).productId || '';
  const wishlisted = productId ? isInWishlist(productId) : false;
  const salePrice = typeof product.salePrice === 'number' ? product.salePrice : (product as any).price || 0;
  const regularPrice = typeof product.regularPrice === 'number' ? product.regularPrice : salePrice;
  const stockQuantity = typeof product.stockQuantity === 'number' ? product.stockQuantity : 10;
  const images = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : [(product as any).image || (product as any).imageUrl || SAFE_FALLBACK_IMAGE];
  const name = product.name || 'Product';
  const category = product.category || 'Collection';
  const rating = product.rating || 5.0;
  const reviewCount = product.reviewCount || 0;
  const discountPercentage = product.discountPercentage || (regularPrice > salePrice ? Math.round(((regularPrice - salePrice) / regularPrice) * 100) : 0);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1);
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product);
  };

  return (
    <div
      onClick={() => onSelect(product)}
      className="group relative flex flex-col bg-white rounded-2xl border border-gray-100 hover:border-gray-300 shadow-xs hover:shadow-md transition-all duration-300 overflow-hidden cursor-pointer"
    >
      {/* Product Image Area */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-gray-100">
        <SafeImage
          src={images[0] || SAFE_FALLBACK_IMAGE}
          alt={name}
          className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        {/* Minimalist Pill Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
          {product.newArrival && (
            <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-black bg-white/95 backdrop-blur-xs rounded-full shadow-xs">
              NEW
            </span>
          )}
          {discountPercentage > 0 && (
            <span className="px-2 py-0.5 text-[9px] font-bold text-white bg-pink-600 rounded-full shadow-xs">
              -{discountPercentage}%
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={handleToggleWishlist}
          aria-label={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          className={`absolute top-2.5 right-2.5 p-2 rounded-full backdrop-blur-md transition-all duration-200 ${
            wishlisted
              ? 'bg-white text-pink-600 shadow-sm'
              : 'bg-white/80 text-gray-600 hover:text-black hover:bg-white shadow-xs'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-pink-600' : ''}`} />
        </button>

        {/* Low Stock pill */}
        {stockQuantity <= 5 && stockQuantity > 0 && (
          <div className="absolute bottom-2 left-2 right-2 bg-black/80 backdrop-blur-xs text-white text-[10px] font-medium py-1 px-2 rounded-lg text-center">
            Only {stockQuantity} left
          </div>
        )}
        {stockQuantity === 0 && (
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center">
            <span className="bg-white text-black font-bold text-[10px] uppercase tracking-wider px-3 py-1 rounded-full">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-col flex-1 p-3.5">
        <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
          <span className="font-semibold uppercase tracking-wider text-[9px] text-gray-400">
            {category}
          </span>
          <div className="flex items-center gap-1 text-gray-700 font-semibold text-[11px]">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span>{rating}</span>
            <span className="text-gray-400 text-[10px]">({reviewCount})</span>
          </div>
        </div>

        <h3 className="font-medium text-gray-900 text-xs line-clamp-2 leading-snug group-hover:text-black transition-colors mb-2">
          {name}
        </h3>

        {/* Minimalist Price & Quick Add */}
        <div className="mt-auto pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-gray-900">
              {formatBDT(salePrice)}
            </div>
            {regularPrice > salePrice && (
              <div className="text-[10px] text-gray-400 line-through">
                {formatBDT(regularPrice)}
              </div>
            )}
          </div>

          <button
            onClick={handleQuickAdd}
            disabled={stockQuantity === 0}
            className={`p-2 rounded-xl border flex items-center justify-center transition-all ${
              stockQuantity === 0
                ? 'border-gray-200 text-gray-300 cursor-not-allowed'
                : 'border-black text-black hover:bg-black hover:text-white active:scale-95'
            }`}
            title="Quick add to bag"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
