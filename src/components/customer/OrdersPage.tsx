import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatBDT } from '../../utils/formatters';
import { Order, OrderStatus } from '../../types';
import { Package, ChevronRight, Truck, Clock, XCircle, AlertCircle, X } from 'lucide-react';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';
import { getOrderCancellationStatus } from '../../utils/orderCancellation';

interface OrdersPageProps {
  onNavigate: (tab: string, param?: any) => void;
  onSelectOrder: (order: Order) => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({ onNavigate, onSelectOrder }) => {
  const { orders, currentUser, cancelOrder } = useStore();
  const [now, setNow] = useState(Date.now());
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('Changed my mind');
  const [customReason, setCustomReason] = useState('');
  const [isSubmittingCancel, setIsSubmittingCancel] = useState(false);

  // Keep countdown in sync every second
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const userOrders = currentUser
    ? orders.filter(o => o.customerId === currentUser.id || o.phone === currentUser.phoneNumber)
    : orders;

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'Delivered':
        return <span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full text-[10px] font-bold">Delivered</span>;
      case 'Processing':
      case 'Confirmed':
      case 'Packed':
        return <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full text-[10px] font-bold">{status}</span>;
      case 'Shipped':
        return <span className="bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full text-[10px] font-bold">Shipped</span>;
      case 'Cancelled':
      case 'Returned':
        return <span className="bg-red-50 text-red-600 px-2 py-0.5 rounded-full text-[10px] font-bold">{status}</span>;
      default:
        return <span className="bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full text-[10px] font-bold">Pending</span>;
    }
  };

  const handleConfirmCancellation = async () => {
    if (!orderToCancel) return;
    setIsSubmittingCancel(true);

    const finalReason = cancelReason === 'Other' && customReason.trim()
      ? customReason.trim()
      : cancelReason;

    try {
      await cancelOrder(orderToCancel.id, finalReason);
      setOrderToCancel(null);
      setCustomReason('');
    } finally {
      setIsSubmittingCancel(false);
    }
  };

  if (userOrders.length === 0) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <Package className="w-12 h-12 text-gray-400 mx-auto" />
        <h2 className="text-lg font-bold text-gray-900">No orders found</h2>
        <p className="text-xs text-gray-500">You haven&apos;t placed any orders with Ibraat&apos;s Collection yet.</p>
        <button
          onClick={() => onNavigate('home')}
          className="px-5 py-2 bg-black text-white text-xs font-bold rounded-full cursor-pointer hover:bg-gray-800 transition-colors"
        >
          Start Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="border-b border-gray-100 pb-3">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
          My Orders ({userOrders.length})
        </h1>
        <p className="text-xs text-gray-500">
          Track, manage, and view purchases (Orders can be cancelled within 30 minutes of placement)
        </p>
      </div>

      <div className="space-y-4">
        {userOrders.map(order => {
          const cancelStatus = getOrderCancellationStatus(order, now);

          return (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs space-y-4"
            >
              {/* Order Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-50 pb-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-gray-900">#{order.orderNumber}</span>
                  <span className="text-gray-400">•</span>
                  <span className="text-gray-500">
                    {new Date(order.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(order.orderStatus)}
                </div>
              </div>

              {/* Order Items preview */}
              <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
                {order.products?.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 shrink-0 bg-gray-50 p-1.5 rounded-xl">
                    <SafeImage
                      src={item.image || SAFE_FALLBACK_IMAGE}
                      alt=""
                      className="w-12 h-14 object-cover rounded-lg bg-gray-200"
                    />
                    <div className="text-xs max-w-[140px]">
                      <p className="font-medium text-gray-900 truncate">{item.name}</p>
                      <p className="text-[10px] text-gray-400">Qty: {item.quantity}</p>
                      <p className="font-bold text-gray-900 text-[11px]">{formatBDT(item.price)}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Footer & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-50 text-xs">
                <div>
                  <span className="text-gray-500">Total Amount: </span>
                  <span className="font-extrabold text-gray-900 text-sm">{formatBDT(order.totalAmount)}</span>
                  <span className="text-[10px] text-gray-400 ml-1.5">({order.paymentMethod})</span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Cancellation actions strictly governed by 30-minute window */}
                  {order.orderStatus === 'Cancelled' ? (
                    <span className="text-[11px] font-bold text-red-600 bg-red-50 border border-red-100 px-3 py-1.5 rounded-full">
                      Cancelled
                    </span>
                  ) : cancelStatus.canCancel ? (
                    <button
                      type="button"
                      onClick={() => setOrderToCancel(order)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-full font-bold transition-colors cursor-pointer text-xs"
                      title="Cancel this order within the 30-minute window"
                    >
                      <XCircle className="w-3.5 h-3.5 text-red-600" />
                      <span>Cancel Order ({cancelStatus.minutesRemaining}m {cancelStatus.secondsRemaining}s left)</span>
                    </button>
                  ) : cancelStatus.isExpired && !cancelStatus.isTerminal ? (
                    <span
                      className="flex items-center gap-1 text-[11px] text-gray-500 bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-full"
                      title="Orders can only be cancelled within 30 minutes of creation"
                    >
                      <Clock className="w-3 h-3 text-gray-400" />
                      <span>Cancellation time has expired.</span>
                    </span>
                  ) : null}

                  <button
                    onClick={() => onNavigate('order-tracking', order.orderNumber)}
                    className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 hover:border-black rounded-full font-semibold text-gray-800 transition-colors cursor-pointer"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Track</span>
                  </button>
                  <button
                    onClick={() => onSelectOrder(order)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-black text-white hover:bg-gray-800 rounded-full font-bold transition-colors cursor-pointer"
                  >
                    <span>Details</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Cancel Order Confirmation Modal */}
      {orderToCancel && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
                  <XCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-gray-900 text-base">
                    Cancel Order #{orderToCancel.orderNumber}?
                  </h3>
                  <p className="text-xs text-gray-500">
                    30-Minute cancellation window is active
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOrderToCancel(null)}
                className="p-1 text-gray-400 hover:text-black rounded-full hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Important Notice</p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Are you sure you want to cancel this order? This action will mark your order as Cancelled and restore product inventory.
                </p>
              </div>
            </div>

            {/* Reason selector */}
            <div className="space-y-2 text-xs">
              <label className="font-bold text-gray-900 block">
                Reason for Cancellation (Optional)
              </label>
              <div className="space-y-1.5">
                {[
                  'Changed my mind',
                  'Ordered wrong size or color',
                  'Need to change delivery address',
                  'Want to reorder with a voucher discount',
                  'Other',
                ].map(r => (
                  <label
                    key={r}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                      cancelReason === r ? 'border-black bg-gray-50 font-medium' : 'border-gray-200 hover:bg-gray-50/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="cancel_reason"
                      checked={cancelReason === r}
                      onChange={() => setCancelReason(r)}
                      className="accent-black"
                    />
                    <span>{r}</span>
                  </label>
                ))}
              </div>

              {cancelReason === 'Other' && (
                <textarea
                  value={customReason}
                  onChange={e => setCustomReason(e.target.value)}
                  placeholder="Please tell us why you are cancelling..."
                  className="w-full text-xs p-3 border border-gray-200 rounded-xl focus:outline-none focus:border-black mt-2"
                  rows={2}
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setOrderToCancel(null)}
                disabled={isSubmittingCancel}
                className="px-4 py-2 text-xs font-bold text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={handleConfirmCancellation}
                disabled={isSubmittingCancel}
                className="px-5 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-full shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSubmittingCancel ? (
                  <>
                    <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Yes, Cancel Order</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
