import React from 'react';
import { Sparkles, Heart, ShieldCheck, CheckCircle2, Award, MapPin, Phone, Mail } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const AboutPage: React.FC = () => {
  const { settings } = useStore();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Hero Header */}
      <div className="text-center space-y-3">
        <span className="text-[10px] uppercase tracking-widest font-extrabold text-pink-600">
          Our Brand Story
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-[#111827] tracking-tight">
          About Ibraat&apos;s Collection
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 max-w-xl mx-auto leading-relaxed">
          Bringing you timeless elegance, handloom traditions, and modern luxury lifestyle from the heart of Dhaka, Bangladesh.
        </p>
      </div>

      {/* Story Card */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-10 shadow-xs space-y-6">
        <div className="space-y-4 text-xs sm:text-sm text-gray-600 leading-relaxed">
          <p>
            Founded with a passion for celebratory elegance and Bangladeshi heritage, <strong>Ibraat&apos;s Collection</strong> was born to provide modern women across Bangladesh with authentic, handpicked fashion pieces that seamlessly unite tradition with contemporary sophistication.
          </p>

          <p>
            From exquisite Dhakai Jamdani sarees hand-woven by master weavers in Narayanganj and Tangail, to hand-crafted bridal Kundan jewellery and internationally verified skin-safe cosmetic formulas, every single product in our catalog undergoes rigorous authenticity and quality inspection before reaching your hands.
          </p>
        </div>

        {/* 3 Core Values */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-gray-100">
          <div className="p-4 bg-gray-50 rounded-2xl space-y-2">
            <Award className="w-6 h-6 text-black" />
            <h4 className="font-bold text-xs text-gray-900">Artisan Craftsmanship</h4>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              We partner directly with traditional weaving communities to honor Bangladeshi handloom legacies.
            </p>
          </div>

          <div className="p-4 bg-gray-50 rounded-2xl space-y-2">
            <ShieldCheck className="w-6 h-6 text-black" />
            <h4 className="font-bold text-xs text-gray-900">Verified Quality</h4>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              Each cosmetic formulation and jewellery piece is thoroughly tested for durability and safety.
            </p>
          </div>

          <div className="p-4 bg-gray-50 rounded-2xl space-y-2">
            <Heart className="w-6 h-6 text-black" />
            <h4 className="font-bold text-xs text-gray-900">Customer Centricity</h4>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              Nationwide Cash on Delivery, responsive hotline support, and transparent 7-day exchanges.
            </p>
          </div>
        </div>
      </div>

      {/* Official Store Information & Customer Support */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-4">
        <h3 className="font-bold text-sm text-gray-900">Official Store Information & Customer Support</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-gray-600">
          <div className="p-4 bg-gray-50 rounded-2xl space-y-1">
            <div className="flex items-center gap-2 font-bold text-gray-900 mb-1">
              <MapPin className="w-4 h-4 text-black shrink-0" />
              <span>Store Location</span>
            </div>
            <p className="font-semibold text-gray-800">{settings.storeName}</p>
            <p>{settings.address}</p>
          </div>

          <div className="p-4 bg-gray-50 rounded-2xl space-y-1">
            <div className="flex items-center gap-2 font-bold text-gray-900 mb-1">
              <Phone className="w-4 h-4 text-black shrink-0" />
              <span>Customer Helpline</span>
            </div>
            <p className="font-mono text-sm font-bold text-gray-900">{settings.phone}</p>
            <p className="text-[11px] text-gray-500">10:00 AM - 10:00 PM (Daily)</p>
          </div>

          <div className="p-4 bg-gray-50 rounded-2xl space-y-1">
            <div className="flex items-center gap-2 font-bold text-gray-900 mb-1">
              <Mail className="w-4 h-4 text-black shrink-0" />
              <span>Official Email</span>
            </div>
            <p className="font-medium text-gray-900 break-all">{settings.email}</p>
            <p className="text-[11px] text-gray-500">Fast assistance on inquiries</p>
          </div>
        </div>
      </div>
    </div>
  );
};
