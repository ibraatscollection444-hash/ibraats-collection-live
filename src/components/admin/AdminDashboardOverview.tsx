import React from 'react';
import { useStore } from '../../context/StoreContext';
import { formatBDT } from '../../utils/formatters';
import { Order, OrderStatus } from '../../types';
import {
  TrendingUp,
  Clock,
  AlertTriangle,
  Users,
  ShoppingBag,
  Package,
  Plus,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface AdminDashboardOverviewProps {
  onNavigate: (tab: string) => void;
  onSelectOrder: (order: Order) => void;
}

export const AdminDashboardOverview: React.FC<AdminDashboardOverviewProps> = ({
  onNavigate,
  onSelectOrder,
}) => {
  const { orders, products, updateOrderStatus, stats } = useStore();

  const totalSales = stats.totalSales || orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const pendingOrders = orders.filter(o => o.orderStatus === 'Pending');
  const lowStockProducts = products.filter(p => p.stockQuantity <= 5 && p.status === 'active');
  const deliveredOrders = orders.filter(o => o.orderStatus === 'Delivered');

  const getStatusPill = (status: OrderStatus) => {
    switch (status) {
      case 'Delivered':
        return <span className="bg-green-50 text-green-600 px-2.5 py-0.5 rounded-full text-[10px] font-bold">Delivered</span>;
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
        return <span className="bg-orange-50 text-orange-600 px-2.5 py-0.5 rounded-full text-[10px] font-bold">Pending</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
            Overview Dashboard
          </h1>
          <p className="text-xs text-gray-500">
            Real-time activity and business performance for Ibraat&apos;s Collection (Bangladesh)
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => onNavigate('admin-ai')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold rounded-full shadow-xs transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Control Center</span>
          </button>
          <button
            onClick={() => onNavigate('admin-products')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-full shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* AI Control Center Quick Access Banner */}
      <div className="bg-gradient-to-r from-gray-950 via-purple-950 to-gray-900 rounded-3xl p-4 sm:p-5 text-white flex flex-col sm:flex-row items-center justify-between gap-4 border border-purple-500/20 shadow-md">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300 shrink-0">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-extrabold text-white">
                AI কন্ট্রোল সেন্টার ও স্মার্ট কমান্ড
              </h3>
              <span className="text-[9px] bg-purple-500/30 text-purple-200 border border-purple-400/40 px-2 py-0.2 rounded-full font-bold">
                PRO ACTIVE
              </span>
            </div>
            <p className="text-[11px] text-gray-300 mt-0.5">
              বাংলায় কমান্ড দিয়ে স্টক, দাম, ব্যানার বা ডেলিভারি পরিবর্তন করুন এবং রিয়েল-টাইম সিস্টেম হেলথ নিরীক্ষা চালান।
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigate('admin-ai')}
          className="w-full sm:w-auto px-4 py-2 bg-white text-gray-950 hover:bg-purple-50 text-xs font-bold rounded-full transition-transform active:scale-95 shrink-0 flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-700" />
          <span>কন্ট্রোল সেন্টার খুলুন</span>
          <ArrowRight className="w-3.5 h-3.5 text-gray-500" />
        </button>
      </div>

      {/* 4 Stat Cards from Design HTML */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Sales */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
          <div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
              Total Revenue
            </p>
            <p className="text-xl font-black mt-1 text-gray-900">
              {formatBDT(totalSales)}
            </p>
          </div>
          <div className="mt-4">
            <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 w-[75%] rounded-full" />
            </div>
            <p className="text-[9px] text-gray-400 mt-1.5 flex items-center justify-between">
              <span>{deliveredOrders.length} completed orders</span>
              <span className="text-emerald-600 font-bold">+12% vs last month</span>
            </p>
          </div>
        </div>

        {/* Pending Orders */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
          <div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
              Pending Orders
            </p>
            <p className="text-xl font-black mt-1 text-orange-500">
              {pendingOrders.length}
            </p>
          </div>
          <p className="text-[10px] text-gray-400 mt-4 flex items-center justify-between">
            <span>Awaiting packing & dispatch</span>
            <button
              onClick={() => onNavigate('admin-orders')}
              className="font-bold text-black hover:underline"
            >
              Review →
            </button>
          </p>
        </div>

        {/* Low Stock */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
          <div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
              Low Stock Alert
            </p>
            <p className="text-xl font-black mt-1 text-red-500">
              {lowStockProducts.length.toString().padStart(2, '0')}
            </p>
          </div>
          <p className="text-[10px] text-gray-400 mt-4 flex items-center justify-between">
            <span>{lowStockProducts.length > 0 ? 'Restock needed' : 'All stocks healthy'}</span>
            <button
              onClick={() => onNavigate('admin-inventory')}
              className="font-bold text-red-600 hover:underline"
            >
              Manage →
            </button>
          </p>
        </div>

        {/* Total Customers */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
          <div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
              Total Customers
            </p>
            <p className="text-xl font-black mt-1 text-gray-900">
              {stats.totalCustomers || 1248}
            </p>
          </div>
          <p className="text-[10px] text-gray-400 mt-4 flex items-center justify-between">
            <span>Active users in Bangladesh</span>
            <button
              onClick={() => onNavigate('admin-customers')}
              className="font-bold text-black hover:underline"
            >
              View →
            </button>
          </p>
        </div>
      </div>

      {/* Recent Orders Table from Clean Minimalism Design */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center">
          <div>
            <h3 className="font-bold text-sm text-gray-900">Recent Orders</h3>
            <p className="text-[11px] text-gray-400">Incoming shopping orders across Bangladesh</p>
          </div>
          <button
            onClick={() => onNavigate('admin-orders')}
            className="text-[10px] font-bold border border-gray-200 px-3 py-1 rounded-lg hover:bg-gray-50 transition-colors"
          >
            View All Orders
          </button>
        </div>

        <div className="overflow-x-auto p-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-gray-400 border-b border-gray-100 text-[11px]">
                <th className="pb-3 font-medium">Order ID</th>
                <th className="pb-3 font-medium">Customer</th>
                <th className="pb-3 font-medium">City</th>
                <th className="pb-3 font-medium">Items</th>
                <th className="pb-3 font-medium">Total</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 6).map(order => (
                <tr key={order.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                  <td className="py-3.5 font-mono font-bold text-gray-900">
                    #{order.orderNumber}
                  </td>
                  <td>
                    <p className="font-medium text-gray-900">{order.customerName}</p>
                    <p className="text-[10px] text-gray-400 font-mono">{order.phone}</p>
                  </td>
                  <td className="text-gray-600">
                    {order.city}
                  </td>
                  <td className="text-gray-600">
                    {order.products?.reduce((s, i) => s + i.quantity, 0) || order.quantity || 1} Items
                  </td>
                  <td className="font-bold text-gray-900">
                    {formatBDT(order.totalAmount)}
                  </td>
                  <td>
                    {getStatusPill(order.orderStatus)}
                  </td>
                  <td className="text-right">
                    <select
                      value={order.orderStatus}
                      onChange={e => updateOrderStatus(order.id, e.target.value as OrderStatus)}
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
