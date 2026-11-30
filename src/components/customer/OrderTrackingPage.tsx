import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Order } from '../../types';
import { Search, AlertCircle, Phone } from 'lucide-react';

interface OrderTrackingPageProps {
  initialOrderNumber?: string;
  onNavigate: (tab: string, param?: any) => void;
}

export const OrderTrackingPage: React.FC<OrderTrackingPageProps> = ({
  initialOrderNumber = '',
  onNavigate,
}) => {
  const { orders } = useStore();
  const [searchCode, setSearchCode] = useState(initialOrderNumber);
  const [searchedOrder, setSearchedOrder] = useState<Order | null>(() => {
    if (!initialOrderNumber) return null;
    return (
      orders.find(
        o =>
          o.orderNumber.toLowerCase() === initialOrderNumber.toLowerCase() ||
          o.trackingCode?.toLowerCase() === initialOrderNumber.toLowerCase()
      ) || null
    );
  });
  const [hasSearched, setHasSearched] = useState(Boolean(initialOrderNumber));

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchCode.trim()) return;

    const query = searchCode.trim().toLowerCase();
    const found = orders.find(
      o =>
        o.orderNumber.toLowerCase() === query ||
        o.trackingCode?.toLowerCase() === query
    );
    setSearchedOrder(found || null);
    setHasSearched(true);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Title & Input */}
      <div className="text-center space-y-2">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
          Track Your Delivery
        </h1>
        <p className="text-xs text-gray-500">
          Enter your Order Number (e.g. IC-2025-8941) or Courier Tracking Code
        </p>

        <form onSubmit={handleSearch} className="max-w-md mx-auto pt-3 flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="e.g. IC-2025-8941 or TRK-BD-8941"
              value={searchCode}
              onChange={e => setSearchCode(e.target.value)}
              className="w-full bg-white text-xs px-4 py-3 rounded-full border border-gray-200 focus:outline-none focus:border-black shadow-xs font-mono uppercase"
            />
            <Search className="w-4 h-4 text-gray-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <button
            type="submit"
            className="px-5 py-3 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-full shadow-xs transition-colors"
          >
            Track
          </button>
        </form>
      </div>

      {/* Result Section */}
      {hasSearched && (
        <>
          {searchedOrder ? (
            <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase">Live Tracking Status</span>
                  <h2 className="text-base font-bold text-gray-900">
                    Order #{searchedOrder.orderNumber}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-black text-white text-xs font-bold rounded-full uppercase tracking-wider">
                    {searchedOrder.orderStatus}
                  </span>
                </div>
              </div>

              {/* Courier badge */}
              <div className="bg-gray-50 p-4 rounded-2xl flex items-center justify-between text-xs">
                <div>
                  <p className="text-gray-500">Payment & Logistics</p>
                  <p className="font-bold text-gray-900">{searchedOrder.paymentMethod}</p>
                </div>
                {searchedOrder.trackingCode && (
                  <div className="text-right">
                    <p className="text-gray-500">Tracking Code</p>
                    <p className="font-mono font-bold text-gray-900">{searchedOrder.trackingCode}</p>
                  </div>
                )}
              </div>

              {/* Timeline checkpoints */}
              <div className="space-y-4 pt-2">
                <p className="text-xs font-bold text-gray-900">Delivery Milestones</p>

                <div className="relative pl-6 space-y-6 border-l-2 border-black">
                  <div className="relative">
                    <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-black ring-4 ring-white" />
                    <p className="text-xs font-bold text-gray-900">Order Placed & Confirmed</p>
                    <p className="text-[11px] text-gray-500">
                      Destination: {searchedOrder.area}, {searchedOrder.city}
                    </p>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-black ring-4 ring-white" />
                    <p className="text-xs font-bold text-gray-900">Packed at Dhaka Warehouse</p>
                    <p className="text-[11px] text-gray-500">
                      Carefully packed with Ibraat&apos;s Collection protective packaging
                    </p>
                  </div>

                  <div className="relative">
                    <div
                      className={`absolute -left-[31px] top-0 w-4 h-4 rounded-full ring-4 ring-white ${
                        searchedOrder.orderStatus === 'Shipped' || searchedOrder.orderStatus === 'Delivered'
                          ? 'bg-black'
                          : 'bg-gray-300'
                      }`}
                    />
                    <p className="text-xs font-bold text-gray-900">Handed to Courier Partner</p>
                    <p className="text-[11px] text-gray-500">
                      In transit with delivery rider
                    </p>
                  </div>

                  <div className="relative">
                    <div
                      className={`absolute -left-[31px] top-0 w-4 h-4 rounded-full ring-4 ring-white ${
                        searchedOrder.orderStatus === 'Delivered' ? 'bg-black' : 'bg-gray-300'
                      }`}
                    />
                    <p className="text-xs font-bold text-gray-900">Delivered to Doorstep</p>
                    <p className="text-[11px] text-gray-500">
                      Recipient receives parcel
                    </p>
                  </div>
                </div>
              </div>

              {/* Need Help Support Contact */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs">
                <span className="text-gray-500">Having delivery delay or issue?</span>
                <button
                  onClick={() => onNavigate('contact-us')}
                  className="font-bold text-black hover:underline flex items-center gap-1"
                >
                  <Phone className="w-3 h-3" /> Contact Support
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-gray-400 mx-auto" />
              <h3 className="text-sm font-bold text-gray-900">Order not found</h3>
              <p className="text-xs text-gray-500">
                Please check your order number or tracking code and try again. Example format: <strong>IC-2025-8941</strong>
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};
