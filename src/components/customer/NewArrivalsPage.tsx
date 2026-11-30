import React from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../common/ProductCard';
import { Product } from '../../types';
import { Sparkles } from 'lucide-react';

interface NewArrivalsPageProps {
  onNavigate: (tab: string, param?: any) => void;
  onSelectProduct: (product: Product) => void;
}

export const NewArrivalsPage: React.FC<NewArrivalsPageProps> = ({ onSelectProduct }) => {
  const { products } = useStore();
  const newArrivals = products.filter(p => p.newArrival && p.status === 'active');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="border-b border-gray-100 pb-3">
        <span className="text-[10px] uppercase tracking-widest font-extrabold text-pink-600 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> Latest Season
        </span>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight mt-1">
          New Arrivals
        </h1>
        <p className="text-xs text-gray-500">
          Discover our newest additions of authentic Bangladeshi boutique fashion, makeup and jewellery
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {newArrivals.map(product => (
          <ProductCard key={product.id} product={product} onSelect={onSelectProduct} />
        ))}
      </div>
    </div>
  );
};
