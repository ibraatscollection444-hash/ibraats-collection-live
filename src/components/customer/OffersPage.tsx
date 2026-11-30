import React from 'react';
import { useStore } from '../../context/StoreContext';
import { Tag, Copy, Sparkles, Check, Clock, Percent } from 'lucide-react';
import { formatBDT } from '../../utils/formatters';

interface OffersPageProps {
  onNavigate: (tab: string, param?: any) => void;
}

export const OffersPage: React.FC<OffersPageProps> = ({ onNavigate }) => {
  const { coupons, showToast, applyCoupon } = useStore();
  const [copiedCode, setCopiedCode] = React.useState<string | null>(null);

  const handleCopy = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopiedCode(code);
      showToast(`Coupon code ${code} copied!`, 'success');
      setTimeout(() => setCopiedCode(null), 2500);
    }
  };

  const handleApply = (code: string) => {
    applyCoupon(code);
    onNavigate('cart');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Title */}
      <div className="border-b border-gray-100 pb-3">
        <span className="text-[10px] uppercase tracking-widest font-extrabold text-pink-600 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> Promotion Center
        </span>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight mt-1">
          Active Offers & Discount Vouchers
        </h1>
        <p className="text-xs text-gray-500">
          Save on your shopping at Ibraat&apos;s Collection with these exclusive verified codes
        </p>
      </div>

      {/* Free Delivery Banner */}
      <div className="bg-[#FDF2F8] border border-pink-100 rounded-3xl p-5 sm:p-6 flex items-center justify-between gap-4">
        <div>
          <span className="text-[9px] uppercase tracking-wider font-extrabold bg-pink-600 text-white px-2 py-0.5 rounded-full">
            Auto Applied
          </span>
          <h3 className="text-base font-extrabold text-gray-900 mt-2">
            Free Nationwide Delivery on Orders &ge; ৳3,000
          </h3>
          <p className="text-xs text-gray-600 mt-0.5">
            No coupon code required. Automatically deducted during checkout for all Bangladesh districts.
          </p>
        </div>
        <button
          onClick={() => onNavigate('product-listing')}
          className="px-4 py-2 bg-black text-white text-xs font-bold rounded-full hover:bg-gray-800 shrink-0"
        >
          Shop Now
        </button>
      </div>

      {/* Coupons Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {coupons.filter(c => c.active).map(coupon => (
          <div
            key={coupon.id}
            className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-black transition-colors"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="p-2 rounded-xl bg-gray-100 text-black">
                  <Percent className="w-4 h-4" />
                </span>
                <span className="text-[10px] text-gray-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Valid till {new Date(coupon.expiryDate).toLocaleDateString()}
                </span>
              </div>

              <h4 className="text-sm font-extrabold text-gray-900">
                {coupon.discountType === 'percentage'
                  ? `${coupon.discountValue}% OFF`
                  : `৳${coupon.discountValue} FLAT DISCOUNT`}
              </h4>
              <p className="text-xs text-gray-500 mt-1">
                Minimum order amount of {formatBDT(coupon.minOrderAmount)}.
              </p>
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 bg-gray-50 px-3 py-1.5 rounded-xl border border-dashed border-gray-300 font-mono font-bold text-xs text-gray-900">
                <Tag className="w-3 h-3 text-pink-600" />
                <span>{coupon.code}</span>
              </div>

              <div className="flex gap-1.5">
                <button
                  onClick={() => handleCopy(coupon.code)}
                  className="p-2 hover:bg-gray-100 rounded-full text-gray-600"
                  title="Copy code"
                >
                  {copiedCode === coupon.code ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
                <button
                  onClick={() => handleApply(coupon.code)}
                  className="px-3 py-1 bg-black text-white text-xs font-bold rounded-full hover:bg-gray-800"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
