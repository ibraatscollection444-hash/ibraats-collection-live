import React from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../common/ProductCard';
import { Product } from '../../types';
import { Heart, ArrowRight } from 'lucide-react';

interface WishlistPageProps {
  onNavigate: (tab: string, param?: any) => void;
  onSelectProduct: (product: Product) => void;
}

export const WishlistPage: React.FC<WishlistPageProps> = ({
  onNavigate,
  onSelectProduct,
}) => {
  const { wishlist, products } = useStore();

  if (!wishlist || wishlist.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto text-gray-400">
          <Heart className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-extrabold text-[#111827]">Your Wishlist is Empty</h2>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Save your favorite traditional sarees, accessories, and beauty products to buy later.
        </p>
        <button
          onClick={() => onNavigate('home')}
          className="px-6 py-2.5 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-full shadow-xs transition-transform active:scale-95"
        >
          Explore Trending Items
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
            My Wishlist ({wishlist.length})
          </h1>
          <p className="text-xs text-gray-500">Items you have bookmarked for later</p>
        </div>
        <button
          onClick={() => onNavigate('product-listing')}
          className="text-xs font-bold text-gray-900 hover:text-black flex items-center gap-1"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {wishlist.map((item, idx) => {
          const matchedProduct = products.find((p) => p.id === item.productId);
          const productToRender: Product = matchedProduct || {
            id: item.productId || `wishlist-${idx}`,
            name: item.name || 'Product',
            description: '',
            brand: "Ibraat's Collection",
            category: item.category || 'Collection',
            regularPrice: item.regularPrice || item.price || 0,
            salePrice: item.price || 0,
            stockQuantity: item.inStock !== false ? 10 : 0,
            sku: `IC-${item.productId || idx}`,
            images: [item.image || 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80'],
            sizes: ['Free Size'],
            colors: ['Standard'],
            weight: '500g',
            status: 'active',
            featured: false,
            newArrival: false,
            discountPercentage:
              (item.regularPrice || 0) > (item.price || 0)
                ? Math.round((((item.regularPrice || 0) - (item.price || 0)) / (item.regularPrice || 1)) * 100)
                : 0,
            rating: item.rating || 5.0,
            reviewCount: 0,
            createdAt: new Date().toISOString(),
          };

          return (
            <ProductCard
              key={productToRender.id}
              product={productToRender}
              onSelect={onSelectProduct}
            />
          );
        })}
      </div>
    </div>
  );
};
