import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  Package,
  Heart,
  MapPin,
  ShieldCheck,
  LogOut,
  ChevronRight,
  User,
  Phone,
  Mail,
  Truck,
  KeyRound,
  Sparkles,
  Lock,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  Loader2,
  Copy,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { LoginPage } from './LoginPage';

interface AccountPageProps {
  onNavigate: (tab: string, param?: any) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({ onNavigate }) => {
  const {
    currentUser,
    orders,
    wishlist,
    addresses,
    logout,
    isAdmin,
    updateCurrentUserPassword,
    generateStrongPassword,
  } = useStore();

  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [isUpdatingPass, setIsUpdatingPass] = useState(false);
  const [passMessage, setPassMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedPass, setCopiedPass] = useState(false);

  const handleGeneratePassword = () => {
    const generated = generateStrongPassword('Ibraat');
    setNewPassword(generated);
    setConfirmPassword(generated);
    setShowNewPass(true);
    setShowConfirmPass(true);
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(generated);
      setCopiedPass(true);
      setTimeout(() => setCopiedPass(false), 2500);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMessage(null);

    if (!newPassword || newPassword.length < 6) {
      setPassMessage({ type: 'error', text: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPassMessage({ type: 'error', text: 'পাসওয়ার্ড দুটি মিলছে না! অনুগ্রহ করে পুনরায় লিখুন।' });
      return;
    }

    setIsUpdatingPass(true);
    try {
      const res = await updateCurrentUserPassword(newPassword);
      if (res.success) {
        setPassMessage({ type: 'success', text: 'আপনার পাসওয়ার্ড সফলভাবে আপডেট হয়েছে!' });
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          setShowPasswordSection(false);
          setPassMessage(null);
        }, 2000);
      } else {
        setPassMessage({ type: 'error', text: res.message });
      }
    } catch (err: any) {
      setPassMessage({ type: 'error', text: err.message || 'পাসওয়ার্ড আপডেট করা যায়নি।' });
    } finally {
      setIsUpdatingPass(false);
    }
  };

  if (!currentUser) {
    return <LoginPage onNavigate={onNavigate} />;
  }

  const myOrders = orders.filter(
    o => o.customerId === currentUser.id || o.customerEmail === currentUser.email
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Profile Header */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-black text-white flex items-center justify-center text-xl font-bold uppercase">
            {currentUser.displayName.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold text-[#111827]">
                {currentUser.displayName}
              </h1>
              {isAdmin && (
                <span className="bg-black text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                  ADMIN
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-gray-500 mt-1">
              <span className="flex items-center gap-1">
                <Mail className="w-3 h-3" /> {currentUser.email}
              </span>
              {currentUser.phoneNumber && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3" /> {currentUser.phoneNumber}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            logout();
            onNavigate('home');
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 hover:bg-gray-50 rounded-full text-xs font-medium text-gray-700"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Quick Metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div
          onClick={() => onNavigate('my-orders')}
          className="bg-white rounded-2xl border border-gray-100 p-4 text-center cursor-pointer hover:border-gray-300 transition-colors shadow-xs"
        >
          <p className="text-xl font-extrabold text-black">{myOrders.length}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Orders</p>
        </div>

        <div
          onClick={() => onNavigate('wishlist')}
          className="bg-white rounded-2xl border border-gray-100 p-4 text-center cursor-pointer hover:border-gray-300 transition-colors shadow-xs"
        >
          <p className="text-xl font-extrabold text-black">{wishlist.length}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Wishlist</p>
        </div>

        <div
          onClick={() => onNavigate('saved-addresses')}
          className="bg-white rounded-2xl border border-gray-100 p-4 text-center cursor-pointer hover:border-gray-300 transition-colors shadow-xs"
        >
          <p className="text-xl font-extrabold text-black">{addresses.length}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Addresses</p>
        </div>
      </div>

      {/* Navigation List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs divide-y divide-gray-100 text-xs">
        <button
          onClick={() => onNavigate('my-orders')}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gray-100 text-black">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-gray-900">My Orders</p>
              <p className="text-gray-400 text-[11px]">View and track all your purchases</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </button>

        <button
          onClick={() => onNavigate('order-tracking')}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gray-100 text-black">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-gray-900">Live Parcel Tracking</p>
              <p className="text-gray-400 text-[11px]">Track your shipment using order ID</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </button>

        <button
          onClick={() => onNavigate('saved-addresses')}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gray-100 text-black">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-gray-900">Saved Addresses</p>
              <p className="text-gray-400 text-[11px]">Manage home and office shipping locations</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </button>

        <button
          onClick={() => onNavigate('wishlist')}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gray-100 text-black">
              <Heart className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-gray-900">Wishlist & Bookmarks</p>
              <p className="text-gray-400 text-[11px]">Items you loved and saved</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </button>

        {/* Security & Password Change Section */}
        <div className="transition-all">
          <button
            type="button"
            onClick={() => setShowPasswordSection(!showPasswordSection)}
            className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-rose-50 text-rose-700">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-gray-900">
                  Security &amp; Change Password (পাসওয়ার্ড পরিবর্তন)
                </p>
                <p className="text-gray-400 text-[11px]">
                  Update your password or generate a new strong password
                </p>
              </div>
            </div>
            {showPasswordSection ? (
              <ChevronUp className="w-4 h-4 text-gray-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-500" />
            )}
          </button>

          {showPasswordSection && (
            <div className="p-4 sm:p-5 bg-gray-50/80 border-t border-gray-100 space-y-4">
              {passMessage && (
                <div
                  className={`p-3 rounded-2xl flex items-start gap-2.5 text-xs ${
                    passMessage.type === 'success'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border border-red-200 text-red-700'
                  }`}
                >
                  {passMessage.type === 'success' ? (
                    <Check className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                  )}
                  <span className="leading-relaxed font-medium">{passMessage.text}</span>
                </div>
              )}

              {/* Password Generator Pill */}
              <div className="p-3 bg-white border border-gray-200/80 rounded-2xl flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                <div>
                  <p className="font-bold text-gray-900 text-xs flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-pink-600" />
                    <span>নতুন শক্তিশালী পাসওয়ার্ড জেনারেট করুন</span>
                  </p>
                  <p className="text-[10px] text-gray-500">
                    অটোমেটিক স্ট্রং পাসওয়ার্ড তৈরি ও কপি করুন
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="px-3 py-1.5 bg-black hover:bg-gray-800 text-white rounded-xl font-bold text-xs flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>{copiedPass ? '✓ কপি হয়েছে!' : 'পাসওয়ার্ড তৈরি করুন'}</span>
                </button>
              </div>

              <form onSubmit={handleSavePassword} className="space-y-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">
                    নতুন পাসওয়ার্ড (New Password)
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      required
                      placeholder="কমপক্ষে ৬ অক্ষর (যেমন: Ibraat#7489)"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      className="w-full bg-white px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pl-9 pr-9 text-xs font-mono"
                    />
                    <Lock className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                    >
                      {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">
                    নতুন পাসওয়ার্ড নিশ্চিত করুন (Confirm Password)
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      required
                      placeholder="পুনরায় নতুন পাসওয়ার্ড লিখুন"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      className="w-full bg-white px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pl-9 pr-9 text-xs font-mono"
                    />
                    <Lock className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                    >
                      {showConfirmPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isUpdatingPass}
                  className="px-5 py-2.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isUpdatingPass ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>সংরক্ষণ করা হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>পাসওয়ার্ড পরিবর্তন করুন (Update Password)</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>

        {isAdmin && (
          <button
            onClick={() => onNavigate('admin-dashboard')}
            className="w-full p-4 flex items-center justify-between bg-pink-50/50 hover:bg-pink-50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-pink-600 text-white">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-pink-700">Open Secure Admin Portal</p>
                <p className="text-pink-500 text-[11px]">Manage store inventory, orders, and sales</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-pink-600" />
          </button>
        )}
      </div>
    </div>
  );
};
