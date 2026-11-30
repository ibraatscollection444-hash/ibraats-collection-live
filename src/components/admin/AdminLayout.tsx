import React, { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useStore } from '../../context/StoreContext';
import { StoreLogo } from '../common/StoreLogo';
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  Users,
  AlertTriangle,
  Tag,
  Image as ImageIcon,
  Star,
  Truck,
  CreditCard,
  Megaphone,
  Settings,
  ShieldCheck,
  Search,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Bell,
  Sparkles,
  Share2,
  MessageSquare,
} from 'lucide-react';

interface AdminLayoutProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
  onReturnToStore: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentTab,
  onNavigate,
  onReturnToStore,
  children,
}) => {
  const { currentUser, orders, products, categories, settings, logout } = useStore();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [inboxUnread, setInboxUnread] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/inbox/threads')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.threads && Array.isArray(data.threads)) {
          const total = data.threads.reduce((sum: number, t: any) => sum + (Number(t.unreadCount) || 0), 0);
          setInboxUnread(total);
        }
      })
      .catch(() => {});

    const unsub = onSnapshot(
      collection(db, 'inbox_threads'),
      (snap) => {
        if (!active) return;
        let total = 0;
        snap.docs.forEach((docSnap) => {
          const data = docSnap.data();
          total += Number(data?.unreadCount) || 0;
        });
        setInboxUnread(total);
      },
      () => {}
    );
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const pendingOrdersCount = orders.filter(o => o.orderStatus === 'Pending' || (o.orderStatus as string) === 'pending').length;
  const lowStockCount = products.filter(p => p.stockQuantity <= 5 && p.status === 'active').length;

  const menuItems = [
    { id: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      id: 'admin-ai',
      label: 'AI Autopilot',
      icon: Sparkles,
      badge: settings.aiAutopilot?.enabled !== false ? 'AUTO' : 'OFF',
      badgeColor:
        settings.aiAutopilot?.enabled !== false
          ? 'bg-emerald-100 text-emerald-700 font-extrabold'
          : 'bg-gray-100 text-gray-500 font-bold',
    },
    {
      id: 'admin-inbox',
      label: 'Inbox',
      icon: MessageSquare,
      badge: inboxUnread > 0 ? inboxUnread : 'WA+FB',
      badgeColor:
        inboxUnread > 0
          ? 'bg-pink-600 text-white font-extrabold'
          : 'bg-blue-100 text-blue-700 font-bold',
    },
    { id: 'admin-products', label: 'Products', icon: Package, badge: products.length },
    {
      id: 'admin-facebook',
      label: 'Facebook Live',
      icon: Share2,
      badge: 'LIVE',
      badgeColor: 'bg-blue-100 text-blue-700 font-extrabold',
    },
    { id: 'admin-categories', label: 'Categories', icon: Layers, badge: categories.length },
    {
      id: 'admin-orders',
      label: 'Orders',
      icon: ShoppingBag,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : null,
      badgeColor: 'bg-orange-100 text-orange-700',
    },
    {
      id: 'admin-checker',
      label: 'Customer Checker',
      icon: ShieldCheck,
      badge: 'Steadfast',
      badgeColor: 'bg-blue-100 text-blue-700 font-extrabold',
    },
    { id: 'admin-customers', label: 'Customers', icon: Users },
    {
      id: 'admin-inventory',
      label: 'Inventory',
      icon: AlertTriangle,
      badge: lowStockCount > 0 ? lowStockCount : null,
      badgeColor: 'bg-red-100 text-red-600',
    },
    { id: 'admin-coupons', label: 'Coupons', icon: Tag },
    { id: 'admin-banners', label: 'Banners', icon: ImageIcon },
    { id: 'admin-reviews', label: 'Reviews', icon: Star },
    { id: 'admin-delivery', label: 'Delivery', icon: Truck },
    { id: 'admin-payments', label: 'Payments', icon: CreditCard },
    { id: 'admin-notifications', label: 'Notifications', icon: Megaphone },
    { id: 'admin-settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col font-sans">
      {/* Admin Topbar */}
      <header className="h-16 bg-white border-b border-gray-100 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="p-1.5 rounded-lg text-gray-700 hover:bg-gray-100 md:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <span className="bg-black text-white px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-widest shrink-0">
              ADMIN
            </span>
            <StoreLogo size="sm" showText={false} />
            <div className="flex flex-col">
              <span className="font-extrabold text-sm sm:text-base text-gray-900 tracking-tight leading-tight font-serif-luxury">
                {settings.storeName || "Ibraat's Collection"}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-gray-400">
                Admin Control Center
              </span>
            </div>
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            onClick={onReturnToStore}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-900 text-xs font-bold rounded-full transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">View Customer Store</span>
          </button>

          <div className="flex items-center gap-2 border-l border-gray-100 pl-3 sm:pl-4">
            <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center text-xs font-bold uppercase">
              {currentUser?.displayName?.charAt(0) || 'A'}
            </div>
            <button
              onClick={async () => {
                await logout();
                onReturnToStore();
              }}
              title="Sign Out"
              className="text-gray-400 hover:text-black p-1.5 rounded-full hover:bg-gray-100 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex w-56 bg-white border-r border-gray-100 p-4 flex-col gap-1 shrink-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-3 py-1.5">
            Store Management
          </p>

          {menuItems.map(item => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition-colors ${
                  isActive
                    ? 'bg-black text-white font-bold shadow-xs'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-black'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== null && item.badge !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                      isActive
                        ? 'bg-white text-black'
                        : item.badgeColor || 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="mt-auto pt-4 border-t border-gray-100">
            <div className="px-3 py-2 bg-gray-50 rounded-xl text-[11px] text-gray-500">
              <p className="font-bold text-gray-900">Bangladesh Store</p>
              <p className="text-[10px] text-gray-400 mt-0.5">Currency: BDT (৳)</p>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-40 md:hidden flex">
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <aside className="relative w-64 bg-white h-full shadow-2xl p-4 flex flex-col gap-1 z-10">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-2">
                <span className="font-bold text-xs text-gray-900">Navigation</span>
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="p-1 rounded-full text-gray-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {menuItems.map(item => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between ${
                      isActive ? 'bg-black text-white font-bold' : 'text-gray-600'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge !== null && item.badge !== undefined && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-800">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </aside>
          </div>
        )}

        {/* Main Admin Content Container */}
        <main className="flex-1 p-4 sm:p-8 overflow-y-auto max-w-7xl">
          {children}
        </main>
      </div>
    </div>
  );
};
