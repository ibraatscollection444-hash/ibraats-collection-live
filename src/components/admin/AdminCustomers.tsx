import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatBDT } from '../../utils/formatters';
import { Users, Search, Mail, Phone, ShoppingBag, ShieldCheck } from 'lucide-react';

interface AdminCustomersProps {
  onCheckCustomer?: (phone: string) => void;
}

export const AdminCustomers: React.FC<AdminCustomersProps> = ({ onCheckCustomer }) => {
  const { orders } = useStore();
  const [search, setSearch] = useState('');

  // Extract unique customers from orders
  const customerMap = new Map<string, {
    name: string;
    email: string;
    phone: string;
    totalOrders: number;
    totalSpent: number;
    lastOrderDate: string;
    city: string;
  }>();

  orders.forEach(o => {
    const key = o.phone || o.customerName;
    if (customerMap.has(key)) {
      const existing = customerMap.get(key)!;
      existing.totalOrders += 1;
      existing.totalSpent += o.totalAmount;
      existing.lastOrderDate = o.createdAt;
    } else {
      customerMap.set(key, {
        name: o.customerName,
        email: '',
        phone: o.phone,
        totalOrders: 1,
        totalSpent: o.totalAmount,
        lastOrderDate: o.createdAt,
        city: o.city,
      });
    }
  });

  const customerList = Array.from(customerMap.values()).filter(c => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (c?.name || '').toLowerCase().includes(q) ||
      (c?.email || '').toLowerCase().includes(q) ||
      (c?.phone || '').includes(q) ||
      (c?.city || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
            Customer Directory ({customerList.length})
          </h1>
          <p className="text-xs text-gray-500">
            Registered shoppers, order frequencies, and lifetime value across Bangladesh
          </p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search by name, phone or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-gray-50 text-xs rounded-full pl-9 pr-4 py-2 border border-gray-200 focus:outline-none focus:border-black"
          />
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 text-[11px] bg-gray-50/50">
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Phone</th>
                <th className="py-3 px-4 font-medium">City</th>
                <th className="py-3 px-4 font-medium">Total Orders</th>
                <th className="py-3 px-4 font-medium">Lifetime Spend</th>
                <th className="py-3 px-4 font-medium">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {customerList.map((cust, idx) => (
                <tr key={idx} className="hover:bg-gray-50/50">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xs uppercase">
                        {cust.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{cust.name}</p>
                        <p className="text-[10px] text-gray-400">{cust.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-gray-700">{cust.phone}</td>
                  <td className="py-3.5 px-4 text-gray-700">{cust.city}</td>
                  <td className="py-3.5 px-4">
                    <span className="bg-gray-100 px-2 py-0.5 rounded-full font-bold text-[11px]">
                      {cust.totalOrders} orders
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-extrabold text-gray-900">
                    {formatBDT(cust.totalSpent)}
                  </td>
                  <td className="py-3.5 px-4 text-gray-500 text-[11px]">
                    {new Date(cust.lastOrderDate).toLocaleDateString()}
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
