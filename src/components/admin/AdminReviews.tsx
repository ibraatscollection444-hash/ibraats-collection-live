import React from 'react';
import { Star, MessageSquare, ThumbsUp, Filter } from 'lucide-react';

export const AdminReviews: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight flex items-center gap-2">
            <span>Customer Reviews</span>
            <span className="text-amber-500 text-lg">⭐</span>
          </h1>
          <p className="text-xs text-gray-500">
            Monitor and moderate product reviews, buyer testimonials, and customer ratings
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="px-3 py-2 bg-white border border-gray-200 text-gray-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-xs"
          >
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <span>Filter Reviews</span>
          </button>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Reviews</p>
          <p className="text-2xl font-black text-gray-900 mt-1">0</p>
          <p className="text-[11px] text-gray-500 mt-1">Verified buyer feedbacks</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Average Store Rating</p>
          <div className="flex items-center gap-1.5 mt-1">
            <p className="text-2xl font-black text-gray-900">5.0</p>
            <div className="flex text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
              ))}
            </div>
          </div>
          <p className="text-[11px] text-gray-500 mt-1">From all published reviews</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Pending Moderation</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">0</p>
          <p className="text-[11px] text-gray-500 mt-1">No reviews awaiting approval</p>
        </div>
      </div>

      {/* Basic Empty State Table / Container */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-100">
          <MessageSquare className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-gray-900 mb-1">No Reviews Yet</h3>
        <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
          Product reviews and feedback submitted by verified buyers will appear here for moderation, approval, and replies.
        </p>
      </div>
    </div>
  );
};
