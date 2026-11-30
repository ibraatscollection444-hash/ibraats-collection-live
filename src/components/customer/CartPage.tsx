import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatBDT } from '../../utils/formatters';
import {
  Trash2,
  ArrowRight,
  ShoppingBag,
  Tag,
  Truck,
  CheckCircle2,
  X,
} from 'lucide-react';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';

interface CartPageProps {
  onNavigate: (tab: string, param?: any) => void;
}

export const CartPage: React.FC<CartPageProps> = ({ onNavigate }) => {
  const {
    cart,
    cartTotal,
    cartItemCount,
    updateCartQuantity,
    removeFromCart,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    settings,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [shippingLocation, setShippingLocation] = useState<'inside-dhaka' | 'outside-dhaka'>('inside-dhaka');

  const shippingFee =
    cartTotal >= (settings.freeShippingThreshold || 3000)
      ? 0
      : shippingLocation === 'inside-dhaka'
      ? settings.deliveryChargeInsideDhaka
      : settings.deliveryChargeOutsideDhaka;

  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const grandTotal = Math.max(0, cartTotal - discountAmount + shippingFee);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (couponInput.trim()) {
      applyCoupon(couponInput.trim());
      setCouponInput('');
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto text-gray-400">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-extrabold text-[#111827]">Your Shopping Bag is Empty</h2>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Explore our new arrivals and signature collection of sarees, cosmetics, and jewellery.
        </p>
        <button
          onClick={() => onNavigate('home')}
          className="px-6 py-2.5 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-full shadow-xs transition-transform active:scale-95"
        >
          Explore Collection
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Title */}
      <div className="border-b border-gray-100 pb-3">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
          Shopping Bag ({cartItemCount})
        </h1>
        <p className="text-xs text-gray-500">Review your chosen items before proceeding to checkout</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left: Cart Items List */}
        <div className="lg:col-span-2 space-y-3">
          {cart.map((item, idx) => {
            const itemProd = item.product || {
              id: item.productId || item.id,
              name: item.name,
              category: (item as any).category || 'Collection',
              images: [item.image].filter(Boolean),
              salePrice: item.price,
            };
            const itemImg = itemProd.images?.[0] || item.image || 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80';
            const itemName = itemProd.name || item.name;
            const itemCategory = itemProd.category || (item as any).category || 'Collection';
            const itemPrice = itemProd.salePrice || item.price || 0;
            const itemKey = item.id || `${item.productId || idx}-${item.selectedSize || ''}-${item.selectedColor || ''}`;

            return (
              <div
                key={itemKey}
                className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs flex gap-4 items-center"
              >
                {/* Image */}
                <div className="w-20 h-24 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
                  <SafeImage
                    src={itemImg || SAFE_FALLBACK_IMAGE}
                    alt={itemName}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Product Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-gray-400">
                        {itemCategory}
                      </span>
                      <h3 className="text-xs sm:text-sm font-semibold text-gray-900 line-clamp-1">
                        {itemName}
                      </h3>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id || item.productId || itemProd.id)}
                      className="text-gray-400 hover:text-red-600 p-1 transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Variants if any */}
                  {(item.selectedSize || item.selectedColor) && (
                    <div className="flex gap-2 text-[11px] text-gray-500 mt-1">
                      {item.selectedSize && <span>Size: <strong className="text-gray-700">{item.selectedSize}</strong></span>}
                      {item.selectedColor && <span>Color: <strong className="text-gray-700">{item.selectedColor}</strong></span>}
                    </div>
                  )}

                  {/* Quantity and Line Total */}
                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-50">
                    <div className="flex items-center border border-gray-200 rounded-full bg-white p-0.5">
                      <button
                        onClick={() => updateCartQuantity(item.id || item.productId, item.quantity - 1)}
                        className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-gray-100 text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="w-7 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        onClick={() => updateCartQuantity(item.id || item.productId, item.quantity + 1)}
                        className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-gray-100 text-xs font-bold"
                      >
                        +
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="text-xs sm:text-sm font-bold text-gray-900">
                        {formatBDT(itemPrice * item.quantity)}
                      </span>
                      {item.quantity > 1 && (
                        <p className="text-[10px] text-gray-400">
                          {formatBDT(itemPrice)} each
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Order Summary */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs space-y-5">
          <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3">
            Order Summary
          </h2>

          {/* Delivery Region Choice */}
          <div>
            <label className="text-xs font-bold text-gray-700 block mb-2">
              Shipping Destination
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShippingLocation('inside-dhaka')}
                className={`py-2 px-3 rounded-xl border text-left font-medium transition-all ${
                  shippingLocation === 'inside-dhaka'
                    ? 'border-black bg-black text-white font-bold'
                    : 'border-gray-200 text-gray-700 hover:border-gray-300'
                }`}
              >
                <div className="text-[11px]">Inside Dhaka</div>
                <div className="text-[10px] opacity-80">৳60</div>
              </button>

              <button
                type="button"
                onClick={() => setShippingLocation('outside-dhaka')}
                className={`py-2 px-3 rounded-xl border text-left font-medium transition-all ${
                  shippingLocation === 'outside-dhaka'
                    ? 'border-black bg-black text-white font-bold'
                    : 'border-gray-200 text-gray-700 hover:border-gray-300'
                }`}
              >
                <div className="text-[11px]">Outside Dhaka</div>
                <div className="text-[10px] opacity-80">৳120</div>
              </button>
            </div>
          </div>

          {/* Coupon Code Input */}
          <div className="pt-2 border-t border-gray-100">
            {appliedCoupon ? (
              <div className="flex items-center justify-between p-2.5 bg-pink-50 border border-pink-100 rounded-xl text-xs text-pink-700">
                <div className="flex items-center gap-1.5 font-bold">
                  <Tag className="w-3.5 h-3.5" />
                  <span>Coupon {appliedCoupon.code} applied!</span>
                </div>
                <button
                  onClick={removeCoupon}
                  className="text-gray-400 hover:text-black p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Coupon code (e.g. IBRAAT10)"
                  value={couponInput}
                  onChange={e => setCouponInput(e.target.value.toUpperCase())}
                  className="flex-1 bg-gray-50 text-xs px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-black uppercase font-mono"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-black text-white text-xs font-bold rounded-xl hover:bg-gray-800"
                >
                  Apply
                </button>
              </form>
            )}
          </div>

          {/* Pricing breakdown */}
          <div className="space-y-2 text-xs text-gray-600 border-t border-gray-100 pt-3">
            <div className="flex justify-between">
              <span>Bag Subtotal</span>
              <span className="font-semibold text-gray-900">{formatBDT(cartTotal)}</span>
            </div>

            {appliedCoupon && (
              <div className="flex justify-between text-pink-600 font-medium">
                <span>Discount ({appliedCoupon.code})</span>
                <span>-{formatBDT(discountAmount)}</span>
              </div>
            )}

            <div className="flex justify-between">
              <span>Estimated Delivery</span>
              <span className="font-semibold text-gray-900">
                {shippingFee === 0 ? <span className="text-emerald-600 font-bold">FREE</span> : formatBDT(shippingFee)}
              </span>
            </div>

            {cartTotal >= 3000 && (
              <p className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Free Shipping qualified (Order &gt; ৳3,000)
              </p>
            )}

            <div className="border-t border-gray-100 pt-3 flex justify-between text-sm font-extrabold text-[#111827]">
              <span>Grand Total</span>
              <span className="text-base">{formatBDT(grandTotal)}</span>
            </div>
          </div>

          {/* Checkout CTA */}
          <button
            onClick={() => onNavigate('checkout')}
            className="w-full py-3 bg-black hover:bg-gray-800 active:scale-98 text-white font-bold rounded-full text-xs sm:text-sm shadow-xs flex items-center justify-center gap-2 transition-all"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
