import React from 'react';
import { Phone, Mail, MapPin, Shield, Truck, RefreshCw, Headphones, Heart, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { StoreLogo } from './StoreLogo';

interface FooterProps {
  onNavigate: (tab: string, param?: any) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { settings, categories, isAdmin } = useStore();

  return (
    <footer className="bg-stone-900 text-stone-300 pt-12 pb-20 lg:pb-12 border-t border-stone-800">
      {/* Value Badges Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 border-b border-stone-800">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-stone-200">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-stone-800 rounded-xl text-rose-400">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-white">Fast Nationwide Delivery</h4>
              <p className="text-[11px] text-stone-400">24-48h in Dhaka, 3-5 days all BD</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3 bg-stone-800 rounded-xl text-amber-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-white">Cash on Delivery</h4>
              <p className="text-[11px] text-stone-400">Pay when you receive your parcel</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3 bg-stone-800 rounded-xl text-emerald-400">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-white">7 Days Easy Return</h4>
              <p className="text-[11px] text-stone-400">Hassle-free replacement policy</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3 bg-stone-800 rounded-xl text-sky-400">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-white">Dedicated Support</h4>
              <p className="text-[11px] text-stone-400">Call {settings.phone}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand Info */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <StoreLogo variant="dark" size="lg" />
              <span className="text-xs text-rose-400 font-semibold tracking-wider uppercase font-bengali">
                প্রিমিয়াম ফ্যাশন ও রূপচর্চা
              </span>
            </div>
            <p className="text-xs text-stone-400 leading-relaxed max-w-sm">
              Ibraat&apos;s Collection is Bangladesh&apos;s premier boutique destination for exquisite traditional
              Jamdani sarees, luxury salwar suits, long-wearing cosmetic formulas, handcrafted jewellery,
              and designer bags tailored for elegant women across Bangladesh.
            </p>
            <div className="flex flex-col gap-2 text-xs text-stone-300">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{settings.phone} (10:00 AM - 10:00 PM)</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{settings.email}</span>
              </div>
            </div>
          </div>

          {/* Quick Categories */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Categories
            </h4>
            <ul className="flex flex-col gap-2.5 text-xs">
              {categories.slice(0, 6).map(cat => (
                <li key={cat.id}>
                  <button
                    onClick={() => onNavigate('product-listing', { category: cat.name })}
                    className="hover:text-white transition-colors"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
              <li>
                <button
                  onClick={() => onNavigate('categories')}
                  className="text-rose-400 hover:underline font-medium"
                >
                  View All Categories →
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Customer Support
            </h4>
            <ul className="flex flex-col gap-2.5 text-xs">
              <li>
                <button onClick={() => onNavigate('my-orders')} className="hover:text-white transition-colors">
                  My Orders
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('order-tracking')} className="hover:text-white transition-colors">
                  Track Delivery
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('offers')} className="hover:text-white transition-colors">
                  Vouchers & Offers
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('saved-addresses')} className="hover:text-white transition-colors">
                  Saved Addresses
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('contact-us')} className="hover:text-white transition-colors">
                  Contact Us
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('about-us')} className="hover:text-white transition-colors">
                  About Our Brand
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('live-catalog')} className="hover:text-sky-300 text-sky-400 font-semibold transition-colors">
                  Facebook Live Catalog
                </button>
              </li>
              {settings.facebookIntegration?.pageUrl && (
                <li>
                  <a
                    href={settings.facebookIntegration.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-blue-300 text-blue-400 font-semibold transition-colors"
                  >
                    Visit Our Facebook Page ↗
                  </a>
                </li>
              )}
              <li>
                <button
                  onClick={() => onNavigate(isAdmin ? 'admin-dashboard' : 'admin-login')}
                  className="hover:text-amber-400 text-stone-400 font-medium transition-colors flex items-center gap-1.5 pt-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>Admin Portal</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Store Info & Payment */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Payment Methods
            </h4>
            <p className="text-[11px] text-stone-400 mb-3">
              We accept safe payment methods throughout Bangladesh:
            </p>
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="px-2.5 py-1 bg-stone-800 text-stone-200 rounded text-[11px] font-medium border border-stone-700">
                Cash on Delivery
              </span>
              <span className="px-2.5 py-1 bg-stone-800 text-stone-200 rounded text-[11px] font-medium border border-stone-700">
                Online Payment
              </span>
            </div>
            <p className="text-[11px] text-stone-400">
              Deliveries dispatched promptly across all 64 districts of Bangladesh.
            </p>
          </div>
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-stone-800 text-xs text-stone-500 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p>© 2025 Ibraat&apos;s Collection. Basumati Bazar, Vatara, Dhaka 1212, Bangladesh.</p>
        <p className="flex items-center gap-1 text-[11px]">
          Hotline: {settings.phone} | {settings.email}
        </p>
      </div>
    </footer>
  );
};
