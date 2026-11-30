import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Order, OrderStatus, PaymentStatus } from '../../types';
import { formatBDT } from '../../utils/formatters';
import { Search, Eye, X, Check, Copy, AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';

interface AdminOrdersProps {
  onCheckCustomer?: (phone: string) => void;
}

export const AdminOrders: React.FC<AdminOrdersProps> = ({ onCheckCustomer }) => {
  const { orders, updateOrderStatus, updateOrderPayment, verifyManualPayment, showToast } = useStore();

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredOrders = orders.filter(o => {
    if (filterStatus !== 'all') {
      if (filterStatus === 'verification') {
        if (o.paymentStatus !== 'PAYMENT_VERIFICATION_REQUIRED') return false;
      } else if ((o?.orderStatus || '').toLowerCase() !== filterStatus.toLowerCase()) {
        return false;
      }
    }
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (o?.orderNumber || '').toLowerCase().includes(q) ||
      (o?.customerName || '').toLowerCase().includes(q) ||
      (o?.phone || '').includes(q) ||
      (o?.city || '').toLowerCase().includes(q) ||
      Boolean(o?.transactionReference && (o.transactionReference || '').toLowerCase().includes(q))
    );
  });

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'Delivered':
        return <span className="bg-emerald-50 text-emerald-600 px-2.5 py-0.5 rounded-full text-[10px] font-bold">Delivered</span>;
      case 'Processing':
      case 'Confirmed':
      case 'Packed':
        return <span className="bg-blue-50 text-blue-600 px-2.5 py-0.5 rounded-full text-[10px] font-bold">{status}</span>;
      case 'Shipped':
        return <span className="bg-purple-50 text-purple-600 px-2.5 py-0.5 rounded-full text-[10px] font-bold">Shipped</span>;
      case 'Cancelled':
      case 'Returned':
        return <span className="bg-red-50 text-red-600 px-2.5 py-0.5 rounded-full text-[10px] font-bold">{status}</span>;
      default:
        return <span className="bg-amber-50 text-amber-600 px-2.5 py-0.5 rounded-full text-[10px] font-bold">Pending</span>;
    }
  };

  const getPaymentStatusBadge = (status: PaymentStatus) => {
    switch (status) {
      case 'PAID':
      case 'Paid':
        return <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full text-[9.5px] font-bold">PAID</span>;
      case 'PAYMENT_VERIFICATION_REQUIRED':
        return <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[9.5px] font-bold animate-pulse">VERIFY REQ</span>;
      case 'PAYMENT_FAILED':
      case 'Failed':
        return <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded-full text-[9.5px] font-bold">FAILED</span>;
      case 'PAYMENT_CANCELLED':
        return <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full text-[9.5px] font-bold">CANCELLED</span>;
      default:
        return <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-[9.5px] font-bold">PENDING</span>;
    }
  };

  const handleCopy = (text: string, id: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      showToast('Copied to clipboard', 'info');
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
            Customer Orders ({orders.length})
          </h1>
          <p className="text-xs text-gray-500">
            Fulfill orders, dispatch couriers, and verify manual or online payment status
          </p>
        </div>
      </div>

      {/* Filters and search */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-72">
          <input
            type="text"
            placeholder="Search by Order #, phone, TrxID..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-gray-50 text-xs rounded-full pl-9 pr-4 py-2 border border-gray-200 focus:outline-none focus:border-black"
          />
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0 text-xs">
          {['all', 'verification', 'Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].map(st => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1 rounded-full whitespace-nowrap font-medium transition-colors uppercase text-[10px] ${
                filterStatus === st
                  ? 'bg-black text-white font-bold'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {st === 'verification' ? 'Pending Verification' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 text-[11px] bg-gray-50/50">
                <th className="py-3 px-4 font-medium">Order ID</th>
                <th className="py-3 px-4 font-medium">Customer Details</th>
                <th className="py-3 px-4 font-medium">Address & City</th>
                <th className="py-3 px-4 font-medium">Items</th>
                <th className="py-3 px-4 font-medium">Amount</th>
                <th className="py-3 px-4 font-medium">Payment & Ref</th>
                <th className="py-3 px-4 font-medium">Order Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredOrders.map(order => (
                <tr key={order.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-gray-900">
                    #{order.orderNumber}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-gray-900">{order.customerName}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[10px] text-gray-500 font-mono">{order.phone}</span>
                      {onCheckCustomer && order.phone && (
                        <button
                          type="button"
                          onClick={() => onCheckCustomer(order.phone)}
                          className="px-1.5 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[9px] font-bold flex items-center gap-0.5 transition-colors cursor-pointer"
                          title="Check Steadfast and customer order history for this phone"
                        >
                          <ShieldCheck className="w-2.5 h-2.5 text-blue-600" />
                          <span>Check</span>
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-600">
                    <p className="line-clamp-1">{order.deliveryAddress}</p>
                    <p className="text-[10px] text-gray-400">{order.area}, {order.city}</p>
                  </td>
                  <td className="py-3 px-4 text-gray-700">
                    {order.products?.length || 1} items ({order.products?.reduce((s, i) => s + i.quantity, 0) || order.quantity || 1} pcs)
                  </td>
                  <td className="py-3 px-4 font-black text-gray-900">
                    {formatBDT(order.totalAmount)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
                          {order.paymentMethod}
                        </span>
                        {getPaymentStatusBadge(order.paymentStatus)}
                      </div>
                      {order.transactionReference && (
                        <span className="font-mono text-[10px] text-gray-500 block">
                          Ref: {order.transactionReference}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {getStatusBadge(order.orderStatus)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <select
                        value={order.orderStatus}
                        onChange={e => {
                          updateOrderStatus(order.id, e.target.value as OrderStatus);
                          showToast(`Order #${order.orderNumber} updated to ${e.target.value}`, 'success');
                        }}
                        className="bg-gray-50 text-[11px] font-medium border border-gray-200 rounded-lg px-2 py-1 focus:outline-none"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Processing">Processing</option>
                        <option value="Packed">Packed</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>

                      <button
                        onClick={() => setViewingOrder(order)}
                        className="p-1 rounded-lg hover:bg-gray-100 text-gray-600"
                        title="View Full Order"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-bold text-sm text-gray-900">
                  Order Details #{viewingOrder.orderNumber}
                </h3>
                <p className="text-[11px] text-gray-400">
                  Placed on {new Date(viewingOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setViewingOrder(null)}
                className="p-1 rounded-full text-gray-400 hover:text-black"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Customer & Address */}
              <div className="p-3 bg-gray-50 rounded-xl space-y-1">
                <p className="font-bold text-gray-900">Customer & Shipping Information</p>
                <p>{viewingOrder.customerName} ({viewingOrder.phone})</p>
                <p>{viewingOrder.deliveryAddress}</p>
                <p>{viewingOrder.area || viewingOrder.thana}, {viewingOrder.district || viewingOrder.city}{viewingOrder.postalCode ? ` - ${viewingOrder.postalCode}` : ''}{viewingOrder.division ? ` (${viewingOrder.division} Division)` : ''}</p>
                <p>Tracking Code: <strong className="font-mono">{viewingOrder.trackingCode}</strong></p>
                {viewingOrder.notes && (
                  <p className="text-gray-500 italic mt-1">Customer Note: {viewingOrder.notes}</p>
                )}
              </div>

              {/* Payment Info Card with Quick Verification */}
              <div className="p-3.5 bg-gray-50 rounded-xl space-y-2.5 border border-gray-200/80">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Payment Details
                  </span>
                  {getPaymentStatusBadge(viewingOrder.paymentStatus)}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-gray-400 block">Method:</span>
                    <strong className="text-gray-900">{viewingOrder.paymentMethod}</strong>
                  </div>
                  {viewingOrder.paymentGatewayValId && (
                    <div>
                      <span className="text-gray-400 block">Gateway Val ID:</span>
                      <strong className="font-mono text-gray-900">{viewingOrder.paymentGatewayValId}</strong>
                    </div>
                  )}
                  {viewingOrder.transactionReference && (
                    <div className="col-span-2 flex items-center justify-between bg-white p-2 rounded-lg border border-gray-200">
                      <div>
                        <span className="text-gray-400 text-[10px] block">Customer TrxID / Ref:</span>
                        <span className="font-mono font-bold text-gray-900">{viewingOrder.transactionReference}</span>
                      </div>
                      <button
                        onClick={() => handleCopy(viewingOrder.transactionReference || '', viewingOrder.id)}
                        className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-gray-700 text-[10px] font-bold flex items-center gap-1"
                      >
                        {copiedId === viewingOrder.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>Copy</span>
                      </button>
                    </div>
                  )}
                  {viewingOrder.manualPaymentDetails?.senderNumber && (
                    <div>
                      <span className="text-gray-400 block">Sender Number:</span>
                      <strong className="font-mono text-gray-900">{viewingOrder.manualPaymentDetails.senderNumber}</strong>
                    </div>
                  )}
                  {viewingOrder.manualPaymentDetails?.bankName && (
                    <div>
                      <span className="text-gray-400 block">Sender Bank / Depositor:</span>
                      <strong className="text-gray-900">{viewingOrder.manualPaymentDetails.bankName}</strong>
                    </div>
                  )}
                </div>

                {/* Verification CTA if verification is required */}
                {viewingOrder.paymentStatus === 'PAYMENT_VERIFICATION_REQUIRED' && (
                  <div className="pt-2 border-t border-gray-200 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-amber-800 font-medium">Verify customer payment:</span>
                    <div className="flex gap-1.5">
                      <button
                        onClick={async () => {
                          await verifyManualPayment(viewingOrder.id, true);
                          setViewingOrder(prev => prev ? { ...prev, paymentStatus: 'PAID', orderStatus: 'Confirmed' } : null);
                        }}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
                      >
                        Approve (PAID)
                      </button>
                      <button
                        onClick={async () => {
                          const reason = prompt('Enter rejection reason:') || 'Payment not found in statement';
                          await verifyManualPayment(viewingOrder.id, false, reason);
                          setViewingOrder(prev => prev ? { ...prev, paymentStatus: 'PAYMENT_FAILED' } : null);
                        }}
                        className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-xs font-bold transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Order Items */}
              <div>
                <p className="font-bold text-gray-900 mb-2">Order Items</p>
                <div className="divide-y divide-gray-100">
                  {viewingOrder.products?.map((it, idx) => (
                    <div key={idx} className="py-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <SafeImage src={it.image || SAFE_FALLBACK_IMAGE} alt="" className="w-9 h-11 object-cover rounded-lg bg-gray-100" />
                        <div>
                          <p className="font-medium text-gray-900">{it.name}</p>
                          <p className="text-[10px] text-gray-400">Qty: {it.quantity} × {formatBDT(it.price)}</p>
                        </div>
                      </div>
                      <span className="font-bold text-gray-900">
                        {formatBDT(it.price * it.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="border-t border-gray-100 pt-2 space-y-1 text-gray-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatBDT(viewingOrder.subtotal)}</span>
                </div>
                {viewingOrder.discount > 0 && (
                  <div className="flex justify-between text-pink-600">
                    <span>Discount</span>
                    <span>-{formatBDT(viewingOrder.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Charge</span>
                  <span>{formatBDT(viewingOrder.deliveryCharge)}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-gray-900 pt-1 border-t border-gray-100">
                  <span>Total</span>
                  <span>{formatBDT(viewingOrder.totalAmount)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-gray-100">
              <button
                onClick={() => setViewingOrder(null)}
                className="px-4 py-2 bg-black text-white text-xs font-bold rounded-full"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
