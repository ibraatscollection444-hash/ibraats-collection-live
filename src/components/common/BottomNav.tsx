import React from 'react';
import { Home, LayoutGrid, MessageCircle, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

interface BottomNavProps {
  currentTab: string;
  onNavigate: (tab: string, param?: any) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onNavigate }) => {
  const { cartItemCount, isAdmin } = useStore();

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'categories', label: 'Categories', icon: LayoutGrid },
    {
      id: 'inbox',
      label: 'ইনবক্স',
      icon: MessageCircle,
      badge: null as number | null,
    },
    {
      id: 'cart',
      label: 'Bag',
      icon: ShoppingBag,
      badge: cartItemCount > 0 ? cartItemCount : null,
    },
    {
      id: isAdmin ? 'admin-dashboard' : 'account',
      label: isAdmin ? 'Admin' : 'Account',
      icon: User,
    },
  ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-100 shadow-lg px-2 pb-safe">
      <div className="grid grid-cols-5 h-14 items-center">
        {navItems.map(item => {
          const Icon = item.icon;
          const isAccountTab =
            item.id === 'account' &&
            (currentTab === 'account' ||
              currentTab === 'login' ||
              currentTab === 'my-account' ||
              currentTab === 'my-orders' ||
              currentTab === 'saved-addresses' ||
              currentTab === 'order-details');
          const isActive =
            currentTab === item.id ||
            (item.id === 'categories' && currentTab === 'product-listing') ||
            Boolean(isAccountTab);

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`relative flex flex-col items-center justify-center h-full py-1 transition-colors select-none ${
                isActive ? 'text-black font-bold' : 'text-gray-400 hover:text-gray-700'
              }`}
            >
              <div className="relative">
                <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
                {item.badge !== null && item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2 bg-black text-white text-[8px] font-bold h-3.5 min-w-3.5 px-1 rounded-full flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[9px] mt-0.5 tracking-tight truncate max-w-[50px]">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
