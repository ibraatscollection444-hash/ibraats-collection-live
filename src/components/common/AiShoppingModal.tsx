import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product, Order } from '../../types';
import { formatBDT } from '../../utils/formatters';
import { SafeImage } from './SafeImage';
import {
  Sparkles,
  X,
  Send,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Check,
  CheckCircle2,
  Tag,
  ExternalLink,
  RotateCcw,
  Package,
  Truck,
  AlertCircle,
  MessageSquarePlus,
} from 'lucide-react';

interface AiShoppingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: string, param?: any) => void;
  onSelectProduct: (product: Product) => void;
  initialQuery?: string;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  matchedProductIds?: string[];
  createdOrder?: Order | null;
  trackedOrder?: Order | null;
  suggestions?: string[];
  comparison?: {
    title: string;
    points: string[];
  } | null;
  isError?: boolean;
  timestamp: string;
}

const DEFAULT_WELCOME_TEXT =
  'আসসালামু আলাইকুম! আমি তাসনিয়া, Ibraat’s Collection থেকে বলছি। আপনি কোন ধরনের পোশাক, শাড়ি, জুয়েলারি, ব্যাগ বা মেকআপ খুঁজছেন বলুন—দাম, কালার, সাইজ, স্টক আর ডেলিভারি চার্জ সব জানিয়ে দেব, আর পছন্দ হলে এখানেই আপনার অর্ডার কনফার্ম করে দেব!';

const DEFAULT_SUGGESTIONS = [
  'কী কী প্রোডাক্ট এখন স্টকে আছে?',
  '৳২,৫০০ এর মধ্যে ভালো ড্রেস বা শাড়ি দেখান',
  'ঢাকার ভেতরে ও বাইরে ডেলিভারি চার্জ কত?',
  'আমার অর্ডার ট্র্যাক করতে চাই',
];

