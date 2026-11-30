import React, { useState, useEffect } from 'react';
import { Order, OrderStatus } from '../../types';
import { formatBDT } from '../../utils/formatters';
import {
  ChevronLeft,
  Truck,
  MapPin,
  Phone,
  CreditCard,
  Printer,
  CheckCircle2,
  Clock,
  AlertCircle,
  Copy,
  Check,
  XCircle,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';
import { StoreLogo } from '../common/StoreLogo';
import { getOrderCancellationStatus } from '../../utils/orderCancellation';

interface OrderDetailsPageProps {
  order: Order;
  onBack: () => void;
  onTrack: (orderNumber: string) => void;
}

export const OrderDetailsPage: React.FC<OrderDetailsPageProps> = ({ order, onBack, onTrack }) => {
  const { showToast, cancelOrder, orders, settings } = useStore();
  const [retryingPayment, setRetryingPayment] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Changed my mind');
  const [customReason, setCustomReason] = useState('');
  const [isSubmittingCancel, setIsSubmittingCancel] = useState(false);

  // Live real-time tick to update 30-minute cancellation countdown every second
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync with current order in store state (e.g., when status updates to Cancelled)
  const currentOrder = orders.find(o => o.id === order.id) || order;

  const steps: { key: OrderStatus; label: string }[] = [
    { key: 'Pending', label: 'Order Placed' },
    { key: 'Confirmed', label: 'Confirmed' },
    { key: 'Processing', label: 'Processing' },
    { key: 'Shipped', label: 'Handed to Courier' },
    { key: 'Delivered', label: 'Delivered' },
  ];

  const currentStepIndex = (() => {
    switch (currentOrder.orderStatus) {
      case 'Pending': return 0;
      case 'Confirmed': return 1;
      case 'Processing':
      case 'Packed': return 2;
      case 'Shipped': return 3;
      case 'Delivered': return 4;
      default: return 0;
    }
  })();

  const isPaid = currentOrder.paymentStatus === 'PAID' || currentOrder.paymentStatus === 'Paid';
  const isVerificationRequired = currentOrder.paymentStatus === 'PAYMENT_VERIFICATION_REQUIRED';
  const isFailed = currentOrder.paymentStatus === 'PAYMENT_FAILED' || currentOrder.paymentStatus === 'Failed';
  const isPendingOnline = currentOrder.paymentStatus === 'PENDING_PAYMENT';
  const isCod = currentOrder.paymentMethod === 'Cash on Delivery' || currentOrder.paymentMethod === 'cod';
  const isCancelled = currentOrder.orderStatus === 'Cancelled';

  const cancelStatus = getOrderCancellationStatus(currentOrder, now);

  const handleRetryOnlinePayment = async () => {
    setRetryingPayment(true);
    showToast('Redirecting to secure SSLCOMMERZ gateway...', 'info');

    try {
      const res = await fetch('/api/payment/sslcommerz/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: currentOrder.id,
          amount: currentOrder.totalAmount,
          currency: 'BDT',
          customerName: currentOrder.customerName,
          customerPhone: currentOrder.phone,
          address: currentOrder.deliveryAddress,
          city: currentOrder.city,
          postalCode: currentOrder.postalCode || '1200',
        }),
      });

      const data = await res.json();
      if (data.status === 'SUCCESS' && data.gatewayUrl) {
        window.location.href = data.gatewayUrl;
      } else {
        showToast(data.message || 'Payment gateway initiated in sandbox mode.', 'info');
      }
    } catch (err) {
      showToast('Could not initialize gateway session. Please try again.', 'error');
    } finally {
      setRetryingPayment(false);
    }
  };

  const handleCopyTrx = () => {
    if (currentOrder.transactionReference && navigator.clipboard) {
      navigator.clipboard.writeText(currentOrder.transactionReference);
      setCopiedText(true);
      showToast('Transaction Reference copied', 'info');
      setTimeout(() => setCopiedText(false), 2000);
    }
  };

  const handleConfirmCancellation = async () => {
    setIsSubmittingCancel(true);
    const finalReason = cancelReason === 'Other' && customReason.trim()
      ? customReason.trim()
      : cancelReason;

    try {
      await cancelOrder(currentOrder.id, finalReason);
      setShowCancelModal(false);
      setCustomReason('');
    } finally {
      setIsSubmittingCancel(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top action bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-black cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to orders</span>
        </button>

        <div className="flex items-center gap-2">
          {/* Cancel Order Action in Top Bar */}
          {!isCancelled && cancelStatus.canCancel && (
            <button
              onClick={() => setShowCancelModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-full text-xs font-bold transition-colors cursor-pointer"
              title="Cancel within 30 minutes of order placement"
            >
              <XCircle className="w-3.5 h-3.5 text-red-600" />
              <span>Cancel Order ({cancelStatus.minutesRemaining}m {cancelStatus.secondsRemaining}s left)</span>
            </button>
          )}

          {!isCancelled && cancelStatus.isExpired && !cancelStatus.isTerminal && (
            <span
              className="flex items-center gap-1 px-3 py-1.5 bg-gray-50 text-gray-500 border border-gray-200 rounded-full text-xs font-medium"
              title="Orders can only be cancelled within 30 minutes of placement"
            >
              <Clock className="w-3.5 h-3.5 text-gray-400" />
              <span>Cancellation time has expired.</span>
            </span>
          )}

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 hover:bg-gray-50 rounded-full text-xs font-medium text-gray-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Receipt</span>
          </button>
        </div>
      </div>

      {/* Cancelled Banner */}
      {isCancelled && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3 text-red-950 text-xs">
          <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-extrabold text-sm text-red-950">This Order Has Been Cancelled</p>
            <p className="text-red-800 text-[11px]">
              {currentOrder.cancellationReason
                ? `Cancellation Note: ${currentOrder.cancellationReason}`
                : 'This order was cancelled within the allowed 30-minute customer cancellation window.'}
              {currentOrder.cancelledAt && (
                <span> (Cancelled on {new Date(currentOrder.cancelledAt).toLocaleString()})</span>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Payment Status Alert Banner */}
      {!isCancelled && isPaid && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3 text-emerald-900 text-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-extrabold text-sm text-emerald-950">Payment Verified & Settled (PAID)</p>
            <p className="text-emerald-800 text-[11px]">
              Your payment for this order has been verified and confirmed.
              {currentOrder.paymentGatewayValId && (
                <span> Gateway Validation ID: <strong className="font-mono">{currentOrder.paymentGatewayValId}</strong>.</span>
              )}
            </p>
          </div>
        </div>
      )}

      {!isCancelled && isVerificationRequired && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-amber-950 text-xs">
          <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-extrabold text-sm text-amber-950">Manual Payment Verification in Progress</p>
            <p className="text-amber-900 text-[11px] leading-relaxed">
              We have received your transaction reference: <strong className="font-mono bg-white px-1.5 py-0.5 rounded border border-amber-300">{currentOrder.transactionReference}</strong>.
              Our store administration is matching it with our statement. You will receive an SMS/status update once approved.
            </p>
          </div>
        </div>
      )}

      {!isCancelled && (isFailed || isPendingOnline) && !isCod && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-red-950 text-xs">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-sm text-red-950">
                {isFailed ? 'Payment Attempt Failed or Incomplete' : 'Payment Awaiting Completion'}
              </p>
              <p className="text-red-800 text-[11px] mt-0.5">
                {currentOrder.paymentRejectionReason
                  ? `Notice: ${currentOrder.paymentRejectionReason}`
                  : 'You can complete your payment via SSLCOMMERZ gateway using cards or mobile banking.'}
              </p>
            </div>
          </div>

          <button
            onClick={handleRetryOnlinePayment}
            disabled={retryingPayment}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
          >
            {retryingPayment ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Redirecting...</span>
              </>
            ) : (
              <>
                <CreditCard className="w-3.5 h-3.5" />
                <span>Pay Online Now</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Main Order Card */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-6">
        {/* Order Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-5">
          <div className="flex items-start gap-3">
            <StoreLogo size="sm" showText={false} className="mt-0.5" />
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                Order Receipt • {settings.storeName || "Ibraat's Collection"}
              </span>
              <h1 className="text-xl font-extrabold text-[#111827]">
                #{currentOrder.orderNumber}
              </h1>
              <p className="text-xs text-gray-500">
                Placed on {new Date(currentOrder.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <span className={`px-3 py-1 text-xs font-bold rounded-full uppercase tracking-wider ${
              isCancelled ? 'bg-red-600 text-white' : 'bg-black text-white'
            }`}>
              {currentOrder.orderStatus}
            </span>
            <span
              className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase ${
                isCancelled
                  ? 'bg-red-100 text-red-800'
                  : isPaid
                  ? 'bg-emerald-100 text-emerald-800'
                  : isVerificationRequired
                  ? 'bg-amber-100 text-amber-800'
                  : isFailed
                  ? 'bg-red-100 text-red-800'
                  : 'bg-gray-100 text-gray-700'
              }`}
            >
              Payment: {currentOrder.paymentStatus}
            </span>
          </div>
        </div>

        {/* Visual Progress Steps (unless Cancelled) */}
        {!isCancelled ? (
          <div className="py-4 border-b border-gray-100">
            <p className="text-xs font-bold text-gray-900 mb-4">Order Journey</p>
            <div className="flex items-center justify-between relative">
              <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-0.5 bg-gray-100 -z-0" />
              {steps.map((step, idx) => {
                const isPassed = idx <= currentStepIndex;
                const isCurrent = idx === currentStepIndex;

                return (
                  <div key={step.key} className="flex flex-col items-center relative z-10 text-center">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                        isPassed
                          ? 'bg-black text-white'
                          : 'bg-white border-2 border-gray-200 text-gray-400'
                      }`}
                    >
                      {isPassed ? '✓' : idx + 1}
                    </div>
                    <span
                      className={`text-[10px] mt-2 max-w-[65px] leading-tight ${
                        isCurrent ? 'font-bold text-black' : isPassed ? 'text-gray-700' : 'text-gray-400'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-4 bg-red-50/50 rounded-2xl border border-red-100 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-red-900">
              <XCircle className="w-4 h-4 text-red-600" />
              <span className="font-semibold">Order processing stopped. Status is marked as Cancelled.</span>
            </div>
            {currentOrder.cancelledAt && (
              <span className="text-[10px] text-gray-500 font-mono">
                {new Date(currentOrder.cancelledAt).toLocaleTimeString()}
              </span>
            )}
          </div>
        )}

        {/* Shipping & Payment Meta */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-gray-700 border-b border-gray-100 pb-5">
          <div className="space-y-1.5">
            <p className="font-bold text-gray-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> Shipping Address
            </p>
            <p className="font-bold text-gray-900">{currentOrder.customerName}</p>
            <p>{currentOrder.deliveryAddress}</p>
            <p>{currentOrder.area || currentOrder.thana}, {currentOrder.district || currentOrder.city}{currentOrder.postalCode ? ` - ${currentOrder.postalCode}` : ''}</p>
            <p>{currentOrder.division ? `${currentOrder.division} Division, ` : ''}Bangladesh</p>
            <p className="flex items-center gap-1 text-gray-600 mt-1">
              <Phone className="w-3 h-3" /> {currentOrder.phone}
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-gray-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5" /> Payment & Fulfillment
            </p>
            <p>Payment Mode: <strong className="text-gray-900">{currentOrder.paymentMethod}</strong></p>

            {currentOrder.transactionReference && (
              <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-200 text-[11px] flex items-center justify-between">
                <div>
                  <span className="text-gray-500 block text-[10px]">Customer TrxID / Reference</span>
                  <span className="font-mono font-bold text-gray-900">{currentOrder.transactionReference}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyTrx}
                  className="p-1 hover:bg-gray-200 rounded text-gray-600"
                >
                  {copiedText ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            )}

            {currentOrder.trackingCode && (
              <p>Tracking Code: <strong className="font-mono text-gray-900">{currentOrder.trackingCode}</strong></p>
            )}

            <div className="pt-2 flex items-center gap-2 flex-wrap">
              {!isCancelled && (
                <button
                  onClick={() => onTrack(currentOrder.orderNumber)}
                  className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Track Live Delivery</span>
                </button>
              )}

              {!isCancelled && cancelStatus.canCancel && (
                <button
                  type="button"
                  onClick={() => setShowCancelModal(true)}
                  className="px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5 text-red-600" />
                  <span>Cancel Order ({cancelStatus.minutesRemaining}m {cancelStatus.secondsRemaining}s left)</span>
                </button>
              )}

              {!isCancelled && cancelStatus.isExpired && !cancelStatus.isTerminal && (
                <span className="text-[11px] text-gray-500 bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-xl flex items-center gap-1">
                  <Clock className="w-3 h-3 text-gray-400" />
                  <span>Cancellation time has expired.</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="space-y-3">
          <p className="text-xs font-bold text-gray-900">Purchased Items</p>
          <div className="divide-y divide-gray-100 text-xs">
            {currentOrder.products?.map((item, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={item.image || SAFE_FALLBACK_IMAGE}
                    alt=""
                    className="w-12 h-14 object-cover rounded-xl bg-gray-100 shrink-0 border border-gray-100"
                  />
                  <div>
                    <p className="font-semibold text-gray-900">{item.name}</p>
                    {(item.size || item.color) && (
                      <p className="text-[11px] text-gray-500">
                        {item.size && `Size: ${item.size}`}
                        {item.size && item.color && ' | '}
                        {item.color && `Color: ${item.color}`}
                      </p>
                    )}
                    <p className="text-gray-400 text-[10px]">
                      {formatBDT(item.price)} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-gray-900">
                  {formatBDT(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Totals Breakdown */}
        <div className="border-t border-gray-100 pt-4 space-y-2 text-xs text-gray-600 max-w-xs ml-auto">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="font-semibold text-gray-900">{formatBDT(currentOrder.subtotal)}</span>
          </div>
          {currentOrder.discount > 0 && (
            <div className="flex justify-between text-pink-600">
              <span>Discount</span>
              <span>-{formatBDT(currentOrder.discount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Delivery Charge</span>
            <span className="font-semibold text-gray-900">
              {currentOrder.deliveryCharge === 0 ? 'FREE' : formatBDT(currentOrder.deliveryCharge)}
            </span>
          </div>
          <div className="border-t border-gray-100 pt-2 flex justify-between text-sm font-extrabold text-[#111827]">
            <span>Total Amount</span>
            <span>{formatBDT(currentOrder.totalAmount)}</span>
          </div>
        </div>

        {/* Timeline Log */}
        {currentOrder.timeline && currentOrder.timeline.length > 0 && (
          <div className="border-t border-gray-100 pt-5 space-y-3">
            <p className="text-xs font-bold text-gray-900">Activity History</p>
            <div className="space-y-2 text-xs">
              {currentOrder.timeline.map((entry, i) => (
                <div key={i} className="flex items-start gap-2.5 text-gray-600">
                  <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                    entry.status === 'Cancelled' ? 'bg-red-500' : 'bg-gray-400'
                  }`} />
                  <div className="flex-1">
                    <p className={`font-medium ${entry.status === 'Cancelled' ? 'text-red-600' : 'text-gray-900'}`}>
                      {entry.description}
                    </p>
                    <span className="text-[10px] text-gray-400">{entry.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Cancel Order Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
                  <XCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-gray-900 text-base">
                    Cancel Order #{currentOrder.orderNumber}?
                  </h3>
                  <p className="text-xs text-gray-500">
                    Remaining time: {cancelStatus.minutesRemaining}m {cancelStatus.secondsRemaining}s
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCancelModal(false)}
                className="p-1 text-gray-400 hover:text-black rounded-full hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Cancellation Policy</p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Customers may cancel within 30 minutes of order creation. Once cancelled, this order status will update to Cancelled and product quantities will be restocked.
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <label className="font-bold text-gray-900 block">
                Please select a reason:
              </label>
              <div className="space-y-1.5">
                {[
                  'Changed my mind',
                  'Ordered wrong size or color',
                  'Need to change delivery address',
                  'Found alternative / better deal',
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
                      name="cancel_details_reason"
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
                  placeholder="Tell us why you are cancelling..."
                  className="w-full text-xs p-3 border border-gray-200 rounded-xl focus:outline-none focus:border-black mt-2"
                  rows={2}
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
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
