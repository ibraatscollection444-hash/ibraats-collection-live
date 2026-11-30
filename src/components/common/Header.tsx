import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  Search,
  ShoppingBag,
  Heart,
  User as UserIcon,
  Menu,
  X,
  ShieldCheck,
  Phone,
  ChevronRight,
  LogOut,
  Sparkles,
  Radio,
  MessageCircle,
} from 'lucide-react';
import { formatBDT } from '../../utils/formatters';
import { StoreLogo } from './StoreLogo';

interface HeaderProps {
  currentTab: string;
  onNavigate: (tab: string, param?: any) => void;
  isAdminView?: boolean;
  onToggleAdminView?: () => void;
  onOpenAiShopping?: (query?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onNavigate,
  isAdminView = false,
  onToggleAdminView = () => {},
  onOpenAiShopping,
}) => {
  const {
    cartItemCount,
    cartTotal,
    wishlist,
    currentUser,
    isAdmin,
    settings,
    categories,
    logout,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate('search', searchQuery.trim());
      setMobileMenuOpen(false);
    }
  };

  const isCategoryActive = (cat: any): boolean => {
    if (!cat) return false;
    if (typeof cat.active === 'boolean') return cat.active;
    if (typeof cat.isActive === 'boolean') return cat.isActive;
    if (typeof cat.status === 'string') return cat.status.toLowerCase() === 'active';
    if (typeof cat.active === 'string') return cat.active.toLowerCase() === 'true';
    return cat.active !== false && cat.isActive !== false && cat.status !== 'inactive';
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-xs">
      {/* Top Announcement Bar */}
      <div className="bg-[#111827] text-white text-[11px] py-1.5 px-3 sm:px-4 font-medium flex items-center justify-between gap-2">
        <div className="flex-1 text-left truncate text-[10px] sm:text-[11px]">
          <span>{settings.announcementText}</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 text-[10px] shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 text-gray-300">
            <Phone className="w-3 h-3 text-pink-400" />
            <span>Hotline: {settings.phone}</span>
          </div>
          <span className="hidden sm:inline text-gray-600">|</span>
          <button
            type="button"
            onClick={() => {
              if (onToggleAdminView) {
                onToggleAdminView();
              } else {
                onNavigate(isAdminView ? 'home' : (isAdmin ? 'admin-dashboard' : 'admin-login'));
              }
            }}
            className="flex items-center gap-1 bg-white/10 hover:bg-white/20 active:scale-95 text-pink-300 hover:text-white px-2 py-0.5 rounded-full font-semibold transition-all cursor-pointer text-[10px]"
          >
            <ShieldCheck className="w-3 h-3 text-amber-400" />
            <span>{isAdminView ? 'Customer Store' : 'Admin'}</span>
          </button>
        </div>
      </div>

      {/* Main Header Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Mobile Menu Button */}
          <div className="flex items-center lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 text-gray-900 hover:text-black focus:outline-none"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Brand Logo: Always displayed strictly as "Ibraat's Collection" with custom logo support */}
          <StoreLogo
            onClick={() => onNavigate('home')}
            size="md"
            showText={true}
          />

          {/* Desktop Search Bar with AI Shopping Assistant */}
          <div className="hidden md:flex flex-1 max-w-md mx-6">
            <form onSubmit={handleSearchSubmit} className="relative w-full flex items-center">
              <input
                type="text"
                placeholder="পণ্য খুঁজুন বা AI সহকারীকে জিজ্ঞাসা করুন..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-[#F3F4F6] hover:bg-gray-100 focus:bg-white text-gray-900 text-xs rounded-full pl-9 pr-24 py-2 border border-transparent focus:border-black focus:outline-none transition-all shadow-2xs"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />

              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {searchQuery ? (
                  <button
                    type="submit"
                    className="bg-black text-white text-[10px] px-2.5 py-0.5 rounded-full hover:bg-gray-800 transition-colors"
                  >
                    Search
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onOpenAiShopping ? onOpenAiShopping(searchQuery) : onNavigate('ai-search', searchQuery)}
                  className="flex items-center gap-1 bg-gradient-to-r from-purple-700 via-pink-600 to-rose-600 hover:from-purple-800 hover:to-pink-700 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-2xs transition-transform active:scale-95 cursor-pointer"
                  title="Ask AI Shopping Guide"
                >
                  <Sparkles className="w-3 h-3 text-pink-200" />
                  <span>AI শপিং</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Mobile AI Search Trigger */}
            <button
              onClick={() => onOpenAiShopping ? onOpenAiShopping() : onNavigate('ai-search')}
              className="p-1.5 bg-gradient-to-r from-purple-100 to-pink-100 text-pink-700 rounded-full md:hidden flex items-center justify-center border border-pink-200 active:scale-95"
              title="AI Shopping Assistant"
            >
              <Sparkles className="w-4 h-4 text-pink-600" />
            </button>

            {/* Mobile Search Icon */}
            <button
              onClick={() => onNavigate('search')}
              className="p-2 text-gray-700 hover:text-black md:hidden"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Unified Customer Inbox Trigger */}
            <button
              onClick={() => onNavigate('inbox')}
              className={`relative p-2 transition-colors flex items-center justify-center rounded-full ${
                currentTab === 'inbox'
                  ? 'bg-black text-white'
                  : 'text-gray-700 hover:text-black hover:bg-gray-100'
              }`}
              aria-label="Inbox"
              title="মেসেজ ও ইনবক্স (App + WhatsApp + Messenger)"
            >
              <MessageCircle className="w-4 h-4" />
            </button>

            {/* Wishlist */}
            <button
              onClick={() => onNavigate('wishlist')}
              className="relative p-2 text-gray-700 hover:text-black transition-colors hidden sm:flex items-center justify-center rounded-full hover:bg-gray-100"
              aria-label="Wishlist"
            >
              <Heart className="w-4 h-4" />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-1 bg-black text-white text-[8px] font-bold w-3.5 h-3.5 rounded-full flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </button>

            {/* Shopping Cart Button */}
            <button
              onClick={() => onNavigate('cart')}
              className="relative flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-900 transition-colors"
              aria-label="Cart"
            >
              <div className="relative">
                <ShoppingBag className="w-4 h-4" />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-black text-white text-[8px] font-bold w-3.5 h-3.5 rounded-full flex items-center justify-center">
                    {cartItemCount}
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-gray-900 hidden sm:inline">
                {formatBDT(cartTotal)}
              </span>
            </button>

            {/* Account / Admin Button */}
            <div className="relative">
              {currentUser ? (
                <button
                  onClick={() => onNavigate(isAdmin ? 'admin-dashboard' : 'account')}
                  className="flex items-center gap-2 px-2 py-1 rounded-full border border-gray-200 hover:border-gray-300 text-xs font-medium text-gray-800 transition-colors"
                >
                  <div className="w-6 h-6 rounded-full bg-black text-white flex items-center justify-center text-[10px] font-bold uppercase">
                    {currentUser.displayName.charAt(0)}
                  </div>
                  <span className="hidden xl:inline text-xs font-medium text-gray-900 truncate max-w-[80px]">
                    {currentUser.displayName}
                  </span>
                </button>
              ) : (
                <button
                  onClick={() => onNavigate('login')}
                  className="flex items-center gap-1 px-3 py-1.5 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-full transition-colors"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Category Navigation Menu */}
        <nav className="hidden lg:flex items-center justify-center gap-6 py-2 border-t border-gray-100 text-xs font-medium text-gray-600">
          <button
            onClick={() => onNavigate('home')}
            className={`hover:text-black transition-colors pb-0.5 ${
              currentTab === 'home' ? 'text-black font-bold border-b-2 border-black' : ''
            }`}
          >
            Home
          </button>
          <button
            onClick={() => onNavigate('new-arrivals')}
            className={`hover:text-black transition-colors pb-0.5 ${
              currentTab === 'new-arrivals' ? 'text-black font-bold border-b-2 border-black' : ''
            }`}
          >
            New Arrivals
          </button>
          {categories
            .filter(isCategoryActive)
            .slice(0, 6)
            .map((cat) => (
              <button
                key={cat.id}
                onClick={() => onNavigate('product-listing', { category: cat.name, slug: cat.slug, id: cat.id })}
                className="hover:text-black transition-colors pb-0.5"
              >
                {cat.name}
              </button>
            ))}
          <button
            onClick={() => onNavigate('categories')}
            className="hover:text-black transition-colors pb-0.5"
          >
            All Categories
          </button>
          <button
            onClick={() => onNavigate('offers')}
            className={`hover:text-pink-600 transition-colors pb-0.5 text-pink-600 font-semibold ${
              currentTab === 'offers' ? 'border-b-2 border-pink-600' : ''
            }`}
          >
            Offers & Deals
          </button>
          <button
            onClick={() => onNavigate('live-catalog')}
            className={`hover:text-blue-700 transition-colors pb-0.5 text-blue-600 font-bold flex items-center gap-1 ${
              currentTab === 'live-catalog' ? 'border-b-2 border-blue-600' : ''
            }`}
          >
            <Radio className="w-3 h-3" />
            <span>Live Catalog</span>
          </button>
          <button
            onClick={() => onNavigate('inbox')}
            className={`hover:text-emerald-700 transition-colors pb-0.5 text-emerald-700 font-bold flex items-center gap-1 ${
              currentTab === 'inbox' ? 'border-b-2 border-emerald-700' : ''
            }`}
          >
            <MessageCircle className="w-3 h-3" />
            <span>ইনবক্স</span>
          </button>
          <button
            onClick={() => onNavigate('about-us')}
            className="hover:text-black transition-colors pb-0.5"
          >
            About Us
          </button>
          <button
            onClick={() => onNavigate('contact-us')}
            className="hover:text-black transition-colors pb-0.5"
          >
            Contact
          </button>
        </nav>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="relative w-4/5 max-w-xs bg-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2.5">
                <StoreLogo size="sm" showText={false} />
                <div className="flex flex-col">
                  <span className="font-extrabold text-base text-gray-900 tracking-tight font-serif-luxury">
                    {settings.storeName || "Ibraat's Collection"}
                  </span>
                  <span className="text-[10px] text-gray-500 font-medium">
                    Basumati Bazar, Vatara, Dhaka
                  </span>
                  <span className="text-[10px] text-gray-600 font-mono mt-0.5">
                    📞 {settings.phone}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-200 text-gray-600"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-gray-100">
              <form onSubmit={handleSearchSubmit} className="relative">
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-gray-100 text-gray-900 text-xs rounded-full pl-8 pr-3 py-1.5 border-none focus:outline-none focus:ring-1 focus:ring-black"
                />
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </form>
            </div>

            <div className="flex-1 py-2 divide-y divide-gray-100 text-xs">
              <div className="py-2">
                <button
                  onClick={() => {
                    onNavigate('home');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 font-semibold text-gray-900 hover:bg-gray-50 flex items-center justify-between"
                >
                  <span>Home</span>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                </button>
                <button
                  onClick={() => {
                    onNavigate('new-arrivals');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 font-semibold text-gray-900 hover:bg-gray-50 flex items-center justify-between"
                >
                  <span>New Arrivals</span>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                </button>
                <button
                  onClick={() => {
                    onNavigate('offers');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 font-semibold text-pink-600 hover:bg-pink-50/50 flex items-center justify-between"
                >
                  <span>Offers & Coupons</span>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                </button>
                <button
                  onClick={() => {
                    onNavigate('live-catalog');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 font-bold text-blue-600 hover:bg-blue-50/60 flex items-center justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5" />
                    <span>Live Product Showcase</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-blue-400" />
                </button>
                <button
                  onClick={() => {
                    onNavigate('inbox');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 font-bold text-emerald-700 hover:bg-emerald-50/60 flex items-center justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>মেসেঞ্জার ও ইনবক্স (AI)</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />
                </button>
              </div>

              <div className="py-3 px-4">
                <p className="text-[9px] uppercase tracking-wider font-bold text-gray-400 mb-2">
                  Categories
                </p>
                <div className="flex flex-col gap-1">
                  {categories
                    .filter(isCategoryActive)
                    .map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          onNavigate('product-listing', { category: cat.name, slug: cat.slug, id: cat.id });
                          setMobileMenuOpen(false);
                        }}
                        className="text-left py-1.5 text-gray-700 hover:text-black flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{cat.name}</span>
                          {cat.nameBn && <span className="text-[10px] text-gray-400 font-bengali">({cat.nameBn})</span>}
                        </div>
                        <ChevronRight className="w-3 h-3 text-gray-300" />
                      </button>
                    ))}
                </div>
              </div>

              <div className="p-4 bg-gray-50 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (onToggleAdminView) {
                      onToggleAdminView();
                    } else {
                      onNavigate(isAdminView ? 'home' : (isAdmin ? 'admin-dashboard' : 'admin-login'));
                    }
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 px-3 bg-black hover:bg-gray-800 active:scale-98 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isAdminView ? 'Return to Customer Store' : 'Admin Dashboard & Portal'}</span>
                </button>

                {currentUser ? (
                  <button
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-1.5 px-3 border border-gray-200 text-gray-700 hover:bg-gray-100 font-medium rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-3 h-3" />
                    Sign Out ({currentUser.displayName})
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      onNavigate('login');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-2 px-3 bg-black text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <UserIcon className="w-3.5 h-3.5" />
                    Sign In / Register
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