export const AiShoppingModal: React.FC<AiShoppingModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onSelectProduct,
  initialQuery = '',
}) => {
  const {
    products,
    settings,
    coupons,
    currentUser,
    addToCart,
    registerAiOrder,
    cartItemCount,
    showToast,
  } = useStore();

  const agentName = settings.aiAutopilot?.agentName || "Ibraat's AI শপিং অ্যাসিস্ট্যান্ট";
  const autopilotEnabled = settings.aiAutopilot?.enabled !== false;
  const autoConfirmChatOrders = settings.aiAutopilot?.autoConfirmChatOrders !== false;
  const welcomeText = settings.aiAutopilot?.welcomeMessage || DEFAULT_WELCOME_TEXT;

  const buildWelcomeMessage = (): ChatMessage => ({
    id: 'welcome',
    sender: 'ai',
    text: welcomeText,
    suggestions: DEFAULT_SUGGESTIONS,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });

  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([buildWelcomeMessage()]);

  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const [addedItemIds, setAddedItemIds] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync updated welcome message if user hasn't started chatting yet
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome' && prev[0].text !== welcomeText) {
        return [{ ...prev[0], text: welcomeText }];
      }
      return prev;
    });
  }, [welcomeText]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (initialQuery && isOpen && messages.length === 1) {
      handleSend(initialQuery);
    }
  }, [initialQuery, isOpen]);

  const handleResetChat = () => {
    if (loading) return;
    setMessages([buildWelcomeMessage()]);
    setQuery('');
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleSend = async (userText: string) => {
    const textToSend = userText.trim();
    if (!textToSend || loading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const historyForApi = messages
      .filter((m) => !m.isError)
      .slice(-14)
      .map((m) => ({
        sender: m.sender,
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setQuery('');
    setLoading(true);

    try {
      const activeProducts = products.filter((p) => p.status === 'active');
      const response = await fetch('/api/ai/customer-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: textToSend,
          history: historyForApi,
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
            : null,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || `AI সার্ভার থেকে উত্তর পাওয়া যায়নি (HTTP ${response.status})`);
      }

      if (data.createdOrder) {
        registerAiOrder(data.createdOrder as Order);
        showToast(
          `অর্ডার #${data.createdOrder.orderNumber} সফলভাবে ${
            data.createdOrder.orderStatus === 'Confirmed' ? 'কনফার্ম' : 'গ্রহণ'
          } হয়েছে!`,
          'success'
        );
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: data.reply,
        matchedProductIds: data.matchedProductIds || [],
        createdOrder: data.createdOrder || null,
        trackedOrder: data.trackedOrder || null,
        suggestions: data.suggestions || [],
        comparison: data.comparison || null,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      const errMsg: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        sender: 'ai',
        isError: true,
        text:
          err?.message ||
          'এই মুহূর্তে AI সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
        suggestions: ['আবার চেষ্টা করুন', 'ঢাকা ও ঢাকার বাইরে ডেলিভারি চার্জ কত?'],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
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
    }, 2500);
  };

  const handleOrderInChat = (product: Product) => {
    const size = selectedSizes[product.id] || (product.sizes && product.sizes[0]) || 'Free Size';
    const color = selectedColors[product.id] || (product.colors && product.colors[0]) || 'Standard';
    handleSend(
      `আমি এই পণ্যটি অর্ডার করতে চাই: ${product.name} (কালার: ${color}, সাইজ: ${size}, পরিমাণ: ১ পিস)`
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl h-[92vh] sm:h-[86vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-gray-200 font-sans">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-gray-800 bg-gray-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-pink-500/20 border border-pink-400/30 flex items-center justify-center text-pink-300 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-sm sm:text-base tracking-tight text-white truncate">
                  {agentName}
                </h3>
                <span className="text-[10px] text-emerald-300 font-semibold uppercase tracking-wider">
                  {autopilotEnabled && autoConfirmChatOrders ? '· অটো-অর্ডার সক্রিয়' : '· লাইভ ক্যাটালগ'}
                </span>
              </div>
              <p className="text-[11px] text-gray-300 truncate">
                দাম, কালার, সাইজ, লাইভ স্টক, ডেলিভারি চার্জ জানুন ও সরাসরি চ্যাটে অর্ডার কনফার্ম করুন
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleResetChat}
              disabled={loading}
              className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              title="নতুন চ্যাট শুরু করুন"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                onClose();
                onNavigate('cart');
              }}
              className="relative p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              title="View Cart"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartItemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-pink-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center tabular-nums">
                  {cartItemCount}
                </span>
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Chat Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#F9FAFB]">
          {messages.map((msg) => {
            const isAi = msg.sender === 'ai';
            const matchedProducts = (msg.matchedProductIds || [])
              .map((id) => products.find((p) => p.id === id))
              .filter(Boolean) as Product[];

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isAi ? 'items-start' : 'items-end'} space-y-2.5 max-w-full`}
              >
                {/* Bubble */}
                <div
                  className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed max-w-[94%] sm:max-w-[85%] ${
                    msg.isError
                      ? 'bg-red-50 text-red-900 border border-red-200 rounded-tl-sm'
                      : isAi
                      ? 'bg-white text-gray-900 border border-gray-200 rounded-tl-sm'
                      : 'bg-gray-950 text-white rounded-tr-sm'
                  }`}
                >
                  {isAi && (
                    <div className="flex items-center gap-1.5 mb-1.5 text-[11px] font-semibold">
                      {msg.isError ? (
                        <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-pink-600" />
                      )}
                      <span className={msg.isError ? 'text-red-700' : 'text-pink-700'}>
                        {msg.isError ? 'সংযোগ সতর্কতা' : agentName}
                      </span>
                      <span className="text-[10px] text-gray-400 font-normal tabular-nums">
                        · {msg.timestamp}
                      </span>
                    </div>
                  )}

                  <p className="whitespace-pre-line">{msg.text}</p>

                  {/* Optional Comparison Box */}
                  {msg.comparison && msg.comparison.points && (
                    <div className="mt-3 p-3 bg-pink-50/70 border border-pink-100 rounded-xl space-y-1.5">
                      <div className="text-[11px] font-bold text-pink-900 flex items-center gap-1.5">
                        <Tag className="w-3 h-3 text-pink-600" />
                        <span>{msg.comparison.title || 'পণ্য তুলনা'}</span>
                      </div>
                      <ul className="space-y-1 text-[11px] text-gray-700">
                        {msg.comparison.points.map((pt, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-pink-500 font-bold">·</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Inline AI-Confirmed Order Receipt Card */}
                {isAi && msg.createdOrder && (
                  <div className="w-full max-w-[94%] sm:max-w-[85%] bg-white rounded-2xl border border-emerald-200 overflow-hidden">
                    <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-100 flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span className="text-xs font-bold text-emerald-950">
                          {msg.createdOrder.orderStatus === 'Confirmed'
                            ? 'অর্ডার সফলভাবে কনফার্ম হয়েছে'
                            : 'অর্ডার সফলভাবে গ্রহণ করা হয়েছে'}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono font-bold text-emerald-800 tabular-nums">
                        #{msg.createdOrder.orderNumber}
                      </span>
                    </div>

                    <div className="p-4 space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-gray-600">
                        <div>
                          <span className="text-gray-400 block">কাস্টমার ও ফোন</span>
                          <span className="font-semibold text-gray-900">
                            {msg.createdOrder.customerName} ·{' '}
                            <span className="tabular-nums">{msg.createdOrder.phone}</span>
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-400 block">ট্র্যাকিং কোড ও স্ট্যাটাস</span>
                          <span className="font-semibold text-gray-900 tabular-nums">
                            {msg.createdOrder.trackingCode} · {msg.createdOrder.orderStatus}
                          </span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-gray-400 block">ডেলিভারি ঠিকানা</span>
                          <span className="font-medium text-gray-900">
                            {msg.createdOrder.deliveryAddress}
                            {msg.createdOrder.area ? `, ${msg.createdOrder.area}` : ''}
                            {msg.createdOrder.city ? `, ${msg.createdOrder.city}` : ''}
                          </span>
                        </div>
                      </div>

                      {/* Ordered Items */}
                      {Array.isArray(msg.createdOrder.products) &&
                        msg.createdOrder.products.length > 0 && (
                          <div className="border-t border-gray-100 pt-2.5 space-y-1.5">
                            {msg.createdOrder.products.map((item, idx) => (
                              <div
                                key={`${item.productId}-${idx}`}
                                className="flex items-center justify-between gap-2 text-[11px]"
                              >
                                <div className="min-w-0">
                                  <span className="font-semibold text-gray-900">{item.name}</span>
                                  <span className="text-gray-500">
                                    {' '}
                                    ({item.color || 'Standard'} · {item.size || 'Free Size'} ×{' '}
                                    <span className="tabular-nums">{item.quantity}</span>)
                                  </span>
                                </div>
                                <span className="font-bold text-gray-900 tabular-nums shrink-0">
                                  {formatBDT(item.price * item.quantity)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                      {/* Totals */}
                      <div className="border-t border-gray-100 pt-2.5 space-y-1 text-[11px]">
                        <div className="flex justify-between text-gray-600">
                          <span>সাবটোটাল</span>
                          <span className="tabular-nums">{formatBDT(msg.createdOrder.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>ডেলিভারি চার্জ</span>
                          <span className="tabular-nums">
                            {msg.createdOrder.deliveryCharge === 0
                              ? 'ফ্রি (৳০)'
                              : formatBDT(msg.createdOrder.deliveryCharge)}
                          </span>
                        </div>
                        {msg.createdOrder.discount > 0 && (
                          <div className="flex justify-between text-emerald-700">
                            <span>ডিসকাউন্ট</span>
                            <span className="tabular-nums">
                              -{formatBDT(msg.createdOrder.discount)}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between text-xs font-extrabold text-gray-950 pt-1 border-t border-gray-100">
                          <span>সর্বমোট ({msg.createdOrder.paymentMethod})</span>
                          <span className="tabular-nums">{formatBDT(msg.createdOrder.totalAmount)}</span>
                        </div>
                      </div>

                      <div className="pt-1 flex items-center justify-end">
                        <button
                          onClick={() => {
                            onNavigate('order-details', msg.createdOrder);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-950 hover:bg-gray-800 text-white text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>অর্ডার ডিটেইলস দেখুন</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Inline Tracked Order Card */}
                {isAi && msg.trackedOrder && !msg.createdOrder && (
                  <div className="w-full max-w-[94%] sm:max-w-[85%] bg-white rounded-2xl border border-gray-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-gray-900">
                        <Truck className="w-4 h-4 text-gray-700" />
                        <span className="tabular-nums">#{msg.trackedOrder.orderNumber}</span>
                        <span className="text-gray-400">·</span>
                        <span className="text-emerald-700">{msg.trackedOrder.orderStatus}</span>
                      </div>
                      <p className="text-[11px] text-gray-600 tabular-nums">
                        ট্র্যাকিং: {msg.trackedOrder.trackingCode} · মোট:{' '}
                        {formatBDT(msg.trackedOrder.totalAmount)} · {msg.trackedOrder.paymentMethod}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        onNavigate('order-details', msg.trackedOrder);
                        onClose();
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-300 hover:border-gray-900 text-gray-900 text-[11px] font-bold transition-colors cursor-pointer shrink-0"
                    >
                      <span>বিস্তারিত দেখুন</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* Suggested Product Cards Grid */}
                {isAi && matchedProducts.length > 0 && (
                  <div className="w-full mt-1">
                    <p className="text-[11px] font-semibold text-gray-500 mb-2">
                      প্রস্তাবিত পণ্য ({matchedProducts.length}) · কালার ও সাইজ বেছে সরাসরি চ্যাটে অর্ডার বা কার্টে যোগ করুন
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                            className="bg-white rounded-2xl border border-gray-200 hover:border-gray-300 p-3 flex gap-3 transition-colors group"
                          >
                            {/* Product Image */}
                            <div
                              onClick={() => {
                                onSelectProduct(prod);
                                onClose();
                              }}
                              className="relative w-24 h-32 rounded-xl overflow-hidden bg-gray-50 shrink-0 cursor-pointer"
                            >
                              <SafeImage
                                src={prod.images?.[0]}
                                alt={prod.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                              {prod.discountPercentage > 0 && (
                                <span className="absolute top-1 left-1 bg-pink-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-md tabular-nums">
                                  -{prod.discountPercentage}%
                                </span>
                              )}
                            </div>

                            {/* Details */}
                            <div className="flex-1 flex flex-col justify-between min-w-0">
                              <div>
                                <div className="flex items-center justify-between gap-1 text-[10px]">
                                  <span className="text-pink-700 font-bold uppercase truncate">
                                    {prod.category}
                                  </span>
                                  <span
                                    className={`font-semibold tabular-nums shrink-0 ${
                                      inStock ? 'text-emerald-700' : 'text-red-600'
                                    }`}
                                  >
                                    {inStock ? `স্টকে ${prod.stockQuantity} পিস` : 'স্টক শেষ'}
                                  </span>
                                </div>

                                <h4
                                  onClick={() => {
                                    onSelectProduct(prod);
                                    onClose();
                                  }}
                                  className="text-xs font-bold text-gray-900 hover:text-pink-700 line-clamp-1 cursor-pointer mt-0.5"
                                  title={prod.name}
                                >
                                  {prod.name}
                                </h4>

                                <div className="flex items-center gap-2 mt-1 tabular-nums">
                                  <span className="text-sm font-extrabold text-gray-950">
                                    {formatBDT(prod.salePrice || prod.regularPrice)}
                                  </span>
                                  {prod.salePrice && prod.salePrice < prod.regularPrice && (
                                    <span className="text-[11px] text-gray-400 line-through">
                                      {formatBDT(prod.regularPrice)}
                                    </span>
                                  )}
                                </div>

                                {/* Color Selector */}
                                {availableColors.length > 0 && (
                                  <div className="mt-1.5 flex items-center gap-1 flex-wrap">
                                    <span className="text-[10px] text-gray-400">কালার:</span>
                                    {availableColors.slice(0, 4).map((clr) => (
                                      <button
                                        key={clr}
                                        type="button"
                                        onClick={() =>
                                          setSelectedColors((prev) => ({ ...prev, [prod.id]: clr }))
                                        }
                                        className={`text-[10px] px-1.5 py-0.5 rounded-md border transition-colors cursor-pointer ${
                                          selectedColor === clr
                                            ? 'bg-gray-950 text-white border-gray-950 font-semibold'
                                            : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                                        }`}
                                      >
                                        {clr}
                                      </button>
                                    ))}
                                  </div>
                                )}

                                {/* Size Selector */}
                                {availableSizes.length > 0 && (
                                  <div className="mt-1 flex items-center gap-1 flex-wrap">
                                    <span className="text-[10px] text-gray-400">সাইজ:</span>
                                    {availableSizes.slice(0, 4).map((sz) => (
                                      <button
                                        key={sz}
                                        type="button"
                                        onClick={() =>
                                          setSelectedSizes((prev) => ({ ...prev, [prod.id]: sz }))
                                        }
                                        className={`text-[10px] px-1.5 py-0.5 rounded-md border transition-colors cursor-pointer ${
                                          selectedSize === sz
                                            ? 'bg-gray-950 text-white border-gray-950 font-semibold'
                                            : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                                        }`}
                                      >
                                        {sz}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Action Buttons */}
                              <div className="flex items-center gap-1.5 mt-2.5 pt-2 border-t border-gray-100">
                                {autopilotEnabled && autoConfirmChatOrders && inStock && (
                                  <button
                                    type="button"
                                    onClick={() => handleOrderInChat(prod)}
                                    disabled={loading}
                                    className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-bold transition-colors cursor-pointer"
                                  >
                                    <MessageSquarePlus className="w-3 h-3 shrink-0" />
                                    <span className="truncate">চ্যাটে অর্ডার</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleAddToCart(prod)}
                                  disabled={!inStock}
                                  className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl text-[10px] font-bold transition-colors ${
                                    isAdded
                                      ? 'bg-emerald-600 text-white'
                                      : inStock
                                      ? 'bg-gray-950 hover:bg-gray-800 text-white cursor-pointer'
                                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                  }`}
                                >
                                  {isAdded ? (
                                    <>
                                      <Check className="w-3 h-3 shrink-0" />
                                      <span>যোগ হয়েছে</span>
                                    </>
                                  ) : (
                                    <>
                                      <ShoppingBag className="w-3 h-3 shrink-0" />
                                      <span>{inStock ? 'কার্টে যোগ' : 'স্টক শেষ'}</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectProduct(prod);
                                    onClose();
                                  }}
                                  className="p-1.5 text-gray-500 hover:text-black rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                                  title="বিস্তারিত দেখুন"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quick Reply Chips */}
                {isAi && msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5 max-w-[95%]">
                    {msg.suggestions.map((sug, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSend(sug)}
                        disabled={loading}
                        className="text-[11px] bg-white hover:bg-gray-100 text-gray-700 hover:text-gray-950 px-3 py-1.5 rounded-xl border border-gray-200 transition-colors cursor-pointer"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Typing Indicator */}
          {loading && (
            <div className="flex items-center gap-2 p-3 bg-white rounded-2xl w-fit border border-gray-200 text-xs text-gray-600">
              <Sparkles className="w-4 h-4 text-pink-600 animate-spin" />
              <span>{agentName} রিপ্লাই লিখছে ও লাইভ স্টক যাচাই করছে...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Status & Cart Shortcut Bar */}
        <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 flex items-center justify-between gap-2 text-[11px] text-gray-600">
          <div className="flex items-center gap-1.5 min-w-0">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">
              {autopilotEnabled && autoConfirmChatOrders
                ? 'AI অটোপাইলট সক্রিয়: লাইভ প্রোডাক্ট, ডেলিভারি চার্জ ও সরাসরি চ্যাটে অর্ডার কনফার্মেশন'
                : 'লাইভ ক্যাটালগ, স্টক ও ডেলিভারি সহায়তা'}
            </span>
          </div>

          {cartItemCount > 0 && (
            <button
              onClick={() => {
                onClose();
                onNavigate('checkout');
              }}
              className="flex items-center gap-1 font-bold text-pink-700 hover:text-pink-800 cursor-pointer shrink-0 tabular-nums"
            >
              <span>চেকআউট ({cartItemCount})</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-white border-t border-gray-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(query);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                placeholder="পণ্য, দাম, কালার, সাইজ, ডেলিভারি চার্জ জানতে বা অর্ডার করতে লিখুন..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={loading}
                className="w-full bg-[#F3F4F6] hover:bg-gray-100 focus:bg-white text-gray-900 text-xs sm:text-sm rounded-2xl pl-4 pr-10 py-3 border border-transparent focus:border-gray-900 focus:outline-none transition-all"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black p-0.5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={!query.trim() || loading}
              className={`p-3 rounded-2xl flex items-center justify-center transition-colors ${
                query.trim() && !loading
                  ? 'bg-gray-950 text-white hover:bg-gray-800 cursor-pointer'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
