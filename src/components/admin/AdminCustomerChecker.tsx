import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatBDT } from '../../utils/formatters';
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Truck,
  Building,
  Key,
  ExternalLink,
  RefreshCw,
  ShoppingBag,
  User,
  MapPin,
  ChevronRight,
  Info,
  Check,
  X,
  Phone,
} from 'lucide-react';

interface AdminCustomerCheckerProps {
  initialPhone?: string;
  onNavigateToSettings?: () => void;
}

export const AdminCustomerChecker: React.FC<AdminCustomerCheckerProps> = ({
  initialPhone = '',
  onNavigateToSettings,
}) => {
  const { orders, showToast } = useStore();
  const [phoneInput, setPhoneInput] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [checkResult, setCheckResult] = useState<any | null>(null);
  const [courierStatus, setCourierStatus] = useState<{
    configured: boolean;
    provider: string;
    maskedApiKey: string | null;
  } | null>(null);

  // Modal to configure Steadfast Courier API
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [secretKeyInput, setSecretKeyInput] = useState('');
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  // Fetch courier configuration status on mount
  const fetchCourierConfigStatus = async () => {
    try {
      const res = await fetch('/api/courier/config-status');
      const data = await res.json();
      if (data.success) {
        setCourierStatus({
          configured: data.configured,
          provider: data.provider || 'Steadfast Courier',
          maskedApiKey: data.maskedApiKey,
        });
      }
    } catch (e) {
      console.warn('Failed to load courier config status:', e);
    }
  };

  useEffect(() => {
    fetchCourierConfigStatus();
  }, []);

  // Auto-run if initialPhone is provided
  useEffect(() => {
    if (initialPhone) {
      setPhoneInput(initialPhone);
      handlePerformCheck(initialPhone);
    }
  }, [initialPhone]);

  const cleanPhoneString = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '');
    return digits.startsWith('880') ? '0' + digits.slice(3) : digits;
  };

  const handlePerformCheck = async (targetPhone?: string) => {
    const phoneToTest = (targetPhone || phoneInput).trim();
    if (!phoneToTest) {
      showToast('Please enter a customer mobile number', 'warning');
      return;
    }

    const cleaned = cleanPhoneString(phoneToTest);
    if (!cleaned.match(/^01[3-9]\d{8}$/)) {
      showToast('Please enter a valid 11-digit Bangladeshi mobile number (e.g. 01711223344)', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/courier/check-customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cleaned,
          localOrders: orders,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'Failed to fetch customer history', 'error');
        setCheckResult(null);
        return;
      }

      setCheckResult(data);
      showToast(`History loaded for ${data.formattedPhone}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Error communicating with history checker server', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCourierConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKeyInput.trim() || !secretKeyInput.trim()) {
      showToast('Both API Key and Secret Key are required', 'warning');
      return;
    }

    setIsSavingConfig(true);
    try {
      const res = await fetch('/api/courier/configure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: apiKeyInput.trim(),
          secretKey: secretKeyInput.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'Failed to save courier credentials', 'error');
        return;
      }

      showToast(data.message || 'Steadfast Courier API credentials saved securely!', 'success');
      setShowConfigModal(false);
      setApiKeyInput('');
      setSecretKeyInput('');
      fetchCourierConfigStatus();

      // If a phone was already entered, re-run check with live courier credentials
      if (phoneInput.trim()) {
        handlePerformCheck(phoneInput.trim());
      }
    } catch (err: any) {
      showToast(err.message || 'Error saving courier configuration', 'error');
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Recent customer phones from orders for quick inspection pills
  const recentCustomerPhones = Array.from(
    new Map(
      orders
        .filter(o => o.phone)
        .slice(0, 15)
        .map(o => [cleanPhoneString(o.phone), { phone: o.phone, name: o.customerName }])
    ).values()
  ).slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-blue-600" />
            <span>Steadfast-Style Customer Order History Checker</span>
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Cross-check customer order frequency, delivery success ratios, and cancellation risk from store history &amp; Steadfast Courier API
          </p>
        </div>

        {/* Courier API Status Indicator */}
        <div className="flex items-center gap-2">
          {courierStatus?.configured ? (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Steadfast API: Active ({courierStatus.maskedApiKey})</span>
              <button
                onClick={() => setShowConfigModal(true)}
                className="text-[10px] underline ml-1 text-emerald-900 cursor-pointer hover:text-black"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-xs font-medium">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Steadfast API: Not Configured (Internal Orders Only)</span>
              <button
                onClick={() => setShowConfigModal(true)}
                className="px-2 py-0.5 bg-black text-white hover:bg-gray-800 rounded-full text-[10px] font-bold cursor-pointer transition-colors"
              >
                Connect API
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Phone Number Input Form */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-4">
        <form
          onSubmit={e => {
            e.preventDefault();
            handlePerformCheck();
          }}
          className="flex flex-col sm:flex-row items-center gap-3"
        >
          <div className="relative flex-1 w-full">
            <input
              type="text"
              placeholder="Enter customer mobile number (e.g. 01711223344 or 01639201444)..."
              value={phoneInput}
              onChange={e => setPhoneInput(e.target.value)}
              className="w-full bg-gray-50 text-sm font-mono px-4 py-3 pl-11 rounded-2xl border border-gray-200 focus:outline-none focus:border-black font-semibold text-gray-900 placeholder:font-sans placeholder:text-gray-400"
            />
            <Phone className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto px-6 py-3 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-2xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Checking History...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>Check Customer History</span>
              </>
            )}
          </button>
        </form>

        {/* Quick check pill suggestions from recent orders */}
        {recentCustomerPhones.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap text-xs pt-1">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Recent Store Customers:
            </span>
            {recentCustomerPhones.map((c, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setPhoneInput(c.phone);
                  handlePerformCheck(c.phone);
                }}
                className="px-2.5 py-1 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-full font-mono text-[11px] text-gray-700 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>{c.name ? `${c.name} (${c.phone})` : c.phone}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Section */}
      {checkResult && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {/* Customer Overview Header Card */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gray-900 text-white flex items-center justify-center text-xl font-black">
                {checkResult.primaryName?.charAt(0) || 'C'}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-black text-gray-900">
                    {checkResult.primaryName}
                  </h2>
                  <span className="font-mono text-xs font-bold bg-gray-100 text-gray-800 px-2.5 py-0.5 rounded-full border border-gray-200">
                    {checkResult.formattedPhone}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-2 flex-wrap">
                  {checkResult.cities?.length > 0 && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      <span>{checkResult.cities.join(', ')}</span>
                    </span>
                  )}
                  {checkResult.internalStats?.lifetimeSpend > 0 && (
                    <span className="font-bold text-gray-900">
                      • Lifetime Store Spend: {formatBDT(checkResult.internalStats.lifetimeSpend)}
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Risk Assessment Badge */}
            <div className="flex flex-col sm:items-end">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Risk Assessment (ঝুঁকি যাচাই)
              </span>
              <div
                className={`px-4 py-2 rounded-2xl border flex items-center gap-2 font-extrabold text-xs shadow-xs ${
                  checkResult.combinedSummary.riskLevel === 'high_trust'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : checkResult.combinedSummary.riskLevel === 'moderate_risk'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : checkResult.combinedSummary.riskLevel === 'high_risk'
                    ? 'bg-red-50 text-red-800 border-red-200'
                    : 'bg-gray-50 text-gray-700 border-gray-200'
                }`}
              >
                {checkResult.combinedSummary.riskLevel === 'high_trust' && (
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                )}
                {checkResult.combinedSummary.riskLevel === 'moderate_risk' && (
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                )}
                {checkResult.combinedSummary.riskLevel === 'high_risk' && (
                  <XCircle className="w-4 h-4 text-red-600" />
                )}
                {checkResult.combinedSummary.riskLevel === 'new_customer' && (
                  <Clock className="w-4 h-4 text-gray-500" />
                )}
                <span>{checkResult.combinedSummary.riskLabel}</span>
              </div>
            </div>
          </div>

          {/* Key Metric Cards with Blue Checkmarks and Red Crosses */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Orders */}
            <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-gray-400">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  Total Orders (মোট অর্ডার)
                </span>
                <ShoppingBag className="w-4 h-4 text-gray-700" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-gray-900">
                  {checkResult.combinedSummary.totalOrders}
                </span>
                <span className="text-xs text-gray-400">parcels recorded</span>
              </div>
              <p className="text-[11px] text-gray-500">
                Store: <strong>{checkResult.internalStats.totalOrders}</strong> | Courier:{' '}
                <strong>{checkResult.courierStats?.connected ? checkResult.courierStats.totalOrders : 'N/A'}</strong>
              </p>
            </div>

            {/* Card 2: Delivered / Confirmed with BLUE CHECKMARKS */}
            <div className="bg-white rounded-3xl border border-blue-100 p-5 shadow-xs space-y-2 bg-gradient-to-br from-white to-blue-50/40">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                  Delivered / Successful
                </span>
                {/* BLUE CHECKMARK ICON */}
                <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-blue-900">
                  {checkResult.combinedSummary.deliveredOrders}
                </span>
                <span className="text-xs font-bold text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">
                  ✓ {checkResult.combinedSummary.successRate}% Success
                </span>
              </div>
              <p className="text-[11px] text-blue-700">
                Store: <strong>{checkResult.internalStats.deliveredOrders} delivered</strong>
                {checkResult.courierStats?.connected && (
                  <span> | Courier: <strong>{checkResult.courierStats.deliveredOrders}</strong></span>
                )}
              </p>
            </div>

            {/* Card 3: Cancelled Orders with RED CROSSES */}
            <div className="bg-white rounded-3xl border border-red-100 p-5 shadow-xs space-y-2 bg-gradient-to-br from-white to-red-50/40">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-red-800">
                  Cancelled / Returned
                </span>
                {/* RED CROSS ICON */}
                <div className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold">
                  <XCircle className="w-4 h-4 text-red-600" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-red-900">
                  {checkResult.combinedSummary.cancelledOrders}
                </span>
                <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                  ✗ {checkResult.combinedSummary.cancellationRate}% Cancelled
                </span>
              </div>
              <p className="text-[11px] text-red-700">
                Store: <strong>{checkResult.internalStats.cancelledOrders} cancelled</strong>
                {checkResult.courierStats?.connected && (
                  <span> | Courier: <strong>{checkResult.courierStats.cancelledOrders}</strong></span>
                )}
              </p>
            </div>

            {/* Card 4: Action Recommendation */}
            <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs space-y-1.5 flex flex-col justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                Dispatch Recommendation
              </span>
              <div>
                <p className="text-xs font-bold text-gray-900 leading-snug">
                  {checkResult.combinedSummary.riskRecommendation}
                </p>
                <p className="text-[10px] text-gray-500 mt-1 leading-snug">
                  {checkResult.combinedSummary.riskRecommendationBn}
                </p>
              </div>
              <span className="text-[9px] uppercase tracking-wider font-extrabold text-blue-600">
                Authentic Real Data Only
              </span>
            </div>
          </div>

          {/* External Courier (Steadfast) Integration Status Banner */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-50 pb-3">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-blue-600" />
                <h3 className="font-extrabold text-gray-900 text-sm">
                  External Courier API Verification (Steadfast Courier)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {checkResult.courierStats?.configured ? (
                  checkResult.courierStats?.connected ? (
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                      <span>Steadfast API Live Data Synced</span>
                    </span>
                  ) : (
                    <span className="bg-red-50 text-red-800 border border-red-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5">
                      <XCircle className="w-3.5 h-3.5 text-red-600" />
                      <span>Steadfast API Connection Error</span>
                    </span>
                  )
                ) : (
                  <span className="bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>External Courier Not Configured</span>
                  </span>
                )}
              </div>
            </div>

            {checkResult.courierStats?.configured ? (
              checkResult.courierStats?.connected ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 text-xs">
                  <div className="bg-gray-50 p-3.5 rounded-2xl">
                    <p className="text-gray-500 text-[11px]">Courier Total Parcels</p>
                    <p className="font-black text-base text-gray-900">
                      {checkResult.courierStats.totalOrders}
                    </p>
                  </div>
                  <div className="bg-blue-50/60 p-3.5 rounded-2xl">
                    <p className="text-blue-800 text-[11px] flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-blue-600" />
                      <span>Delivered Parcels</span>
                    </p>
                    <p className="font-black text-base text-blue-900">
                      {checkResult.courierStats.deliveredOrders} ({checkResult.courierStats.successRate}%)
                    </p>
                  </div>
                  <div className="bg-red-50/60 p-3.5 rounded-2xl">
                    <p className="text-red-800 text-[11px] flex items-center gap-1">
                      <XCircle className="w-3 h-3 text-red-600" />
                      <span>Cancelled Parcels</span>
                    </p>
                    <p className="font-black text-base text-red-900">
                      {checkResult.courierStats.cancelledOrders} ({checkResult.courierStats.cancellationRate}%)
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-red-50/50 border border-red-100 rounded-2xl text-xs text-red-900 space-y-1">
                  <p className="font-bold">Steadfast API Notice</p>
                  <p className="text-red-700 text-[11px]">
                    {checkResult.courierStats?.error || 'Could not retrieve data from Steadfast server. Please verify your Api-Key and Secret-Key.'}
                  </p>
                  <button
                    onClick={() => setShowConfigModal(true)}
                    className="text-xs font-bold text-red-800 underline hover:text-black cursor-pointer pt-1 block"
                  >
                    Update Steadfast API Credentials &rarr;
                  </button>
                </div>
              )
            ) : (
              <div className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl text-xs text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm text-amber-950">
                      External Courier Integration (Steadfast) is not configured
                    </p>
                    <p className="text-amber-800 text-[11px] mt-0.5 leading-relaxed">
                      Only internal order statistics from Ibraat&apos;s Collection database are currently displayed. To cross-reference parcels delivered across other stores via Steadfast Courier, configure your Steadfast API credentials.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowConfigModal(true)}
                  className="px-4 py-2 bg-amber-900 hover:bg-black text-white rounded-full font-bold text-xs shrink-0 cursor-pointer transition-colors shadow-xs"
                >
                  Configure Steadfast API
                </button>
              </div>
            )}
          </div>

          {/* Internal Store Orders History Table */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-gray-50 pb-3">
              <div>
                <h3 className="font-extrabold text-gray-900 text-sm">
                  Ibraat&apos;s Collection Store Order History ({checkResult.internalStats.totalOrders} Orders)
                </h3>
                <p className="text-[11px] text-gray-400">
                  Detailed timeline of orders placed with phone {checkResult.formattedPhone}
                </p>
              </div>
            </div>

            {checkResult.internalStats.orders?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-gray-400 text-[11px] bg-gray-50/50">
                      <th className="py-2.5 px-3 font-medium">Order Number</th>
                      <th className="py-2.5 px-3 font-medium">Date &amp; Time</th>
                      <th className="py-2.5 px-3 font-medium">Status</th>
                      <th className="py-2.5 px-3 font-medium">Payment</th>
                      <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {checkResult.internalStats.orders.map((o: any) => {
                      const isDelivered = (o.orderStatus || '').toLowerCase() === 'delivered';
                      const isCancelled = (o.orderStatus || '').toLowerCase() === 'cancelled';

                      return (
                        <tr key={o.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="py-3 px-3 font-mono font-bold text-gray-900">
                            #{o.orderNumber}
                          </td>
                          <td className="py-3 px-3 text-gray-500 text-[11px]">
                            {o.createdAt ? new Date(o.createdAt).toLocaleString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            }) : 'N/A'}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                isDelivered
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : isCancelled
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {isDelivered && <CheckCircle2 className="w-3 h-3 text-blue-600" />}
                              {isCancelled && <XCircle className="w-3 h-3 text-red-600" />}
                              <span>{o.orderStatus}</span>
                            </span>
                          </td>
                          <td className="py-3 px-3 text-gray-600 text-[11px]">
                            <span>{o.paymentMethod}</span>
                          </td>
                          <td className="py-3 px-3 text-right font-black text-gray-900">
                            {formatBDT(o.totalAmount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-8 text-center text-gray-400 space-y-1">
                <p className="text-xs font-bold text-gray-700">No previous orders found for this customer</p>
                <p className="text-[11px]">This customer has not placed any orders at Ibraat&apos;s Collection yet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Securely Configure Steadfast Courier API */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <Truck className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-black text-gray-900 text-base">
                    Steadfast Courier API Integration
                  </h3>
                  <p className="text-xs text-gray-500">
                    Secure server-side storage (Never exposed to browsers)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="p-1 text-gray-400 hover:text-black rounded-full hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 text-xs text-blue-900 space-y-1">
              <p className="font-bold flex items-center gap-1 text-blue-950">
                <Key className="w-3.5 h-3.5 text-blue-600" />
                <span>Steadfast Portal Developer Credentials</span>
              </p>
              <p className="text-[11px] text-blue-800 leading-relaxed">
                Log into your Steadfast Courier merchant dashboard (portal.steadfast.com.bd) &gt; Settings &gt; API Credentials, and copy your <strong className="font-mono">Api-Key</strong> and <strong className="font-mono">Secret-Key</strong>.
              </p>
            </div>

            <form onSubmit={handleSaveCourierConfig} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-gray-700 block mb-1">
                  Steadfast API Key (Api-Key Header)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. your_steadfast_api_key"
                  value={apiKeyInput}
                  onChange={e => setApiKeyInput(e.target.value)}
                  className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono text-gray-900 focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">
                  Steadfast Secret Key (Secret-Key Header)
                </label>
                <input
                  type="password"
                  required
                  placeholder="e.g. your_steadfast_secret_key"
                  value={secretKeyInput}
                  onChange={e => setSecretKeyInput(e.target.value)}
                  className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono text-gray-900 focus:outline-none focus:border-black"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-full font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingConfig}
                  className="px-5 py-2 bg-black hover:bg-gray-800 text-white rounded-full font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSavingConfig ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Credentials...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Save &amp; Test Connection</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
