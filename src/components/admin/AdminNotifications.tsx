import React from 'react';
import { Megaphone, Bell, Send, MessageSquare } from 'lucide-react';

export const AdminNotifications: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight flex items-center gap-2">
            <span>Store Announcements & Notifications</span>
            <span className="text-orange-500 text-lg">📢</span>
          </h1>
          <p className="text-xs text-gray-500">
            Send customer push announcements, promotional SMS campaigns, and order update alerts
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Active Broadcasts</span>
            <Megaphone className="w-4 h-4 text-orange-500" />
          </div>
          <p className="text-2xl font-black text-gray-900 mt-1">0</p>
          <p className="text-[11px] text-gray-500 mt-1">Live customer notifications</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">SMS Credits</span>
            <MessageSquare className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-gray-900 mt-1">500</p>
          <p className="text-[11px] text-gray-500 mt-1">Bangladesh SMS gateway ready</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Automated Alerts</span>
            <Bell className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-gray-900 mt-1">Enabled</p>
          <p className="text-[11px] text-gray-500 mt-1">Order confirmation & status updates</p>
        </div>
      </div>

      {/* Empty State Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto mb-4 border border-orange-100">
          <Megaphone className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-gray-900 mb-1">No Broadcast Campaigns Sent</h3>
        <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
          Promotional push notices, discount alert campaigns, and store-wide broadcast logs will be managed here.
        </p>
      </div>
    </div>
  );
};
