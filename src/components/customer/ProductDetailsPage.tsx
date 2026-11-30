import React, { useState } from 'react';
import { Product } from '../../types';
import { useStore } from '../../context/StoreContext';
import { formatBDT } from '../../utils/formatters';
import {
  Heart,
  Star,
  ShoppingBag,
  Truck,
  ShieldCheck,
  RotateCcw,
  Check,
  ChevronLeft,
  Share2,
  Tag,
  Package,
} from 'lucide-react';
import { ProductCard } from '../common/ProductCard';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';

interface ProductDetailsPageProps {
  product: Product;
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onNavigate: (tab: string, param?: any) => void;
}

export const ProductDetailsPage: React.FC<ProductDetailsPageProps> = ({
  product,
  onBack,
  onSelectProduct,
  onNavigate,
}) => {
  const { addToCart, isInWishlist, toggleWishlist, getProductReviews, addReview, products, showToast } = useStore();

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(product?.sizes?.[0] || '');
  const [selectedColor, setSelectedColor] = useState<string>(product?.colors?.[0] || '');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'specifications' | 'reviews'>('description');

  // Review form
  const [userRating, setUserRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-gray-900">Product not found</h2>
        <p className="text-sm text-gray-500">The product you are looking for is unavailable or has been moved.</p>
        <button
          onClick={onBack}
          className="px-6 py-2.5 bg-black text-white text-xs font-bold rounded-full shadow-xs hover:bg-gray-800 transition-colors"
        >
          Browse All Products
        </button>
      </div>
    );
  }

  const wishlisted = isInWishlist(product.id);
  const reviews = getProductReviews(product.id);
  const relatedProducts = products
    .filter(p => p.category === product.category && p.id !== product.id && p.status === 'active')
    .slice(0, 4);

  const handleAddToCart = () => {
    addToCart(product, quantity, selectedSize, selectedColor);
  };

  const handleBuyNow = () => {
    addToCart(product, quantity, selectedSize, selectedColor);
    onNavigate('checkout');
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast('Product link copied to clipboard!', 'info');
    }
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      showToast('Please enter your review feedback', 'warning');
      return;
    }
    addReview(product.id, userRating, reviewComment.trim());
    setReviewComment('');
    setShowReviewForm(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-10">
      {/* Back button & Breadcrumb */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-gray-700 hover:text-black font-semibold"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to products</span>
        </button>
        <div className="flex items-center gap-2">
          <span>{product.category}</span>
          <span>/</span>
          <span className="text-gray-900 font-medium truncate max-w-[200px]">{product.name}</span>
        </div>
      </div>

      {/* Main Details Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        {/* Left: Image Gallery */}
        <div className="flex flex-col gap-4">
          {/* Main Large Image */}
          <div className="relative aspect-[4/5] bg-gray-100 rounded-3xl overflow-hidden border border-gray-100 shadow-xs">
            <SafeImage
              src={product.images?.[selectedImageIndex] || product.images?.[0] || (product as any).image || SAFE_FALLBACK_IMAGE}
              alt={product.name}
              className="w-full h-full object-cover object-center"
            />
            {product.discountPercentage > 0 && (
              <span className="absolute top-4 left-4 bg-pink-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-xs">
                -{product.discountPercentage}% OFF
              </span>
            )}
            <button
              onClick={() => toggleWishlist(product)}
              className="absolute top-4 right-4 p-2.5 rounded-full bg-white/90 backdrop-blur-xs text-gray-700 hover:text-pink-600 shadow-sm transition-colors"
            >
              <Heart className={`w-5 h-5 ${wishlisted ? 'fill-pink-600 text-pink-600' : ''}`} />
            </button>
          </div>

          {/* Thumbnails */}
          {Array.isArray(product.images) && product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`w-16 h-20 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                    selectedImageIndex === idx ? 'border-black shadow-xs' : 'border-gray-200 opacity-60'
                  }`}
                >
                  <SafeImage src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Attributes & Actions */}
        <div className="flex flex-col space-y-6">
          {/* Header Info */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs uppercase font-extrabold tracking-wider text-pink-600">
                {product.brand}
              </span>
              <button
                onClick={handleShare}
                className="text-gray-400 hover:text-black p-1.5 rounded-full hover:bg-gray-100"
                title="Share link"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#111827] tracking-tight leading-tight">
              {product.name}
            </h1>

            {/* Rating & SKU */}
            <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
              <div className="flex items-center gap-1 text-gray-900 font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{product.rating}</span>
                <span className="text-gray-400 font-normal">({product.reviewCount} customer reviews)</span>
              </div>
              <span>•</span>
              <span className="font-mono text-gray-400">SKU: {product.sku}</span>
            </div>
          </div>

          {/* Pricing */}
          <div className="flex items-baseline gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
            <span className="text-2xl sm:text-3xl font-extrabold text-black">
              {formatBDT(product.salePrice)}
            </span>
            {product.regularPrice > product.salePrice && (
              <span className="text-sm text-gray-400 line-through">
                {formatBDT(product.regularPrice)}
              </span>
            )}
            {product.discountPercentage > 0 && (
              <span className="text-xs font-bold text-pink-600 bg-pink-100 px-2 py-0.5 rounded-full">
                Save {formatBDT(product.regularPrice - product.salePrice)}
              </span>
            )}
          </div>

          {/* Color Selection */}
          {product.colors && product.colors.length > 0 && (
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="font-bold text-gray-900">Color:</span>
                <span className="text-gray-500">{selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.colors.map(col => (
                  <button
                    key={col}
                    onClick={() => setSelectedColor(col)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      selectedColor === col
                        ? 'bg-black text-white border-black font-bold shadow-xs'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    {col}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selection */}
          {product.sizes && product.sizes.length > 0 && (
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="font-bold text-gray-900">Size:</span>
                <span className="text-gray-500">{selectedSize}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map(sz => (
                  <button
                    key={sz}
                    onClick={() => setSelectedSize(sz)}
                    className={`min-w-10 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                      selectedSize === sz
                        ? 'bg-black text-white border-black font-bold shadow-xs'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity and Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              {/* Quantity selector */}
              <div className="flex items-center border border-gray-200 rounded-full bg-white p-1">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 text-sm font-bold"
                >
                  -
                </button>
                <span className="w-10 text-center text-xs font-bold">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(product.stockQuantity, quantity + 1))}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 text-sm font-bold"
                >
                  +
                </button>
              </div>

              {/* Stock status indicator */}
              <div className="text-xs">
                {product.stockQuantity > 5 ? (
                  <span className="text-emerald-600 font-semibold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> In Stock ({product.stockQuantity} units available)
                  </span>
                ) : product.stockQuantity > 0 ? (
                  <span className="text-orange-600 font-semibold">
                    Low Stock: Only {product.stockQuantity} left!
                  </span>
                ) : (
                  <span className="text-red-600 font-semibold">Out of Stock</span>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleAddToCart}
                disabled={product.stockQuantity === 0}
                className="py-3 px-4 bg-black hover:bg-gray-800 active:scale-95 text-white font-bold rounded-full text-xs sm:text-sm transition-all shadow-xs flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Bag</span>
              </button>

              <button
                onClick={handleBuyNow}
                disabled={product.stockQuantity === 0}
                className="py-3 px-4 bg-pink-600 hover:bg-pink-700 active:scale-95 text-white font-bold rounded-full text-xs sm:text-sm transition-all shadow-xs flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <span>Buy Now</span>
              </button>
            </div>
          </div>

          {/* Delivery & Assurance Pills */}
          <div className="border-t border-gray-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-gray-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-black shrink-0" />
              <span>Inside Dhaka ৳60 | Outside Dhaka ৳120</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-black shrink-0" />
              <span>Cash on Delivery Available</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-black shrink-0" />
              <span>7 Days Return Guarantee</span>
            </div>
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-black shrink-0" />
              <span>Weight: {product.weight || 'Standard'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Description, Specifications, Reviews */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs">
        <div className="flex gap-6 border-b border-gray-100 pb-3">
          <button
            onClick={() => setActiveTab('description')}
            className={`text-xs font-bold uppercase tracking-wider pb-1 transition-colors ${
              activeTab === 'description' ? 'text-black border-b-2 border-black' : 'text-gray-400 hover:text-gray-700'
            }`}
          >
            Description
          </button>
          <button
            onClick={() => setActiveTab('specifications')}
            className={`text-xs font-bold uppercase tracking-wider pb-1 transition-colors ${
              activeTab === 'specifications' ? 'text-black border-b-2 border-black' : 'text-gray-400 hover:text-gray-700'
            }`}
          >
            Details & Specs
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`text-xs font-bold uppercase tracking-wider pb-1 transition-colors ${
              activeTab === 'reviews' ? 'text-black border-b-2 border-black' : 'text-gray-400 hover:text-gray-700'
            }`}
          >
            Reviews ({reviews.length})
          </button>
        </div>

        <div className="pt-6">
          {activeTab === 'description' && (
            <div className="prose prose-sm text-xs sm:text-sm text-gray-700 leading-relaxed max-w-none">
              <p>{product.description}</p>
            </div>
          )}

          {activeTab === 'specifications' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-xl flex justify-between">
                <span className="text-gray-500">Brand</span>
                <span className="font-bold text-gray-900">{product.brand}</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl flex justify-between">
                <span className="text-gray-500">Category</span>
                <span className="font-bold text-gray-900">{product.category}</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl flex justify-between">
                <span className="text-gray-500">SKU Code</span>
                <span className="font-mono font-bold text-gray-900">{product.sku}</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl flex justify-between">
                <span className="text-gray-500">Package Weight</span>
                <span className="font-bold text-gray-900">{product.weight}</span>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900">
                  Customer Ratings ({reviews.length})
                </h3>
                <button
                  onClick={() => setShowReviewForm(!showReviewForm)}
                  className="px-3 py-1.5 bg-black text-white text-xs font-bold rounded-full hover:bg-gray-800"
                >
                  Write a Review
                </button>
              </div>

              {/* Review Write Form */}
              {showReviewForm && (
                <form onSubmit={handleSubmitReview} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-gray-700">Rating:</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          type="button"
                          key={star}
                          onClick={() => setUserRating(star)}
                          className="p-1"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= userRating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-gray-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Share your experience with this product..."
                    value={reviewComment}
                    onChange={e => setReviewComment(e.target.value)}
                    className="w-full text-xs p-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:border-black"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReviewForm(false)}
                      className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs rounded-full font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-black text-white text-xs font-bold rounded-full"
                    >
                      Submit Review
                    </button>
                  </div>
                </form>
              )}

              {/* Reviews List */}
              <div className="divide-y divide-gray-100">
                {reviews.length === 0 ? (
                  <p className="text-xs text-gray-400 py-4">No reviews yet. Be the first to review this product!</p>
                ) : (
                  reviews.map(r => (
                    <div key={r.id} className="py-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900">{r.userName}</span>
                          {r.verifiedPurchase && (
                            <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full font-medium">
                              Verified Purchase
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-gray-400">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3 h-3 ${
                              idx < r.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-gray-600 leading-relaxed">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="space-y-4 pt-4">
          <h2 className="text-lg font-extrabold text-[#111827] tracking-tight">
            You May Also Like
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
            {relatedProducts.map(p => (
              <ProductCard key={p.id} product={p} onSelect={onSelectProduct} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
