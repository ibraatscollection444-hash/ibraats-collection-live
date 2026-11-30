import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Wallet,
  ArrowDownRight,
  CheckCircle2,
  ShieldCheck,
  Building2,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  Sliders,
  CheckSquare,
  XCircle,
  Clock,
  Eye,
  Lock,
  Search,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatBDT } from '../../utils/formatters';
import { StoreSettings, Order, PaymentStatus } from '../../types';
import { AdminBankSettings } from './AdminBankSettings';

export const AdminPayments: React.FC = () => {
  const { orders, settings, updateSettings, verifyManualPayment, showToast } = useStore();

  const [activeTab, setActiveTab] = useState<'settings' | 'verification' | 'logs'>('settings');

  // Local settings edit state
  const [formData, setFormData] = useState<StoreSettings>({ ...settings });
  const [savingSettings, setSavingSettings] = useState(false);

  // Gateway check state
  const [checkingGateway, setCheckingGateway] = useState(false);
  const [gatewayStatusData, setGatewayStatusData] = useState<{
    configured: boolean;
    isSandbox: boolean;
    storeId: string;
    hasStorePass: boolean;
    message?: string;
  } | null>(null);

  // Verification filter & search
  const [verificationFilter, setVerificationFilter] = useState<'ALL' | 'PENDING' | 'PAID' | 'FAILED'>('PENDING');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Reject modal state
  const [rejectOrderId, setRejectOrderId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('Transaction ID not verified in statement');

  useEffect(() => {
    setFormData({ ...settings });
  }, [settings]);

  // Check gateway server connection
  const checkGatewayConnection = async () => {
    setCheckingGateway(true);
    try {
      const res = await fetch('/api/payment/gateway-status');
      const data = await res.json();
      setGatewayStatusData(data);
      showToast('Gateway connection status refreshed', 'info');
    } catch (err) {
      console.warn('Gateway check error:', err);
      showToast('Unable to query server payment status', 'warning');
    } finally {
      setCheckingGateway(false);
    }
  };

  useEffect(() => {
    checkGatewayConnection();
  }, []);

  const handleCopy = (text: string, id: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      showToast('Copied to clipboard', 'info');
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateSettings(formData);
      showToast('Payment gateway and manual account settings saved successfully!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update payment settings', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleApprove = async (orderId: string) => {
    await verifyManualPayment(orderId, true);
  };

  const handleReject = async (orderId: string) => {
    if (!rejectReason.trim()) {
      showToast('Please provide a reason for rejecting this payment', 'warning');
      return;
    }
    await verifyManualPayment(orderId, false, rejectReason.trim());
    setRejectOrderId(null);
    setRejectReason('Transaction ID not verified in statement');
  };

  // Metrics
  const totalCollected = orders
    .filter(o => o.paymentStatus === 'PAID' || o.paymentStatus === 'Paid')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const codOrders = orders.filter(o => o.paymentMethod === 'Cash on Delivery' || o.paymentMethod === 'cod').length;
  const pendingVerificationOrders = orders.filter(o => o.paymentStatus === 'PAYMENT_VERIFICATION_REQUIRED');

  // Filtered orders for verification tab
  const filteredVerificationOrders = orders.filter(o => {
    const searchLower = (searchQuery || '').trim().toLowerCase();
    const orderNum = (o?.orderNumber || '').toLowerCase();
    const custName = (o?.customerName || '').toLowerCase();
    const custPhone = (o?.phone || '');
    const trxRef = (o?.transactionReference || '').toLowerCase();

    const matchesSearch =
      !searchLower ||
      orderNum.includes(searchLower) ||
      custName.includes(searchLower) ||
      custPhone.includes(searchLower) ||
      trxRef.includes(searchLower);

    if (!matchesSearch) return false;

    if (verificationFilter === 'PENDING') {
      return o.paymentStatus === 'PAYMENT_VERIFICATION_REQUIRED';
    }
    if (verificationFilter === 'PAID') {
      return o.paymentStatus === 'PAID' || o.paymentStatus === 'Paid';
    }
    if (verificationFilter === 'FAILED') {
      return o.paymentStatus === 'PAYMENT_FAILED' || o.paymentStatus === 'Failed';
    }
    return (
      o.paymentMethod === 'Manual bKash' ||
      o.paymentMethod === 'Manual Nagad' ||
      o.paymentMethod === 'Bank Transfer' ||
      Boolean(o.transactionReference) ||
      o.paymentStatus === 'PAYMENT_VERIFICATION_REQUIRED'
    );
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight flex items-center gap-2">
            <span>Payment & Gateway Management</span>
            <span className="text-emerald-500 text-lg">💳</span>
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Configure SSLCOMMERZ, Cash on Delivery, Manual bKash/Nagad/Bank details, and verify customer payments
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'settings' ? 'bg-white text-black shadow-xs' : 'text-gray-600 hover:text-black'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Gateway & Settings</span>
          </button>

          <button
            onClick={() => setActiveTab('verification')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 relative ${
              activeTab === 'verification' ? 'bg-white text-black shadow-xs' : 'text-gray-600 hover:text-black'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Verify Payments</span>
            {pendingVerificationOrders.length > 0 && (
              <span className="px-1.5 py-0.2 bg-pink-600 text-white text-[10px] font-bold rounded-full">
                {pendingVerificationOrders.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('logs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'logs' ? 'bg-white text-black shadow-xs' : 'text-gray-600 hover:text-black'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Settlement Logs</span>
          </button>
        </div>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4.5 rounded-2xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Verified Revenue</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-black text-gray-900 mt-1">{formatBDT(totalCollected)}</p>
          <p className="text-[10.5px] text-gray-500 mt-0.5">Orders with PAID status</p>
        </div>

        <div className="bg-white p-4.5 rounded-2xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-pink-600 uppercase tracking-wider">Pending Verification</span>
            <Clock className="w-4 h-4 text-pink-600" />
          </div>
          <p className="text-xl font-black text-pink-600 mt-1">{pendingVerificationOrders.length} orders</p>
          <p className="text-[10.5px] text-gray-500 mt-0.5">Awaiting admin TrxID approval</p>
        </div>

        <div className="bg-white p-4.5 rounded-2xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Cash on Delivery</span>
            <ArrowDownRight className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-xl font-black text-gray-900 mt-1">{codOrders} orders</p>
          <p className="text-[10.5px] text-gray-500 mt-0.5">Collect cash on parcel delivery</p>
        </div>

        <div className="bg-white p-4.5 rounded-2xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Gateway Status</span>
            <ShieldCheck className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-sm font-black text-gray-900 mt-1 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>SSLCOMMERZ</span>
          </p>
          <p className="text-[10.5px] text-gray-500 mt-0.5">
            {formData.paymentGateway?.isSandbox ? 'Sandbox Mode (Test)' : 'Live Production'}
          </p>
        </div>
      </div>

      {/* TAB 1: SETTINGS & GATEWAY CONFIGURATION */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveSettings} className="space-y-6">
          {/* Section 1: Online Payment Gateway (SSLCOMMERZ) */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <span>SSLCOMMERZ Online Payment Gateway</span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                    Visa • Mastercard • bKash • Nagad • NetBanking
                  </span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Direct bank-grade hosted checkout. Protects customer card credentials with 256-bit SSL encryption.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={checkGatewayConnection}
                  disabled={checkingGateway}
                  className="px-3 py-1.5 border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-xl flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${checkingGateway ? 'animate-spin' : ''}`} />
                  <span>Test Connection</span>
                </button>
              </div>
            </div>

            {/* Gateway Status Box */}
            {gatewayStatusData && (
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-xs flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-900">Backend Gateway Integration:</span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" /> Active
                    </span>
                    <span className="text-gray-500">
                      Mode: <strong className="text-gray-800">{gatewayStatusData.isSandbox ? 'Sandbox (Testbox)' : 'Live'}</strong>
                    </span>
                  </div>
                  <p className="text-gray-500 text-[11px]">
                    Store ID in environment: <code className="bg-white px-1.5 py-0.5 rounded border text-gray-800 font-mono">{gatewayStatusData.storeId}</code>
                    {' • '}Password configured: {gatewayStatusData.hasStorePass ? '✅ Yes (Hidden Server Secret)' : '⚠️ Default testbox'}
                  </p>
                </div>

                <div className="text-[11px] text-gray-400">
                  IPN & Callback URLs configured on port 3000
                </div>
              </div>
            )}

            {/* Config Form Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              {/* Enable/Disable Online Payment */}
              <div className="bg-gray-50/70 p-4 rounded-xl border border-gray-200/80 flex items-center justify-between">
                <div>
                  <span className="font-bold text-gray-900 block">Enable Online Payment</span>
                  <span className="text-[11px] text-gray-500">Show SSLCOMMERZ in customer checkout</span>
                </div>
                <input
                  type="checkbox"
                  checked={formData.paymentGateway?.onlinePaymentEnabled !== false && formData.onlinePaymentEnabled !== false}
                  onChange={e => {
                    const checked = e.target.checked;
                    setFormData(prev => ({
                      ...prev,
                      onlinePaymentEnabled: checked,
                      paymentGateway: {
                        ...prev.paymentGateway,
                        onlinePaymentEnabled: checked,
                      },
                    }));
                  }}
                  className="w-4 h-4 accent-black"
                />
              </div>

              {/* Mode: Sandbox vs Live */}
              <div className="bg-gray-50/70 p-4 rounded-xl border border-gray-200/80 space-y-1 sm:col-span-2">
                <label className="font-bold text-gray-900 block">Gateway Environment Mode</label>
                <div className="flex items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-700">
                    <input
                      type="radio"
                      name="gatewayMode"
                      checked={formData.paymentGateway?.isSandbox !== false}
                      onChange={() =>
                        setFormData(prev => ({
                          ...prev,
                          paymentGateway: { ...prev.paymentGateway, isSandbox: true },
                        }))
                      }
                      className="accent-black"
                    />
                    <span>Sandbox / Test Mode (Recommended for testing)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-700">
                    <input
                      type="radio"
                      name="gatewayMode"
                      checked={formData.paymentGateway?.isSandbox === false}
                      onChange={() =>
                        setFormData(prev => ({
                          ...prev,
                          paymentGateway: { ...prev.paymentGateway, isSandbox: false },
                        }))
                      }
                      className="accent-black"
                    />
                    <span>Live / Production Mode</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Server Environment Secrets Documentation Notice */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-xs text-amber-950 space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <Lock className="w-4 h-4 text-amber-700" />
                <span>Zero Frontend Exposure: Secure Server-Side Secrets Management</span>
              </div>
              <p className="text-[11px] text-amber-900 leading-relaxed">
                As required by PCI-DSS security standards, your gateway store password and API keys are stored
                <strong> purely as server-side environment variables</strong> and never included in browser bundles.
                To set your live SSLCOMMERZ credentials, declare them in the application settings or <code className="bg-white/70 px-1 py-0.5 rounded border border-amber-300 font-mono">.env</code>:
              </p>
              <div className="bg-white/80 p-2.5 rounded-lg border border-amber-200 font-mono text-[10.5px] text-gray-800 space-y-0.5">
                <div>SSLCOMMERZ_STORE_ID=&quot;your_live_store_id&quot;</div>
                <div>SSLCOMMERZ_STORE_PASSWD=&quot;your_live_store_password&quot;</div>
                <div>SSLCOMMERZ_IS_SANDBOX=false</div>
              </div>
            </div>
          </div>

          {/* Section 2: Cash on Delivery (COD) */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
                  <ArrowDownRight className="w-4 h-4 text-blue-600" />
                  <span>Cash on Delivery (COD)</span>
                </h2>
                <p className="text-xs text-gray-500">Customer pays cash directly to the courier agent upon receiving order</p>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
                <input
                  type="checkbox"
                  checked={formData.allowCashOnDelivery !== false}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      allowCashOnDelivery: e.target.checked,
                      paymentGateway: {
                        ...prev.paymentGateway,
                        codEnabled: e.target.checked,
                      },
                    }))
                  }
                  className="w-4 h-4 accent-black"
                />
                <span>Enable Cash on Delivery</span>
              </label>
            </div>
          </div>

          {/* Section 3: Manual bKash Payment */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-pink-900 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-pink-600" />
                  <span>Manual bKash Payment Destination</span>
                </h2>
                <p className="text-xs text-gray-500">Configure your store bKash number where customers send money</p>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-pink-900">
                <input
                  type="checkbox"
                  checked={Boolean(formData.manualBkash?.enabled)}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      manualBkash: {
                        ...(prev.manualBkash || {
                          accountType: 'Personal',
                          accountNumber: '',
                          instructions: '',
                        }),
                        enabled: e.target.checked,
                      },
                    }))
                  }
                  className="w-4 h-4 accent-pink-600"
                />
                <span>Enable Manual bKash</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-bold text-gray-700 block mb-1">bKash Account Number *</label>
                <input
                  type="tel"
                  placeholder="e.g. 01711223344"
                  value={formData.manualBkash?.accountNumber || ''}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      manualBkash: {
                        ...(prev.manualBkash || { enabled: true, instructions: '' }),
                        accountNumber: e.target.value,
                        accountType: prev.manualBkash?.accountType || 'Personal',
                        enabled: prev.manualBkash?.enabled ?? true,
                      },
                    }))
                  }
                  className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono focus:outline-none focus:border-pink-600"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Account Type *</label>
                <select
                  value={formData.manualBkash?.accountType || 'Personal'}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      manualBkash: {
                        ...(prev.manualBkash || { enabled: true, accountNumber: '', instructions: '' }),
                        accountType: e.target.value as any,
                        enabled: prev.manualBkash?.enabled ?? true,
                        accountNumber: prev.manualBkash?.accountNumber || '',
                      },
                    }))
                  }
                  className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-pink-600"
                >
                  <option value="Personal">Personal (Customer uses &quot;Send Money&quot;)</option>
                  <option value="Merchant">Merchant (Customer uses &quot;Make Payment&quot;)</option>
                  <option value="Agent">Agent</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-gray-700 block mb-1">Customer Instructions</label>
                <textarea
                  rows={2}
                  value={formData.manualBkash?.instructions || ''}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      manualBkash: {
                        ...(prev.manualBkash || { enabled: true, accountNumber: '', accountType: 'Personal' }),
                        instructions: e.target.value,
                        enabled: prev.manualBkash?.enabled ?? true,
                        accountNumber: prev.manualBkash?.accountNumber || '',
                        accountType: prev.manualBkash?.accountType || 'Personal',
                      },
                    }))
                  }
                  className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-pink-600"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Manual Nagad Payment */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-orange-900 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-orange-600" />
                  <span>Manual Nagad Payment Destination</span>
                </h2>
                <p className="text-xs text-gray-500">Configure your store Nagad number for customer transfers</p>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-orange-900">
                <input
                  type="checkbox"
                  checked={Boolean(formData.manualNagad?.enabled)}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      manualNagad: {
                        ...(prev.manualNagad || {
                          accountType: 'Personal',
                          accountNumber: '',
                          instructions: '',
                        }),
                        enabled: e.target.checked,
                      },
                    }))
                  }
                  className="w-4 h-4 accent-orange-600"
                />
                <span>Enable Manual Nagad</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-bold text-gray-700 block mb-1">Nagad Account Number *</label>
                <input
                  type="tel"
                  placeholder="e.g. 01811223344"
                  value={formData.manualNagad?.accountNumber || ''}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      manualNagad: {
                        ...(prev.manualNagad || { enabled: true, instructions: '' }),
                        accountNumber: e.target.value,
                        accountType: prev.manualNagad?.accountType || 'Personal',
                        enabled: prev.manualNagad?.enabled ?? true,
                      },
                    }))
                  }
                  className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono focus:outline-none focus:border-orange-600"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Account Type *</label>
                <select
                  value={formData.manualNagad?.accountType || 'Personal'}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      manualNagad: {
                        ...(prev.manualNagad || { enabled: true, accountNumber: '', instructions: '' }),
                        accountType: e.target.value as any,
                        enabled: prev.manualNagad?.enabled ?? true,
                        accountNumber: prev.manualNagad?.accountNumber || '',
                      },
                    }))
                  }
                  className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-orange-600"
                >
                  <option value="Personal">Personal (Customer uses &quot;Send Money&quot;)</option>
                  <option value="Merchant">Merchant (Customer uses &quot;Make Payment&quot;)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-gray-700 block mb-1">Customer Instructions</label>
                <textarea
                  rows={2}
                  value={formData.manualNagad?.instructions || ''}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      manualNagad: {
                        ...(prev.manualNagad || { enabled: true, accountNumber: '', accountType: 'Personal' }),
                        instructions: e.target.value,
                        enabled: prev.manualNagad?.enabled ?? true,
                        accountNumber: prev.manualNagad?.accountNumber || '',
                        accountType: prev.manualNagad?.accountType || 'Personal',
                      },
                    }))
                  }
                  className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-orange-600"
                />
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-gray-500">
              Changes update immediately in checkout without needing code re-deployment.
            </p>
            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-3 bg-black hover:bg-gray-800 active:scale-98 text-white font-extrabold rounded-full text-xs shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {savingSettings ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving Settings...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save Payment Settings</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Section 5: Bank Transfer Settings (Own dedicated form, completely decoupled to prevent nested <form> DOM issues) */}
        <AdminBankSettings />
      </div>
    )}

      {/* TAB 2: MANUAL PAYMENT VERIFICATION QUEUE */}
      {activeTab === 'verification' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl w-full sm:w-auto">
              <button
                onClick={() => setVerificationFilter('PENDING')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  verificationFilter === 'PENDING' ? 'bg-white text-black shadow-xs' : 'text-gray-600 hover:text-black'
                }`}
              >
                <span>Pending Verification</span>
                {pendingVerificationOrders.length > 0 && (
                  <span className="px-1.5 py-0.2 bg-pink-600 text-white text-[10px] font-bold rounded-full">
                    {pendingVerificationOrders.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setVerificationFilter('PAID')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  verificationFilter === 'PAID' ? 'bg-white text-black shadow-xs' : 'text-gray-600 hover:text-black'
                }`}
              >
                Verified / Paid
              </button>

              <button
                onClick={() => setVerificationFilter('FAILED')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  verificationFilter === 'FAILED' ? 'bg-white text-black shadow-xs' : 'text-gray-600 hover:text-black'
                }`}
              >
                Rejected / Failed
              </button>

              <button
                onClick={() => setVerificationFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  verificationFilter === 'ALL' ? 'bg-white text-black shadow-xs' : 'text-gray-600 hover:text-black'
                }`}
              >
                All Records
              </button>
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by TrxID, phone, order #..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-8.5 pr-3 py-2 bg-gray-50 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-black"
              />
            </div>
          </div>

          {/* Orders Table */}
          {filteredVerificationOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-12 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-gray-900">Queue is Clear</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                {verificationFilter === 'PENDING'
                  ? 'No orders are currently waiting for payment reference verification.'
                  : 'No payment records match the selected filter.'}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 font-bold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Order #</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Customer TrxID / Ref</th>
                      <th className="py-3 px-4">Sender Info</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Verification Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {filteredVerificationOrders.map(order => (
                      <tr key={order.id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="py-3 px-4 font-bold text-gray-900">
                          <div>#{order?.orderNumber || 'N/A'}</div>
                          <span className="text-[10px] text-gray-400 font-normal">
                            {order?.createdAt
                              ? new Date(order.createdAt).toLocaleDateString('en-GB', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Recent'}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <p className="font-semibold text-gray-900">{order?.customerName || 'Customer'}</p>
                          <p className="text-[11px] text-gray-500 font-mono">{order?.phone || '—'}</p>
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              order.paymentMethod === 'Manual bKash'
                                ? 'bg-pink-100 text-pink-800'
                                : order.paymentMethod === 'Manual Nagad'
                                ? 'bg-orange-100 text-orange-800'
                                : order.paymentMethod === 'Bank Transfer'
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {order.paymentMethod}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          {order.transactionReference ? (
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded text-[11px]">
                                {order.transactionReference}
                              </span>
                              <button
                                onClick={() => handleCopy(order.transactionReference || '', order.id)}
                                className="p-1 hover:bg-gray-200 rounded text-gray-500 transition-colors"
                                title="Copy TrxID"
                              >
                                {copiedId === order.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                              </button>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">None provided</span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-[11px]">
                          {order.manualPaymentDetails?.senderNumber ? (
                            <span className="font-mono text-gray-800">
                              Sender: {order.manualPaymentDetails.senderNumber}
                            </span>
                          ) : order.manualPaymentDetails?.bankName ? (
                            <span className="text-gray-700">{order.manualPaymentDetails.bankName}</span>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>

                        <td className="py-3 px-4 font-black text-gray-900">
                          {formatBDT(order.totalAmount)}
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              order.paymentStatus === 'PAID' || order.paymentStatus === 'Paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : order.paymentStatus === 'PAYMENT_VERIFICATION_REQUIRED'
                                ? 'bg-amber-100 text-amber-800 animate-pulse'
                                : order.paymentStatus === 'PAYMENT_FAILED' || order.paymentStatus === 'Failed'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {order.paymentStatus}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          {order.paymentStatus === 'PAYMENT_VERIFICATION_REQUIRED' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleApprove(order.id)}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 shadow-xs transition-colors"
                              >
                                <Check className="w-3 h-3" />
                                <span>Approve (PAID)</span>
                              </button>

                              <button
                                onClick={() => setRejectOrderId(order.id)}
                                className="px-2.5 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg font-bold text-[11px] flex items-center gap-1 transition-colors"
                              >
                                <XCircle className="w-3 h-3" />
                                <span>Reject</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-gray-400">
                              {order.paymentStatus === 'PAID' || order.paymentStatus === 'Paid' ? 'Verified' : 'Processed'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SETTLEMENT LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h2 className="text-sm font-extrabold text-gray-900">All Payment Transactions & Settled Invoices</h2>
              <p className="text-xs text-gray-500">Comprehensive audit trail of online gateway callbacks and manual approvals</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Gateway / Method</th>
                  <th className="py-3 px-4">Transaction / Val ID</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Payment Status</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50/70">
                    <td className="py-3 px-4 font-bold text-gray-900">#{o.orderNumber}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold">{o.customerName}</p>
                      <p className="text-[10.5px] text-gray-400">{o.phone}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-gray-800">{o.paymentGateway || o.paymentMethod}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      {o.paymentGatewayValId || o.transactionReference || 'N/A'}
                    </td>
                    <td className="py-3 px-4 font-black text-gray-900">{formatBDT(o.totalAmount)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          o.paymentStatus === 'PAID' || o.paymentStatus === 'Paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : o.paymentStatus === 'PAYMENT_VERIFICATION_REQUIRED'
                            ? 'bg-amber-100 text-amber-800'
                            : o.paymentStatus === 'PAYMENT_FAILED' || o.paymentStatus === 'Failed'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-400 text-[10.5px]">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reject Payment Modal */}
      {rejectOrderId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 border border-gray-100">
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="w-5 h-5" />
              <h3 className="font-extrabold text-sm text-gray-900">Reject Payment Reference</h3>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Please enter the reason why this customer payment reference could not be verified. The order will be marked as
              <strong> PAYMENT_FAILED</strong> and the customer can re-submit or choose Cash on Delivery.
            </p>

            <div>
              <label className="font-bold text-gray-700 text-xs block mb-1">Rejection Reason</label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="e.g. TrxID not found in bKash statement. Amount mismatch."
                className="w-full bg-gray-50 text-xs p-3 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectOrderId(null)}
                className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-full text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleReject(rejectOrderId)}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs font-bold transition-all shadow-xs"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
