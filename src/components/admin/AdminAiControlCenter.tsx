import React, { useState, useEffect, useCallback } from 'react';
import { useStore } from '../../context/StoreContext';
import { AiActionProposal, AiAutopilotConfig } from '../../types';
import { formatBDT } from '../../utils/formatters';
import {
  Sparkles,
  Send,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Activity,
  Terminal,
  FileCheck,
  X,
  History,
  Check,
  RefreshCw,
  Bot,
  Save,
  MessageSquare,
  PackageCheck,
  Truck,
  Layers,
  Tag,
  Sliders,
} from 'lucide-react';

interface AdminAiControlCenterProps {
  onOpenCustomerAi?: () => void;
}

interface LiveKnowledgeSummary {
  activeProductsCount: number;
  totalStockUnits: number;
  categoriesCount: number;
  categories: string[];
  insideDhakaDeliveryCharge: number;
  outsideDhakaDeliveryCharge: number;
  freeShippingThreshold: number;
  activeCouponsCount: number;
  aiOrdersHandled: number;
  geminiConnected: boolean;
}

interface AiChatActivityLog {
  id: string;
  timestamp: string;
  customerQuery: string;
  aiReply: string;
  matchedProductCount: number;
  orderCreated?: {
    orderId: string;
    orderNumber: string;
    customerName: string;
    phone: string;
    totalAmount: number;
    orderStatus: string;
  } | null;
  toolsUsed: string[];
}

