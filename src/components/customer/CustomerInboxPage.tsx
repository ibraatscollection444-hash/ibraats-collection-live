import React, { useState, useEffect, useRef, useCallback } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useStore } from '../../context/StoreContext';
import { Product, Order, InboxThread, InboxMessage } from '../../types';
import { formatBDT } from '../../utils/formatters';
import { SafeImage } from '../common/SafeImage';
import {
  Send,
  Sparkles,
  MessageCircle,
  ExternalLink,
  ShoppingBag,
  Check,
  CheckCircle2,
  Package,
  ArrowRight,
  MessageSquarePlus,
  User as UserIcon,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

interface CustomerInboxPageProps {
  onNavigate: (tab: string, param?: any) => void;
  onSelectProduct: (product: Product) => void;
}

interface PublicChannelLinks {
  appInboxUrl: string;
  whatsappUrl: string;
  messengerUrl: string;
}

interface PublicChannelsSummary {
  whatsapp: {
    enabled: boolean;
    connected: boolean;
    businessPhoneDisplay: string;
    autoReplyWithAi: boolean;
  };
  messenger: {
    enabled: boolean;
    connected: boolean;
    pageName: string;
    pageUsername: string;
    autoReplyWithAi: boolean;
  };
}

const getOrCreateGuestThreadId = (): string => {
  try {
    const existing = localStorage.getItem('ic_inbox_thread_id');
    if (existing && /^[a-zA-Z0-9_\-]{6,100}$/.test(existing)) {
      return existing;
    }
    const created = `app_guest_${Date.now()}_${Math.floor(1000 + Math.random() * 8999)}`;
    localStorage.setItem('ic_inbox_thread_id', created);
    return created;
  } catch {
    return `app_guest_${Date.now()}`;
  }
};

export const CustomerInboxPage: React.FC<CustomerInboxPageProps> = ({
  onNavigate,
  onSelectProduct,
}) => {
  const {
    products,
    settings,
    coupons,
    currentUser,
    addToCart,
    registerAiOrder,
    showToast,
  } = useStore();

  const threadId = currentUser?.id ? `app_${currentUser.id}` : getOrCreateGuestThreadId();

  const [thread, setThread] = useState<InboxThread | null>(null);
  const [loadingThread, setLoadingThread] = useState(true);
  const [sending, setSending] = useState(false);
  const [inputText, setInputText] = useState('');
  const [guestName, setGuestName] = useState<string>(() => {
    try {
      return localStorage.getItem('ic_inbox_guest_name') || '';
    } catch {
      return '';
    }
  });
  const [guestPhone, setGuestPhone] = useState<string>(() => {
    try {
      return localStorage.getItem('ic_inbox_guest_phone') || '';
    } catch {
      return '';
    }
  });
  const [channelLinks, setChannelLinks] = useState<PublicChannelLinks>({
    appInboxUrl: '',
    whatsappUrl: 'https://wa.me/8801639201444',
    messengerUrl: 'https://m.me/ibraatscollection',
  });
  const [channelsSummary, setChannelsSummary] = useState<PublicChannelsSummary | null>(null);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const [addedItemIds, setAddedItemIds] = useState<Record<string, boolean>>({});
  const [lastAiError, setLastAiError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const agentName = settings.aiAutopilot?.agentName || "Ibraat's AI শপিং অ্যাসিস্ট্যান্ট";
  const welcomeMessage =
    settings.aiAutopilot?.welcomeMessage ||
    'আসসালামু আলাইকুম! Ibraat’s Collection ইনবক্সে আপনাকে স্বাগতম। প্রোডাক্টের দাম, কালার, সাইজ, স্টক বা হোম ডেলিভারি চার্জ জানতে অথবা সরাসরি অর্ডার করতে এখানে মেসেজ লিখুন।';

  const fetchInitialData = useCallback(async () => {
    setLoadingThread(true);
    try {
      const [threadRes, chRes] = await Promise.all([
        fetch(`/api/inbox/threads?threadId=${encodeURIComponent(threadId)}`),
        fetch('/api/inbox/channels'),
      ]);
      const threadJson = await threadRes.json();
      if (threadJson.success && threadJson.thread) {
        setThread(threadJson.thread);
      }
      const chJson = await chRes.json();
      if (chJson.success) {
        if (chJson.publicLinks) setChannelLinks(chJson.publicLinks);
        if (chJson.config) setChannelsSummary(chJson.config);
      }
    } catch (e) {
      console.warn('Customer inbox init warning:', e);
    } finally {
      setLoadingThread(false);
    }
  }, [threadId]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // Real-time Firestore listener on this customer's thread (receives admin replies instantly)
  useEffect(() => {
    const ref = doc(db, 'inbox_threads', threadId);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as InboxThread;
          if (data && data.id === threadId) {
            setThread(data);
          }
        }
      },
      (err) => {
        console.warn('Customer inbox snapshot note:', err);
      }
    );
    return () => unsub();
  }, [threadId]);

  // Real-time WebSocket subscription (/ws/inbox) for zero-latency updates
  useEffect(() => {
    let ws: WebSocket | null = null;
    try {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${proto}//${window.location.host}/ws/inbox`);
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'inbox:thread_updated' && msg.thread?.id === threadId) {
            setThread(msg.thread);
          }
        } catch {}
      };
    } catch {}
    return () => {
      try {
        ws?.close();
      } catch {}
    };
  }, [threadId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread?.messages?.length, sending]);

  const handleSaveGuestProfile = (name: string, phone: string) => {
    setGuestName(name);
    setGuestPhone(phone);
    try {
      localStorage.setItem('ic_inbox_guest_name', name);
      localStorage.setItem('ic_inbox_guest_phone', phone);
    } catch {}
  };

  const handleSendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || sending) return;

    setSending(true);
    setLastAiError(null);
    setInputText('');

    // Optimistic append so message appears immediately
    const optimisticMsg: InboxMessage = {
      id: `opt-${Date.now()}`,
      threadId,
      sender: 'customer',
      text: clean,
      channel: 'app',
      timestamp: new Date().toISOString(),
      timestampMs: Date.now(),
    };
    setThread((prev) =>
      prev
        ? { ...prev, messages: [...prev.messages, optimisticMsg] }
        : {
            id: threadId,
            channel: 'app',
            customerName: currentUser?.displayName || guestName || 'App Customer',
            customerPhone: currentUser?.phoneNumber || guestPhone || undefined,
            lastMessageText: clean,
            lastMessageAt: optimisticMsg.timestamp,
            lastMessageMs: optimisticMsg.timestampMs,
            lastSender: 'customer',
            unreadCount: 0,
            aiAutoReply: true,
            status: 'open',
            messages: [optimisticMsg],
          }
    );

    try {
      const activeProducts = products.filter((p) => p.status === 'active');
      const res = await fetch('/api/inbox/customer/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          threadId,
          customerName: currentUser?.displayName || guestName.trim() || 'App Customer',
          customerPhone: currentUser?.phoneNumber || guestPhone.trim() || '',
          text: clean,
          catalog: activeProducts,
          storeSettings: settings,
          coupons,
          customerProfile: currentUser
            ? {
                id: currentUser.id,
                name: currentUser.displayName,
                phone: currentUser.phoneNumber,
                email: currentUser.email,
              }
            : guestName || guestPhone
            ? { name: guestName, phone: guestPhone }
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'মেসেজ পাঠাতে ব্যর্থ হয়েছে');
      }
      if (data.thread) {
        setThread(data.thread);
      }
      if (data.aiMessage?.createdOrder) {
        registerAiOrder(data.aiMessage.createdOrder as Order);
        showToast(
          `অর্ডার #${data.aiMessage.createdOrder.orderNumber} সফলভাবে কনফার্ম হয়েছে!`,
          'success'
        );
      }
      if (data.aiError) {
        setLastAiError(data.aiError);
      }
    } catch (err: any) {
      setLastAiError(err?.message || 'মেসেজ পাঠাতে সমস্যা হয়েছে');
      showToast(err?.message || 'মেসেজ পাঠাতে সমস্যা হয়েছে', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleAddToCart = (product: Product) => {
    const size = selectedSizes[product.id] || (product.sizes && product.sizes[0]) || 'Free Size';
    const color = selectedColors[product.id] || (product.colors && product.colors[0]) || 'Standard';
    addToCart(product, 1, size, color);
    setAddedItemIds((prev) => ({ ...prev, [product.id]: true }));
    showToast(`"${product.name}" কার্টে যোগ করা হয়েছে!`, 'success');
    setTimeout(() => {
      setAddedItemIds((prev) => ({ ...prev, [product.id]: false }));
    }, 2200);
  };

  const handleOrderInChat = (product: Product) => {
    const size = selectedSizes[product.id] || (product.sizes && product.sizes[0]) || 'Free Size';
    const color = selectedColors[product.id] || (product.colors && product.colors[0]) || 'Standard';
    handleSendMessage(
      `আমি এই পণ্যটি অর্ডার করতে চাই: ${product.name} (কালার: ${color}, সাইজ: ${size}, পরিমাণ: ১ পিস)`
    );
  };

  const quickPrompts = [
    'কী কী প্রোডাক্ট এখন স্টকে আছে?',
    '৳২,৫০০ এর মধ্যে ভালো ড্রেস বা শাড়ি দেখান',
    'ঢাকার ভেতরে ও বাইরে ডেলিভারি চার্জ কত?',
    'আমার অর্ডার ট্র্যাক করতে চাই',
  ];

  const displayMessages = thread?.messages || [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Page Heading */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-pink-700 mb-1">
            Ibraat&apos;s Collection · ইউনিফাইড কাস্টমার ইনবক্স
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
            মেসেঞ্জার ও ইনবক্স
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            সরাসরি এখানে মেসেজ দিন অথবা WhatsApp ও Facebook Messenger-এ কথা বলুন—সব চ্যানেলের মেসেজ আমাদের ইনবক্সে যুক্ত এবং AI সাথে সাথে রিপ্লাই দেয়।
          </p>
        </div>

        <button
          type="button"
          onClick={fetchInitialData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 hover:border-gray-400 bg-white text-xs font-semibold text-gray-700 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingThread ? 'animate-spin' : ''}`} />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {/* Main 2-Column Layout: Left Channel Links + Right Live Inbox Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Sidebar: Connected Messaging Channels (App + WhatsApp + Facebook Messenger) */}
        <div className="lg:col-span-4 space-y-4 flex flex-col">
          {/* Channel 1: Direct App Inbox (Active) */}
          <div className="bg-white rounded-2xl border border-gray-900 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gray-950 text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-950">অ্যাপ ইনবক্স (সরাসরি চ্যাট)</h2>
                  <p className="text-[11px] text-emerald-700 font-medium">
                    AI অটো-রিপ্লে ও অর্ডার চালু আছে
                  </p>
                </div>
              </div>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              এই ইনবক্সে মেসেজ দিলে আমাদের AI সাথে সাথে প্রোডাক্টের দাম, কালার, সাইজ, স্টক ও ডেলিভারি চার্জ জানাবে এবং আপনার অর্ডার কনফার্ম করবে।
            </p>
          </div>

          {/* Channel 2: WhatsApp Connected Link */}
          {channelsSummary?.whatsapp?.enabled !== false && (
            <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-gray-950">WhatsApp মেসেঞ্জার</h2>
                    <p className="text-[11px] text-gray-500 tabular-nums">
                      +{channelsSummary?.whatsapp?.businessPhoneDisplay || '8801639201444'} ·{' '}
                      <span className="text-emerald-700 font-medium">ইনবক্সের সাথে লিংকড</span>
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                WhatsApp-এ মেসেজ পাঠালেও সেটি সরাসরি আমাদের অ্যাপের ইনবক্সে শো করবে এবং আমাদের AI নিজে থেকেই আপনাকে রিপ্লাই দেবে।
              </p>
              {channelLinks.whatsappUrl && (
                <a
                  href={`${channelLinks.whatsappUrl}?text=${encodeURIComponent('আসসালামু আলাইকুম, আমি Ibraat’s Collection থেকে পণ্য সম্পর্কে জানতে চাই।')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                >
                  <span>WhatsApp-এ মেসেজ দিন</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {/* Channel 3: Facebook Messenger Connected Link */}
          {channelsSummary?.messenger?.enabled !== false && (
            <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-gray-950">Facebook Messenger</h2>
                    <p className="text-[11px] text-gray-500">
                      {channelsSummary?.messenger?.pageName || "Ibraat's Collection"} ·{' '}
                      <span className="text-blue-700 font-medium">ইনবক্সের সাথে লিংকড</span>
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                আমাদের ফেসবুক পেজের Messenger-এ মেসেজ দিলেও সেটি সরাসরি এই অ্যাপের ইনবক্সে আসবে এবং আমাদের AI তাৎক্ষণিক উত্তর দেবে।
              </p>
              {channelLinks.messengerUrl && (
                <a
                  href={channelLinks.messengerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                >
                  <span>Facebook Messenger-এ মেসেজ দিন</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {/* Optional Guest Identity Box */}
          {!currentUser && (
            <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-900">
                <UserIcon className="w-3.5 h-3.5 text-gray-500" />
                <span>আপনার নাম ও ফোন (ঐচ্ছিক)</span>
              </div>
              <input
                type="text"
                placeholder="আপনার নাম"
                value={guestName}
                onChange={(e) => handleSaveGuestProfile(e.target.value, guestPhone)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none"
              />
              <input
                type="tel"
                placeholder="মোবাইল নাম্বার (যেমন: 017...)"
                value={guestPhone}
                onChange={(e) => handleSaveGuestProfile(guestName, e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none tabular-nums"
              />
            </div>
          )}
        </div>

        {/* Right Main Area: Real-Time App Inbox Chat */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 flex flex-col min-h-[600px] max-h-[78vh] overflow-hidden">
          {/* Chat Header */}
          <div className="px-5 py-4 bg-gray-950 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-pink-500/20 border border-pink-400/30 flex items-center justify-center text-pink-300 shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">{agentName}</h3>
                <p className="text-[11px] text-gray-300 truncate">
                  অ্যাপ ইনবক্স · লাইভ প্রোডাক্ট, ডেলিভারি চার্জ ও অটো-অর্ডার সহায়তা
                </p>
              </div>
            </div>
            <div className="text-[11px] text-emerald-300 font-semibold shrink-0 hidden sm:block">
              {thread?.aiAutoReply === false ? 'অ্যাডমিন রিপ্লাই মোড' : 'AI সক্রিয়'}
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#F9FAFB]">
            {/* Initial Greeting Bubble */}
            <div className="flex flex-col items-start space-y-2">
              <div className="p-4 rounded-2xl rounded-tl-sm bg-white border border-gray-200 text-xs sm:text-sm text-gray-900 max-w-[90%] leading-relaxed">
                <div className="flex items-center gap-1.5 mb-1.5 text-[11px] font-semibold text-pink-700">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{agentName}</span>
                </div>
                <p className="whitespace-pre-line">{welcomeMessage}</p>
              </div>

              {displayMessages.length === 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {quickPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSendMessage(prompt)}
                      disabled={sending}
                      className="text-[11px] bg-white hover:bg-gray-100 text-gray-700 hover:text-gray-950 px-3 py-1.5 rounded-xl border border-gray-200 transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Thread Messages */}
            {displayMessages.map((msg) => {
              const isCustomer = msg.sender === 'customer';
              const isAdminMsg = msg.sender === 'admin';
              const matchedProducts = (msg.matchedProductIds || [])
                .map((id) => products.find((p) => p.id === id))
                .filter(Boolean) as Product[];

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'} space-y-2`}
                >
                  <div
                    className={`p-3.5 sm:p-4 rounded-2xl text-xs sm:text-sm leading-relaxed max-w-[92%] sm:max-w-[82%] ${
                      isCustomer
                        ? 'bg-gray-950 text-white rounded-tr-sm'
                        : isAdminMsg
                        ? 'bg-amber-50/70 text-gray-950 border border-amber-200 rounded-tl-sm'
                        : 'bg-white text-gray-900 border border-gray-200 rounded-tl-sm'
                    }`}
                  >
                    {!isCustomer && (
                      <div className="flex items-center gap-1.5 mb-1 text-[11px] font-semibold">
                        <span className={isAdminMsg ? 'text-amber-800' : 'text-pink-700'}>
                          {isAdminMsg ? 'শপ অ্যাডমিন (সরাসরি উত্তর)' : agentName}
                        </span>
                        <span className="text-[10px] text-gray-400 font-normal tabular-nums">
                          ·{' '}
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    )}
                    <p className="whitespace-pre-line">{msg.text}</p>
                    {isCustomer && (
                      <div className="text-[10px] text-gray-400 mt-1 text-right tabular-nums">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    )}
                  </div>

                  {/* Confirmed Order Receipt inside Inbox */}
                  {!isCustomer && msg.createdOrder && (
                    <div className="w-full max-w-[92%] sm:max-w-[82%] bg-white rounded-2xl border border-emerald-200 overflow-hidden">
                      <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                          <span>অর্ডার কনফার্ম হয়েছে</span>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-emerald-800 tabular-nums">
                          #{msg.createdOrder.orderNumber}
                        </span>
                      </div>
                      <div className="p-3.5 space-y-2 text-xs">
                        <div className="flex justify-between text-[11px] text-gray-600 tabular-nums">
                          <span>ট্র্যাকিং: {msg.createdOrder.trackingCode}</span>
                          <span className="font-bold text-gray-950">
                            মোট: {formatBDT(msg.createdOrder.totalAmount)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('order-details', msg.createdOrder)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-950 text-white text-[11px] font-bold hover:bg-gray-800 cursor-pointer"
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>অর্ডার ডিটেইলস দেখুন</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Suggested Product Cards */}
                  {!isCustomer && matchedProducts.length > 0 && (
                    <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      {matchedProducts.map((prod) => {
                        const inStock = prod.stockQuantity > 0;
                        const isAdded = addedItemIds[prod.id];
                        const availableSizes =
                          prod.sizes && prod.sizes.length > 0 ? prod.sizes : ['Free Size'];
                        const availableColors =
                          prod.colors && prod.colors.length > 0 ? prod.colors : ['Standard'];
                        const selectedSize = selectedSizes[prod.id] || availableSizes[0];
                        const selectedColor = selectedColors[prod.id] || availableColors[0];

                        return (
                          <div
                            key={prod.id}
                            className="bg-white rounded-2xl border border-gray-200 p-3 flex gap-3"
                          >
                            <div
                              onClick={() => onSelectProduct(prod)}
                              className="relative w-20 h-24 rounded-xl overflow-hidden bg-gray-50 shrink-0 cursor-pointer"
                            >
                              <SafeImage
                                src={prod.images?.[0]}
                                alt={prod.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="text-pink-700 font-bold truncate">
                                    {prod.category}
                                  </span>
                                  <span className="text-emerald-700 font-semibold tabular-nums">
                                    {inStock ? `স্টক ${prod.stockQuantity}` : 'স্টক শেষ'}
                                  </span>
                                </div>
                                <h4
                                  onClick={() => onSelectProduct(prod)}
                                  className="text-xs font-bold text-gray-900 line-clamp-1 cursor-pointer hover:text-pink-700 mt-0.5"
                                >
                                  {prod.name}
                                </h4>
                                <p className="text-xs font-extrabold text-gray-950 tabular-nums mt-0.5">
                                  {formatBDT(prod.salePrice || prod.regularPrice)}
                                </p>

                                {availableColors.length > 0 && (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {availableColors.slice(0, 3).map((clr) => (
                                      <button
                                        key={clr}
                                        type="button"
                                        onClick={() =>
                                          setSelectedColors((p) => ({ ...p, [prod.id]: clr }))
                                        }
                                        className={`text-[10px] px-1.5 py-0.5 rounded border cursor-pointer ${
                                          selectedColor === clr
                                            ? 'bg-gray-950 text-white border-gray-950'
                                            : 'bg-white text-gray-600 border-gray-200'
                                        }`}
                                      >
                                        {clr}
                                      </button>
                                    ))}
                                  </div>
                                )}
                                {availableSizes.length > 1 && (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {availableSizes.slice(0, 3).map((sz) => (
                                      <button
                                        key={sz}
                                        type="button"
                                        onClick={() =>
                                          setSelectedSizes((p) => ({ ...p, [prod.id]: sz }))
                                        }
                                        className={`text-[10px] px-1.5 py-0.5 rounded border cursor-pointer ${
                                          selectedSize === sz
                                            ? 'bg-gray-950 text-white border-gray-950'
                                            : 'bg-white text-gray-600 border-gray-200'
                                        }`}
                                      >
                                        {sz}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-gray-100">
                                {inStock && (
                                  <button
                                    type="button"
                                    onClick={() => handleOrderInChat(prod)}
                                    disabled={sending}
                                    className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    <MessageSquarePlus className="w-3 h-3" />
                                    <span>অর্ডার</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleAddToCart(prod)}
                                  disabled={!inStock}
                                  className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold ${
                                    isAdded
                                      ? 'bg-emerald-600 text-white'
                                      : inStock
                                      ? 'bg-gray-950 hover:bg-gray-800 text-white cursor-pointer'
                                      : 'bg-gray-100 text-gray-400'
                                  }`}
                                >
                                  {isAdded ? (
                                    <Check className="w-3 h-3" />
                                  ) : (
                                    <ShoppingBag className="w-3 h-3" />
                                  )}
                                  <span>{isAdded ? 'যুক্ত' : 'কার্ট'}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {sending && (
              <div className="flex items-center gap-2 p-3 bg-white rounded-2xl border border-gray-200 w-fit text-xs text-gray-600">
                <Sparkles className="w-4 h-4 text-pink-600 animate-spin" />
                <span>{agentName} উত্তর লিখছে...</span>
              </div>
            )}

            {lastAiError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                {lastAiError}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Info Strip */}
          <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 flex items-center gap-1.5 text-[11px] text-gray-600">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">
              আপনার সব মেসেজ সরাসরি শপ ইনবক্সে সংরক্ষিত থাকে এবং AI তাৎক্ষণিক উত্তর দেয়।
            </span>
          </div>

          {/* Message Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputText);
            }}
            className="p-3 sm:p-4 bg-white border-t border-gray-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={sending}
              placeholder="এখানে আপনার মেসেজ লিখুন (যেমন: শাড়ির দাম কত? অথবা অর্ডার করতে চাই)..."
              className="flex-1 bg-[#F3F4F6] focus:bg-white text-gray-950 text-xs sm:text-sm rounded-xl px-4 py-3 border border-transparent focus:border-gray-950 focus:outline-none transition-all"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || sending}
              className={`px-4 py-3 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors ${
                inputText.trim() && !sending
                  ? 'bg-gray-950 hover:bg-gray-800 text-white cursor-pointer'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">পাঠান</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