const DEFAULT_AUTOPILOT: AiAutopilotConfig = {
  enabled: true,
  agentName: 'তাসনিয়া — Ibraat’s AI শপিং অ্যাসিস্ট্যান্ট',
  autoReplyEnabled: true,
  autoConfirmChatOrders: true,
  autoConfirmStorefrontCodOrders: true,
  chatOrderDefaultStatus: 'Confirmed',
  autoTrackInventoryAndPrices: true,
  autoShareDeliveryRates: true,
  tone: 'friendly_human',
  welcomeMessage:
    'আসসালামু আলাইকুম! আমি তাসনিয়া, Ibraat’s Collection থেকে বলছি। আপনি কোন ধরনের পোশাক, শাড়ি, জুয়েলারি, ব্যাগ বা মেকআপ খুঁজছেন বলুন—দাম, কালার, সাইজ, স্টক আর ডেলিভারি চার্জ সব জানিয়ে দেব, আর পছন্দ হলে এখানেই আপনার অর্ডার কনফার্ম করে দেব!',
  areaDeliveryNotes:
    'ঢাকা সিটির ভেতরে (মিরপুর, উত্তরা, ধানমন্ডি, গুলশান, বনানী, বাড্ডা, ভাটারা, মোহাম্মদপুর, মতিঝিল, যাত্রাবাড়ী ইত্যাদি) হোম ডেলিভারি চার্জ ৬০ টাকা (২৪–৪৮ ঘণ্টা)। ঢাকার বাইরে সারাদেশে (চট্টগ্রাম, সিলেট, খুলনা, রাজশাহী, গাজীপুর, সাভার, নারায়ণগঞ্জসহ ৬৪ জেলা) হোম ডেলিভারি চার্জ ১২০ টাকা (২–৪ দিন)। ৳৩,০০০ বা তার বেশি অর্ডারে সম্পূর্ণ ফ্রি ডেলিভারি!',
  customInstructions:
    'কাস্টমারের সাথে খুব আন্তরিকভাবে একজন অভিজ্ঞ বাংলাদেশি বুটিক সেলসপার্সনের মতো কথা বলুন। অর্ডার নেওয়ার সময় কাস্টমারের নাম, ১১ ডিজিটের মোবাইল নাম্বার, সম্পূর্ণ ঠিকানা, জেলা/এলাকা এবং পণ্যের কালার ও সাইজ নিশ্চিত হয়ে তবেই অর্ডার কনফার্ম করুন। ক্যাশ অন ডেলিভারি (COD) সবচেয়ে সহজ অপশন হিসেবে জানান।',
};

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
  description: string;
}> = ({ checked, onChange, disabled, label, description }) => (
  <div className="flex items-start justify-between gap-4 py-3.5 border-b border-gray-100 last:border-b-0">
    <div className="space-y-0.5 min-w-0">
      <p className="text-xs sm:text-sm font-semibold text-gray-900">{label}</p>
      <p className="text-[11px] text-gray-500 leading-relaxed">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer focus:outline-none ${
        checked ? 'bg-gray-950' : 'bg-gray-200'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

export const AdminAiControlCenter: React.FC<AdminAiControlCenterProps> = ({
  onOpenCustomerAi,
}) => {
  const {
    currentUser,
    products,
    categories,
    settings,
    coupons,
    banners,
    orders,
    updateProduct,
    updateSettings,
    addCoupon,
    addBanner,
    auditLogs,
    addAuditLog,
    rollbackAction,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'autopilot' | 'chat' | 'diagnostics' | 'audit'>(
    'autopilot'
  );
  const [commandInput, setCommandInput] = useState('');
  const [processing, setProcessing] = useState(false);

  // AI Autopilot state
  const [autopilotForm, setAutopilotForm] = useState<AiAutopilotConfig>({
    ...DEFAULT_AUTOPILOT,
    ...(settings.aiAutopilot || {}),
  });
  const [liveKnowledge, setLiveKnowledge] = useState<LiveKnowledgeSummary | null>(null);
  const [recentChatLogs, setRecentChatLogs] = useState<AiChatActivityLog[]>([]);
  const [loadingAutopilot, setLoadingAutopilot] = useState(false);
  const [savingAutopilot, setSavingAutopilot] = useState(false);

  // Command chat state
  const [proposals, setProposals] = useState<AiActionProposal[]>([]);
  const [executedProposalIds, setExecutedProposalIds] = useState<Record<string, boolean>>({});

  // Diagnostics state
  const [diagnosticReport, setDiagnosticReport] = useState<any>(null);
  const [runningDiagnostics, setRunningDiagnostics] = useState(false);

  const sampleCommands = [
    'ঢাকার ভেতরে ডেলিভারি চার্জ ৮০ টাকা এবং ঢাকার বাইরে ১৩০ টাকা করো',
    'জামদানি শাড়ির স্টক ১৫ পিস এবং অফার প্রাইস ২৫০০ টাকা করো',
    'EID25 কুপন কোড ২৫% ডিসকাউন্টে সক্রিয় করো',
    'নতুন ব্যানার তৈরি করো: "Summer Eid Fashion Collection"',
    'সব স্টক, ফেইল্ড পেমেন্ট এবং সিস্টেম ডায়াগনস্টিক চেক করো',
  ];

  const fetchAutopilotState = useCallback(async () => {
    setLoadingAutopilot(true);
    try {
      const res = await fetch('/api/ai/autopilot/config');
      const data = await res.json();
      if (data.success) {
        if (data.config) {
          setAutopilotForm((prev) => ({
            ...DEFAULT_AUTOPILOT,
            ...prev,
            ...data.config,
          }));
        }
        if (data.liveKnowledge) {
          setLiveKnowledge(data.liveKnowledge);
        }
        if (Array.isArray(data.recentChatLogs)) {
          setRecentChatLogs(data.recentChatLogs);
        }
      }
    } catch (e) {
      console.warn('Autopilot config fetch warning:', e);
    } finally {
      setLoadingAutopilot(false);
    }
  }, []);

  const runDiagnostics = async () => {
    setRunningDiagnostics(true);
    try {
      const res = await fetch('/api/ai/diagnostics');
      const data = await res.json();
      if (data.success) {
        setDiagnosticReport(data);
      }
    } catch (e: any) {
      console.warn('Diagnostics fetch warning:', e);
    } finally {
      setRunningDiagnostics(false);
    }
  };

  useEffect(() => {
    fetchAutopilotState();
    runDiagnostics();
  }, [fetchAutopilotState]);

  const handleSaveAutopilot = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingAutopilot(true);
    try {
      const payload: AiAutopilotConfig = {
        ...autopilotForm,
        updatedAt: new Date().toISOString(),
      };

      const res = await fetch('/api/ai/autopilot/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'অটোপাইলট সেটিংস সেভ করতে ব্যর্থ হয়েছে');
      }

      await updateSettings({ aiAutopilot: data.config || payload });
      await addAuditLog({
        action: 'UPDATE_SETTINGS',
        targetName: 'AI Autopilot Settings',
        performedBy: currentUser?.email || 'admin',
        summary: `AI Autopilot ${payload.enabled ? 'সক্রিয়' : 'নিষ্ক্রিয়'} ও অটো-অর্ডার সেটিংস আপডেট করা হয়েছে`,
        details: payload,
      });

      showToast('AI অটোপাইলট ও অটো-অর্ডার সেটিংস সফলভাবে সেভ হয়েছে!', 'success');
      fetchAutopilotState();
    } catch (err: any) {
      showToast(err?.message || 'সেটিংস সেভ করতে সমস্যা হয়েছে', 'error');
    } finally {
      setSavingAutopilot(false);
    }
  };

  const handleSendCommand = async (cmdText: string) => {
    const text = cmdText.trim();
    if (!text || processing) return;

    setProcessing(true);
    setCommandInput('');

    try {
      const response = await fetch('/api/ai/admin-command', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-email': currentUser?.email || 'ibraatscollection444@gmail.com',
        },
        body: JSON.stringify({
          command: text,
          catalogContext: {
            products: products.slice(0, 30),
            categories,
            settings,
            coupons,
            banners,
            orders,
          },
        }),
      });

      const data = await response.json();

      if (data.success && data.proposal) {
        setProposals((prev) => [data.proposal, ...prev]);
        showToast('নতুন AI অ্যাকশন প্রস্তাব প্রস্তুত করা হয়েছে!', 'info');

        if (data.proposal.action === 'DIAGNOSTIC_CHECK') {
          runDiagnostics();
        }
      } else {
        throw new Error(data.error || 'Could not understand command');
      }
    } catch (err: any) {
      showToast(`কমান্ড প্রক্রিয়াকরণে সমস্যা: ${err.message || 'Error'}`, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleApplyProposal = async (prop: AiActionProposal) => {
    try {
      let previousStateToRecord: any = null;

      if (prop.action === 'UPDATE_SETTINGS' && prop.payload) {
        previousStateToRecord = { ...settings };
        await updateSettings(prop.payload);
      } else if (prop.action === 'UPDATE_STOCK' && prop.targetId && prop.payload) {
        const prod = products.find((p) => p.id === prop.targetId) || products[0];
        previousStateToRecord = { stockQuantity: prod.stockQuantity };
        await updateProduct(prod.id, prop.payload);
      } else if (prop.action === 'UPDATE_PRICE' && prop.targetId && prop.payload) {
        const prod = products.find((p) => p.id === prop.targetId) || products[0];
        previousStateToRecord = { salePrice: prod.salePrice || prod.regularPrice };
        await updateProduct(prod.id, prop.payload);
      } else if (prop.action === 'CREATE_COUPON' && prop.payload) {
        previousStateToRecord = { couponCode: prop.payload.code };
        addCoupon(prop.payload);
      } else if (prop.action === 'CREATE_BANNER' && prop.payload) {
        addBanner(prop.payload);
      } else if (prop.action === 'DIAGNOSTIC_CHECK') {
        await runDiagnostics();
      }

      await addAuditLog({
        action: prop.action,
        targetId: prop.targetId,
        targetName: prop.targetName,
        performedBy: currentUser?.email || 'admin',
        summary: prop.summary,
        details: prop.payload,
        previousState: prop.rollbackPayload || previousStateToRecord,
        canRollback: Boolean(prop.rollbackPayload || previousStateToRecord),
      });

      setExecutedProposalIds((prev) => ({ ...prev, [prop.id]: true }));
      showToast('অ্যাকশন সফলভাবে প্রয়োগ করা হয়েছে এবং অডিট লগে সেভ হয়েছে!', 'success');
    } catch (err: any) {
      showToast(`প্রয়োগ করতে ব্যর্থ: ${err.message}`, 'error');
    }
  };

  const activeProductsCount =
    liveKnowledge?.activeProductsCount ??
    products.filter((p) => p.status === 'active').length;
  const totalStockUnits =
    liveKnowledge?.totalStockUnits ??
    products
      .filter((p) => p.status === 'active')
      .reduce((sum, p) => sum + Math.max(0, Number(p.stockQuantity || 0)), 0);
  const insideDhakaFee =
    liveKnowledge?.insideDhakaDeliveryCharge ?? settings.insideDhakaDeliveryCharge ?? 60;
  const outsideDhakaFee =
    liveKnowledge?.outsideDhakaDeliveryCharge ?? settings.outsideDhakaDeliveryCharge ?? 120;
  const freeShippingMin =
    liveKnowledge?.freeShippingThreshold ?? settings.freeShippingThreshold ?? 3000;
  const activeCouponsCount =
    liveKnowledge?.activeCouponsCount ?? coupons.filter((c) => c.active !== false).length;

  const aiHandledOrders = orders.filter((o) => o.aiHandled || o.placedVia === 'ai_chat');
  const aiOrdersCount = Math.max(liveKnowledge?.aiOrdersHandled ?? 0, aiHandledOrders.length);
  const lowStockCount = products.filter((p) => p.stockQuantity <= 5 && p.status === 'active').length;
  const pendingOrdersCount = orders.filter((o) => o.orderStatus === 'Pending').length;

  const toolLabelMap: Record<string, string> = {
    check_delivery_charge: 'ডেলিভারি রেট',
    show_recommended_products: 'প্রোডাক্ট সাজেশন',
    place_and_confirm_order: 'অর্ডার কনফার্ম',
    track_customer_order: 'অর্ডার ট্র্যাকিং',
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Banner Header */}
      <div className="bg-gray-950 rounded-2xl p-6 sm:p-7 text-white border border-gray-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-[11px] text-gray-300 font-medium">
              <Bot className="w-4 h-4 text-pink-400" />
              <span className="uppercase tracking-wider text-pink-300 font-bold">
                Autonomous Store AI &amp; Control Center
              </span>
              <span className="text-gray-500">·</span>
              <span>{currentUser?.email || 'Admin'}</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              AI অটোপাইলট, অটো-অর্ডার ও কন্ট্রোল সেন্টার
            </h1>
            <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
              আপনার অ্যাপের সব প্রোডাক্ট, স্টক, প্রাইস, কালার, সাইজ ও এলাকাভিত্তিক হোম ডেলিভারি চার্জ AI নিজে ট্র্যাক করে কাস্টমারের সাথে মানুষের মতো কথা বলবে এবং সরাসরি চ্যাটে অর্ডার কনফার্ম করবে।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenCustomerAi && (
              <button
                type="button"
                onClick={onOpenCustomerAi}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>লাইভ কাস্টমার AI টেস্ট করুন</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                fetchAutopilotState();
                runDiagnostics();
              }}
              disabled={loadingAutopilot}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAutopilot ? 'animate-spin' : ''}`} />
              <span>রিফ্রেশ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('autopilot')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'autopilot'
              ? 'bg-gray-950 text-white'
              : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>AI অটোপাইলট ও অটো-অর্ডার সেটিংস</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'chat'
              ? 'bg-gray-950 text-white'
              : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
          }`}
        >
          <Terminal className="w-4 h-4" />
          <span>অ্যাডমিন কমান্ড কনসোল</span>
          {proposals.length > 0 && (
            <span className="text-[10px] tabular-nums bg-pink-600 text-white px-1.5 py-0.5 rounded-md">
              {proposals.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('diagnostics')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'diagnostics'
              ? 'bg-gray-950 text-white'
              : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>সিস্টেম ডায়াগনস্টিক</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'audit'
              ? 'bg-gray-950 text-white'
              : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
          }`}
        >
          <History className="w-4 h-4" />
          <span>অডিট লগ ও রোলব্যাক</span>
          {auditLogs.length > 0 && (
            <span className="text-[10px] tabular-nums bg-gray-200 text-gray-800 px-1.5 py-0.5 rounded-md">
              {auditLogs.length}
            </span>
          )}
        </button>
      </div>

      {/* TAB 0: AI AUTOPILOT & AUTONOMOUS ORDER SETTINGS */}
      {activeTab === 'autopilot' && (
        <div className="space-y-6">
          {/* Live Store Knowledge Sync KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-1.5">
              <div className="flex items-center justify-between text-gray-500">
                <span className="text-[11px] font-semibold">লাইভ প্রোডাক্ট ও স্টক নলেজ</span>
                <Layers className="w-4 h-4 text-gray-400" />
              </div>
              <p className="text-2xl font-extrabold text-gray-950 tabular-nums">
                {activeProductsCount} <span className="text-xs font-semibold text-gray-500">পণ্য</span>
              </p>
              <p className="text-[11px] text-gray-500 tabular-nums">
                মোট স্টক {totalStockUnits} পিস · কালার, সাইজ ও প্রাইস সিঙ্কড
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-1.5">
              <div className="flex items-center justify-between text-gray-500">
                <span className="text-[11px] font-semibold">এলাকাভিত্তিক ডেলিভারি রেট</span>
                <Truck className="w-4 h-4 text-gray-400" />
              </div>
              <p className="text-2xl font-extrabold text-gray-950 tabular-nums">
                {formatBDT(insideDhakaFee)}{' '}
                <span className="text-sm font-semibold text-gray-400">/</span>{' '}
                {formatBDT(outsideDhakaFee)}
              </p>
              <p className="text-[11px] text-gray-500 tabular-nums">
                ঢাকা সিটি · বাইরে · ফ্রি ডেলিভারি {formatBDT(freeShippingMin)}+
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-1.5">
              <div className="flex items-center justify-between text-gray-500">
                <span className="text-[11px] font-semibold">কুপন ও ক্যাটাগরি নলেজ</span>
                <Tag className="w-4 h-4 text-gray-400" />
              </div>
              <p className="text-2xl font-extrabold text-gray-950 tabular-nums">
                {activeCouponsCount}{' '}
                <span className="text-xs font-semibold text-gray-500">সক্রিয় কুপন</span>
              </p>
              <p className="text-[11px] text-gray-500 tabular-nums">
                {liveKnowledge?.categoriesCount ?? categories.length} টি ক্যাটাগরি · অটো-ডিসকাউন্ট হিসাব
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-1.5">
              <div className="flex items-center justify-between text-gray-500">
                <span className="text-[11px] font-semibold">AI পরিচালিত অর্ডার</span>
                <PackageCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-extrabold text-gray-950 tabular-nums">
                {aiOrdersCount} <span className="text-xs font-semibold text-gray-500">টি অর্ডার</span>
              </p>
              <p className="text-[11px] text-emerald-700 font-medium">
                {autopilotForm.enabled ? 'অটোপাইলট সক্রিয় আছে' : 'অটোপাইলট বন্ধ আছে'}
                {liveKnowledge
                  ? liveKnowledge.geminiConnected
                    ? ' · AI ইঞ্জিন সংযুক্ত'
                    : ' · API কী অনুপস্থিত'
                  : ''}
              </p>
            </div>
          </div>

          {/* Main Grid: Settings Form (2 cols) + Live Activity Monitor (1 col) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Settings Form */}
            <form onSubmit={handleSaveAutopilot} className="lg:col-span-2 space-y-5">
              {/* Automation Switches Card */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-gray-100">
                  <div>
                    <h2 className="text-base font-bold text-gray-950">
                      অটোনোমাস AI অটোপাইলট কন্ট্রোল
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      কাস্টমারের রিপ্লে, প্রোডাক্ট সাজেশন এবং অটো অর্ডার কনফার্মেশন এখান থেকে নিয়ন্ত্রণ করুন
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                      autopilotForm.enabled
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-gray-100 text-gray-600 border border-gray-200'
                    }`}
                  >
                    {autopilotForm.enabled ? 'চালু আছে' : 'বন্ধ আছে'}
                  </span>
                </div>

                <div className="divide-y divide-gray-100">
                  <ToggleSwitch
                    checked={autopilotForm.enabled}
                    onChange={(v) => setAutopilotForm((prev) => ({ ...prev, enabled: v }))}
                    label="AI অটোপাইলট মোড (Master Autopilot)"
                    description="চালু থাকলে AI নিজেই কাস্টমারের সব প্রশ্ন, প্রোডাক্ট সাজেশন এবং অর্ডার কনফার্মেশন পরিচালনা করবে।"
                  />

                  <ToggleSwitch
                    checked={autopilotForm.autoReplyEnabled}
                    disabled={!autopilotForm.enabled}
                    onChange={(v) => setAutopilotForm((prev) => ({ ...prev, autoReplyEnabled: v }))}
                    label="কাস্টমার চ্যাটে মানুষের মতো অটো-রিপ্লে"
                    description="বাংলা, বাংলিশ ও ইংরেজিতে কাস্টমারের চাহিদা বুঝে একজন অভিজ্ঞ সেলসপার্সনের মতো উত্তর ও পণ্য সাজেশন দেবে।"
                  />

                  <ToggleSwitch
                    checked={autopilotForm.autoConfirmChatOrders}
                    disabled={!autopilotForm.enabled}
                    onChange={(v) =>
                      setAutopilotForm((prev) => ({ ...prev, autoConfirmChatOrders: v }))
                    }
                    label="চ্যাটে সরাসরি অর্ডার নেওয়া ও কনফার্ম করা"
                    description="কাস্টমারের নাম, ফোন, ঠিকানা, কালার ও সাইজ জেনে AI নিজেই অর্ডার সেভ করবে, স্টক কমাবে এবং কনফার্মেশন রিসিপ্ট দেবে।"
                  />

                  {autopilotForm.autoConfirmChatOrders && autopilotForm.enabled && (
                    <div className="py-3.5 pl-4 bg-gray-50/70 rounded-xl my-2 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-gray-900">
                          চ্যাট অর্ডারের ডিফল্ট স্ট্যাটাস
                        </p>
                        <p className="text-[11px] text-gray-500">
                          AI চ্যাট থেকে আসা অর্ডার সরাসরি Confirmed হবে নাকি Pending হিসেবে থাকবে
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setAutopilotForm((prev) => ({
                              ...prev,
                              chatOrderDefaultStatus: 'Confirmed',
                            }))
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            autopilotForm.chatOrderDefaultStatus === 'Confirmed'
                              ? 'bg-gray-950 text-white border-gray-950'
                              : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                          }`}
                        >
                          অটো Confirmed
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAutopilotForm((prev) => ({
                              ...prev,
                              chatOrderDefaultStatus: 'Pending',
                            }))
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            autopilotForm.chatOrderDefaultStatus === 'Pending'
                              ? 'bg-gray-950 text-white border-gray-950'
                              : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                          }`}
                        >
                          Pending রিভিউ
                        </button>
                      </div>
                    </div>
                  )}

                  <ToggleSwitch
                    checked={autopilotForm.autoConfirmStorefrontCodOrders}
                    disabled={!autopilotForm.enabled}
                    onChange={(v) =>
                      setAutopilotForm((prev) => ({
                        ...prev,
                        autoConfirmStorefrontCodOrders: v,
                      }))
                    }
                    label="ওয়েবসাইটের ক্যাশ অন ডেলিভারি (COD) অর্ডার অটো-কনফার্ম"
                    description="স্টোরফ্রন্ট চেকআউট থেকে আসা ক্যাশ অন ডেলিভারি অর্ডারগুলোও AI স্বয়ংক্রিয়ভাবে Confirmed স্ট্যাটাসে নিয়ে যাবে।"
                  />

                  <ToggleSwitch
                    checked={autopilotForm.autoTrackInventoryAndPrices}
                    disabled={!autopilotForm.enabled}
                    onChange={(v) =>
                      setAutopilotForm((prev) => ({
                        ...prev,
                        autoTrackInventoryAndPrices: v,
                      }))
                    }
                    label="লাইভ প্রোডাক্ট, স্টক, প্রাইস, কালার ও সাইজ অটো-সিঙ্ক"
                    description="প্রতিটি নতুন প্রোডাক্ট, স্টক পরিবর্তন বা অফার প্রাইস আপডেট সাথে সাথে AI-এর নলেজে যুক্ত হবে।"
                  />

                  <ToggleSwitch
                    checked={autopilotForm.autoShareDeliveryRates}
                    disabled={!autopilotForm.enabled}
                    onChange={(v) =>
                      setAutopilotForm((prev) => ({ ...prev, autoShareDeliveryRates: v }))
                    }
                    label="এলাকাভিত্তিক ডেলিভারি চার্জ অটো-ক্যালকুলেশন"
                    description="কাস্টমারের থানা বা জেলা অনুযায়ী ঢাকা সিটি (৳৬০) বনাম ঢাকার বাইরে (৳১২০) এবং ফ্রি ডেলিভারি নিজেই হিসাব করবে।"
                  />
                </div>
              </div>

              {/* Persona, Delivery Rules & Custom Instructions Card */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-gray-950">
                    AI সেলসপার্সন ব্যক্তিত্ব ও ডেলিভারি নির্দেশিকা
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    AI কীভাবে কাস্টমারের সাথে কথা বলবে এবং কোন এলাকায় কত ডেলিভারি সময়/চার্জ বলবে তা কাস্টমাইজ করুন
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-800 block">
                      AI সেলসপার্সনের নাম
                    </label>
                    <input
                      type="text"
                      value={autopilotForm.agentName}
                      onChange={(e) =>
                        setAutopilotForm((prev) => ({ ...prev, agentName: e.target.value }))
                      }
                      placeholder="যেমন: তাসনিয়া — Ibraat’s AI অ্যাসিস্ট্যান্ট"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none bg-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-800 block">
                      কথা বলার ধরন (Conversation Tone)
                    </label>
                    <select
                      value={autopilotForm.tone}
                      onChange={(e) =>
                        setAutopilotForm((prev) => ({
                          ...prev,
                          tone: e.target.value as AiAutopilotConfig['tone'],
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none bg-white"
                    >
                      <option value="friendly_human">আন্তরিক ও মানুষের মতো (Friendly Human)</option>
                      <option value="luxury_boutique">প্রিমিয়াম বুটিক স্টাইল (Luxury Boutique)</option>
                      <option value="fast_sales">দ্রুত সেলস ও অর্ডার ক্লোজিং (Fast Sales)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-800 block">
                    স্বাগতম মেসেজ (Customer Welcome Greeting)
                  </label>
                  <textarea
                    rows={2}
                    value={autopilotForm.welcomeMessage}
                    onChange={(e) =>
                      setAutopilotForm((prev) => ({ ...prev, welcomeMessage: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none bg-white resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-800 block">
                    এলাকাভিত্তিক হোম ডেলিভারি চার্জ ও সময় নির্দেশিকা
                  </label>
                  <textarea
                    rows={3}
                    value={autopilotForm.areaDeliveryNotes}
                    onChange={(e) =>
                      setAutopilotForm((prev) => ({ ...prev, areaDeliveryNotes: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none bg-white resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-800 block">
                    অতিরিক্ত শপ নীতিমালা ও AI নির্দেশনা (Custom Instructions)
                  </label>
                  <textarea
                    rows={3}
                    value={autopilotForm.customInstructions}
                    onChange={(e) =>
                      setAutopilotForm((prev) => ({
                        ...prev,
                        customInstructions: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none bg-white resize-none"
                  />
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100">
                  <p className="text-[11px] text-gray-500">
                    সেভ করার সাথে সাথেই কাস্টমার চ্যাট ও অটো-অর্ডার ইঞ্জিন নতুন নিয়ম অনুযায়ী কাজ করবে।
                  </p>
                  <button
                    type="submit"
                    disabled={savingAutopilot}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-950 hover:bg-gray-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {savingAutopilot ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>সেভ হচ্ছে...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        <span>অটোপাইলট সেটিংস সেভ করুন</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>

            {/* Right Col: Live AI Conversation Monitor */}
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-gray-950">সাম্প্রতিক AI কাস্টমার চ্যাট</h3>
                    <p className="text-[11px] text-gray-500">
                      AI কীভাবে রিপ্লাই ও অর্ডার হ্যান্ডেল করছে
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fetchAutopilotState}
                    disabled={loadingAutopilot}
                    className="p-1.5 text-gray-500 hover:text-gray-950 rounded-lg hover:bg-gray-100 cursor-pointer"
                    title="Refresh Logs"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingAutopilot ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {recentChatLogs.length === 0 ? (
                  <div className="py-8 text-center space-y-2 border border-dashed border-gray-200 rounded-xl px-4">
                    <MessageSquare className="w-6 h-6 text-gray-300 mx-auto" />
                    <p className="text-xs font-semibold text-gray-700">
                      এখনও কোনো চ্যাট লগ জমা হয়নি
                    </p>
                    <p className="text-[11px] text-gray-500">
                      কাস্টমার AI-কে মেসেজ দিলে বা আপনি লাইভ টেস্ট করলে এখানে কথোপকথন দেখাবে।
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                    {recentChatLogs.slice(0, 12).map((log) => (
                      <div
                        key={log.id}
                        className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/70 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] text-gray-500 tabular-nums">
                          <span>
                            {new Date(log.timestamp).toLocaleString('bn-BD', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </span>
                          {log.orderCreated && (
                            <span className="text-emerald-700 font-bold">
                              অর্ডার #{log.orderCreated.orderNumber}
                            </span>
                          )}
                        </div>

                        <p className="text-xs font-semibold text-gray-900 line-clamp-2">
                          কাস্টমার: {log.customerQuery}
                        </p>
                        <p className="text-[11px] text-gray-600 line-clamp-3 leading-relaxed">
                          AI: {log.aiReply}
                        </p>

                        {(log.toolsUsed.length > 0 || log.orderCreated) && (
                          <div className="text-[10px] text-gray-500 pt-1 border-t border-gray-200/70 flex flex-wrap gap-x-2 gap-y-0.5">
                            {log.toolsUsed.map((t) => (
                              <span key={t} className="font-medium text-gray-700">
                                · {toolLabelMap[t] || t}
                              </span>
                            ))}
                            {log.orderCreated && (
                              <span className="font-semibold text-emerald-700 tabular-nums">
                                · {formatBDT(log.orderCreated.totalAmount)} ({log.orderCreated.orderStatus})
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Table: AI-Confirmed & AI-Handled Orders */}
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-gray-950">
                  AI কনফার্মকৃত ও চ্যাট অর্ডার তালিকা ({aiHandledOrders.length})
                </h3>
                <p className="text-[11px] text-gray-500">
                  AI চ্যাট থেকে সরাসরি নেওয়া বা অটোপাইলটে কনফার্ম হওয়া অর্ডারসমূহ
                </p>
              </div>
            </div>

            {aiHandledOrders.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500">
                এখনও AI অটোপাইলটের মাধ্যমে কোনো অর্ডার সম্পন্ন হয়নি। কাস্টমার চ্যাট থেকে অর্ডার করলেই এখানে যুক্ত হবে।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50 text-[11px] text-gray-500 font-semibold">
                      <th className="py-3 px-4">অর্ডার নং</th>
                      <th className="py-3 px-4">কাস্টমার ও ফোন</th>
                      <th className="py-3 px-4">এলাকা</th>
                      <th className="py-3 px-4">উৎস</th>
                      <th className="py-3 px-4 text-right">মোট টাকা</th>
                      <th className="py-3 px-4">স্ট্যাটাস</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {aiHandledOrders.slice(0, 15).map((ord) => (
                      <tr key={ord.id} className="hover:bg-gray-50/70">
                        <td className="py-3 px-4 font-mono font-bold text-gray-900 tabular-nums">
                          #{ord.orderNumber}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-gray-900">{ord.customerName}</div>
                          <div className="text-[11px] text-gray-500 tabular-nums">{ord.phone}</div>
                        </td>
                        <td className="py-3 px-4 text-gray-700">
                          {ord.area ? `${ord.area}, ` : ''}
                          {ord.city || ord.district || 'Bangladesh'}
                        </td>
                        <td className="py-3 px-4 text-gray-600">
                          {ord.placedVia === 'ai_chat' ? 'AI চ্যাট অর্ডার' : 'COD অটো-কনফার্ম'}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-gray-950 tabular-nums">
                          {formatBDT(ord.totalAmount)}
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-[11px] font-bold text-emerald-700">
                            {ord.orderStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: AI COMMAND CHAT & PROPOSALS */}
      {activeTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white rounded-2xl p-5 border border-gray-200 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-900">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-gray-900">অ্যাডমিন কমান্ড দিন</h3>
                    <p className="text-[11px] text-gray-500">
                      প্রাকৃতিক ভাষায় লিখুন; পরিবর্তনের আগে অবশ্যই নিশ্চিতকরণ চাওয়া হবে
                    </p>
                  </div>
                </div>

                <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Zero-Mistake Guard
                </span>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendCommand(commandInput);
                }}
                className="space-y-3"
              >
                <div className="relative">
                  <textarea
                    rows={3}
                    placeholder="যেমন: ঢাকার ডেলিভারি চার্জ ৮০ টাকা এবং ঢাকার বাইরে ১৩০ টাকা করো... অথবা Jamdani শাড়ির স্টক ১৫ এবং অফার প্রাইস ২৫০০ টাকা করো..."
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    disabled={processing}
                    className="w-full bg-[#F9FAFB] hover:bg-gray-100 focus:bg-white text-gray-900 text-xs sm:text-sm rounded-xl p-4 border border-gray-200 focus:border-gray-950 focus:outline-none transition-all resize-none"
                  />
                  {commandInput && (
                    <button
                      type="button"
                      onClick={() => setCommandInput('')}
                      className="absolute right-3 top-3 text-gray-400 hover:text-black p-1 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="text-[11px] text-gray-500">
                    কমান্ড পাঠালে AI পরিবর্তনের প্রিভিউ ও অনুমোদন কার্ড তৈরি করবে।
                  </div>
                  <button
                    type="submit"
                    disabled={!commandInput.trim() || processing}
                    className={`flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                      commandInput.trim() && !processing
                        ? 'bg-gray-950 text-white hover:bg-gray-800 cursor-pointer'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {processing ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>বিশ্লেষণ হচ্ছে...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>কমান্ড পাঠান</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="pt-3 border-t border-gray-100 space-y-2">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  প্রস্তাবিত কমান্ডসমূহ:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {sampleCommands.map((cmd, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setCommandInput(cmd)}
                      className="text-[11px] bg-gray-50 hover:bg-gray-100 text-gray-700 hover:text-gray-950 px-3 py-1.5 rounded-xl border border-gray-200 transition-colors text-left cursor-pointer"
                    >
                      {cmd}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-gray-700" />
                  <span>AI প্রস্তাবিত অ্যাকশনসমূহ ({proposals.length})</span>
                </h3>
                {proposals.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setProposals([])}
                    className="text-[11px] text-gray-500 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    Clear History
                  </button>
                )}
              </div>

              {proposals.length === 0 ? (
                <div className="p-8 bg-white rounded-2xl border border-gray-200 text-center space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-gray-50 text-gray-400 flex items-center justify-center mx-auto">
                    <Terminal className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-gray-700">
                    এখনও কোনো অ্যাডমিন কমান্ড দেওয়া হয়নি
                  </p>
                  <p className="text-[11px] text-gray-500 max-w-sm mx-auto">
                    উপরের বক্সে কোনো নির্দেশ লিখুন বা প্রস্তাবিত কমান্ডে ক্লিক করুন।
                  </p>
                </div>
              ) : (
                proposals.map((prop) => {
                  const isExecuted = executedProposalIds[prop.id];

                  return (
                    <div
                      key={prop.id}
                      className={`bg-white rounded-2xl p-5 border transition-colors ${
                        isExecuted
                          ? 'border-emerald-200 bg-emerald-50/20'
                          : 'border-gray-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="font-mono font-bold text-gray-900 uppercase">
                              {prop.action}
                            </span>
                            <span className="text-gray-400">·</span>
                            <span className="font-semibold text-gray-700">
                              {prop.targetName || prop.field || 'General Config'}
                            </span>
                            {isExecuted && (
                              <span className="text-emerald-700 font-bold flex items-center gap-1">
                                <Check className="w-3 h-3" /> প্রয়োগ সম্পন্ন
                              </span>
                            )}
                          </div>

                          <p className="text-sm font-extrabold text-gray-900 mt-1">
                            {prop.summary}
                          </p>

                          <p className="text-xs text-gray-600 leading-relaxed">
                            {prop.explanation}
                          </p>
                        </div>

                        {prop.requiresConfirmation && !isExecuted && (
                          <span className="text-[11px] text-amber-800 font-semibold shrink-0 flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            অনুমোদন আবশ্যক
                          </span>
                        )}
                      </div>

                      {(prop.oldValue !== undefined || prop.newValue !== undefined) && (
                        <div className="mt-4 p-3 bg-gray-50 rounded-xl border border-gray-100 grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <span className="text-[10px] text-gray-500 font-bold uppercase block">
                              বর্তমান মান
                            </span>
                            <span className="font-mono text-gray-600 text-xs mt-0.5 block truncate">
                              {typeof prop.oldValue === 'object'
                                ? JSON.stringify(prop.oldValue)
                                : String(prop.oldValue ?? 'None')}
                            </span>
                          </div>
                          <div className="border-l border-gray-200 pl-3">
                            <span className="text-[10px] text-gray-900 font-bold uppercase block">
                              প্রস্তাবিত নতুন মান
                            </span>
                            <span className="font-mono text-gray-950 font-bold text-xs mt-0.5 block truncate">
                              {typeof prop.newValue === 'object'
                                ? JSON.stringify(prop.newValue)
                                : String(prop.newValue)}
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                        <div className="text-[11px] text-gray-500">
                          {isExecuted
                            ? 'এই পরিবর্তনটি ফায়ারবেসে সফলভাবে কার্যকর রয়েছে।'
                            : 'নিশ্চিত করার আগে সমস্ত বিবরণ যাচাই করে নিন।'}
                        </div>

                        {!isExecuted ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setProposals((prev) => prev.filter((p) => p.id !== prop.id))
                              }
                              className="px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-bold transition-colors cursor-pointer"
                            >
                              বাতিল
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyProposal(prop)}
                              className="px-4 py-1.5 rounded-xl bg-gray-950 hover:bg-gray-800 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>নিশ্চিত ও প্রয়োগ করুন</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-bold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>সিঙ্ক সম্পন্ন</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div className="bg-white rounded-2xl p-5 border border-gray-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-emerald-600" />
                  <span>লাইভ হেলথ মেট্রিক্স</span>
                </h3>
                <button
                  type="button"
                  onClick={runDiagnostics}
                  disabled={runningDiagnostics}
                  className="text-gray-400 hover:text-black p-1 cursor-pointer"
                  title="Refresh Diagnostics"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${runningDiagnostics ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="p-3 bg-gray-50 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-gray-500 font-semibold uppercase">
                      System Health
                    </p>
                    <p className="font-bold text-gray-900 tabular-nums mt-0.5">
                      {diagnosticReport?.healthScore || 98}%
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                    {diagnosticReport?.paymentGateway?.latencyMs || 42}ms
                  </span>
                </div>

                <div className="p-3 bg-gray-50 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-gray-500 font-semibold uppercase">
                      পেন্ডিং অর্ডার
                    </p>
                    <p className="font-bold text-gray-900 tabular-nums mt-0.5">
                      {pendingOrdersCount} টি প্রক্রিয়াধীন
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      pendingOrdersCount > 0 ? 'text-amber-700' : 'text-gray-500'
                    }`}
                  >
                    {pendingOrdersCount > 0 ? 'রিভিউ করুন' : 'সব ক্লিয়ার'}
                  </span>
                </div>

                <div className="p-3 bg-gray-50 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-gray-500 font-semibold uppercase">
                      লো স্টক সতর্কতা
                    </p>
                    <p className="font-bold text-gray-900 tabular-nums mt-0.5">
                      {lowStockCount} টি পণ্যের স্টক ≤ ৫
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      lowStockCount > 0 ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {lowStockCount > 0 ? 'রিস্টক করুন' : 'পর্যাপ্ত'}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-2xl p-5 border border-gray-200 space-y-2">
              <div className="flex items-center gap-2 text-gray-900 font-bold text-xs">
                <ShieldCheck className="w-4 h-4 text-gray-700" />
                <span>নিরাপত্তা নিশ্চয়তা (RBAC &amp; Rollback)</span>
              </div>
              <p className="text-[11px] text-gray-600 leading-relaxed">
                প্রতিটি অ্যাডমিন পরিবর্তনের আগে পূর্বাবস্থার ব্যাকআপ (Rollback State) সংরক্ষিত থাকে যাতে যেকোনো সময় এক ক্লিকে আগের অবস্থায় ফেরা যায়।
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SYSTEM DIAGNOSTICS HUB */}
      {activeTab === 'diagnostics' && (
        <div className="bg-white rounded-2xl p-6 border border-gray-200 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-gray-900 tracking-tight">
                সিস্টেম ডায়াগনস্টিক ও ইন্টিগ্রেশন নিরীক্ষা
              </h2>
              <p className="text-xs text-gray-500">
                ফায়ারবেস অথেনটিকেশন, ডাটাবেস, পেমেন্ট গেটওয়ে এবং অর্ডার ফ্লোর স্বয়ংক্রিয় স্বাস্থ্য পরীক্ষা।
              </p>
            </div>

            <button
              type="button"
              onClick={runDiagnostics}
              disabled={runningDiagnostics}
              className="flex items-center gap-1.5 px-4 py-2 bg-gray-950 hover:bg-gray-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${runningDiagnostics ? 'animate-spin' : ''}`} />
              <span>পুনরায় নিরীক্ষা চালান</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {diagnosticReport?.diagnostics?.map((diag: any) => (
              <div
                key={diag.id}
                className="p-4 rounded-xl border border-gray-200 bg-[#FAFAFA] flex items-start gap-3.5"
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    diag.status === 'healthy'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {diag.status === 'healthy' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5" />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase">
                    <span className="text-gray-500">{diag.category}</span>
                    <span className="text-gray-300">·</span>
                    <span
                      className={
                        diag.status === 'healthy' ? 'text-emerald-700' : 'text-amber-700'
                      }
                    >
                      {diag.status}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-gray-900">
                    {diag.titleBn || diag.title}
                  </h4>
                  <p className="text-[11px] text-gray-600 leading-relaxed">{diag.message}</p>
                </div>
              </div>
            ))}
          </div>

          {diagnosticReport?.issues && diagnosticReport.issues.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
              <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>সিস্টেম পরামর্শ ও পর্যবেক্ষণ ({diagnosticReport.issues.length})</span>
              </h4>
              <div className="space-y-2">
                {diagnosticReport.issues.map((iss: any, idx: number) => (
                  <div
                    key={idx}
                    className="text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-1 p-2.5 bg-white rounded-xl border border-amber-100"
                  >
                    <div>
                      <strong className="font-bold">{iss.titleBn || iss.title}:</strong>{' '}
                      <span>{iss.detail}</span>
                    </div>
                    <span className="text-[11px] font-bold text-gray-900 shrink-0">
                      সুপারিশ: {iss.action}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AUDIT LOGS & ROLLBACK */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl p-6 border border-gray-200 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-gray-900 tracking-tight">
                অ্যাডমিন অ্যাকশন অডিট ও রোলব্যাক হিস্টোরি
              </h2>
              <p className="text-xs text-gray-500">
                যেকোনো পূর্বে সম্পাদিত অ্যাকশন এক ক্লিকে পূর্বের অবস্থায় ফিরিয়ে নিন।
              </p>
            </div>

            <span className="text-xs text-gray-600 font-semibold tabular-nums">
              মোট রেকর্ড: {auditLogs.length}
            </span>
          </div>

          {auditLogs.length === 0 ? (
            <div className="p-8 text-center text-gray-400 space-y-2">
              <History className="w-8 h-8 mx-auto text-gray-300" />
              <p className="text-xs font-bold text-gray-600">কোনো অডিট লগ পাওয়া যায়নি</p>
              <p className="text-[11px]">
                AI কমান্ড বা অ্যাডমিন পরিবর্তন সম্পন্ন হলে এখানে লগ সংরক্ষিত হবে।
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-4 rounded-xl border border-gray-200 bg-[#FAFAFA] flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono bg-gray-950 text-white px-2 py-0.5 rounded-md font-bold uppercase">
                        {log.action}
                      </span>
                      <span className="text-xs font-bold text-gray-900">{log.summary}</span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-gray-500 flex-wrap">
                      <span>সম্পাদনকারী: {log.performedBy}</span>
                      <span>·</span>
                      <span className="tabular-nums">
                        {new Date(log.timestamp).toLocaleString('bn-BD', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                      {log.targetName && (
                        <>
                          <span>·</span>
                          <span className="text-gray-900 font-semibold">{log.targetName}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {log.canRollback && log.previousState && (
                    <button
                      type="button"
                      onClick={() => rollbackAction(log)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 text-xs font-bold transition-colors shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>পূর্বাবস্থায় ফেরত নিন</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
