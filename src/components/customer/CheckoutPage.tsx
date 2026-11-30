import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatBDT } from '../../utils/formatters';
import {
  ShieldCheck,
  Truck,
  CheckCircle,
  CreditCard,
  Phone,
  Lock,
  Building2,
  HelpCircle,
  Copy,
  Check,
  AlertCircle,
  ExternalLink,
  Info,
} from 'lucide-react';
import { PaymentMethod, ManualPaymentDetails } from '../../types';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';
import { BangladeshAddressPicker } from '../common/BangladeshAddressPicker';

interface CheckoutPageProps {
  onNavigate: (tab: string, param?: any) => void;
  onOrderPlaced: (orderId: string) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ onNavigate, onOrderPlaced }) => {
  const {
    cart,
    cartTotal,
    appliedCoupon,
    settings,
    currentUser,
    addresses,
    placeOrder,
    showToast,
  } = useStore();

  const [fullName, setFullName] = useState(currentUser?.displayName || '');
  const [phone, setPhone] = useState(currentUser?.phoneNumber || '');
  const [altPhone, setAltPhone] = useState('');
  const [address, setAddress] = useState('');
  const [division, setDivision] = useState('Dhaka');
  const [city, setCity] = useState('Dhaka');
  const [thana, setThana] = useState('Dhanmondi');
  const [area, setArea] = useState('Dhanmondi');
  const [postalCode, setPostalCode] = useState('1205');
  const [orderNotes, setOrderNotes] = useState('');

  const [shippingLocation, setShippingLocation] = useState<'inside-dhaka' | 'outside-dhaka'>('inside-dhaka');

  // Available Payment Methods
  // Determine default payment method
  const isOnlineEnabled = settings.onlinePaymentEnabled !== false && settings.paymentGateway?.onlinePaymentEnabled !== false;
  const isCodEnabled = settings.allowCashOnDelivery !== false && settings.paymentGateway?.codEnabled !== false;
  const isManualBkashEnabled = Boolean(settings.manualBkash?.enabled);
  const isManualNagadEnabled = Boolean(settings.manualNagad?.enabled);
  const isBankEnabled = Boolean(settings.bankAccount?.enabled);
  const isBankConfigured = Boolean(
    settings.bankAccount &&
    settings.bankAccount.enabled !== false &&
    settings.bankAccount.bankName?.trim() &&
    settings.bankAccount.accountName?.trim() &&
    settings.bankAccount.accountNumber?.trim() &&
    settings.bankAccount.branchName?.trim()
  );

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>(
    isOnlineEnabled ? 'Online Payment (SSLCOMMERZ)' : isCodEnabled ? 'Cash on Delivery' : 'Manual bKash'
  );

  // Manual payment form states
  const [bkashSenderNumber, setBkashSenderNumber] = useState('');
  const [bkashTrxId, setBkashTrxId] = useState('');

  const [nagadSenderNumber, setNagadSenderNumber] = useState('');
  const [nagadTrxId, setNagadTrxId] = useState('');

  const [bankSenderName, setBankSenderName] = useState('');
  const [bankTrxRef, setBankTrxRef] = useState('');
  const [bankSenderAccount, setBankSenderAccount] = useState('');

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [redirectingToGateway, setRedirectingToGateway] = useState(false);

  // Delivery fee calculation
  const deliveryFee =
    cartTotal >= (settings.freeShippingThreshold || 3000)
      ? 0
      : shippingLocation === 'inside-dhaka'
      ? (settings.insideDhakaDeliveryCharge || 70)
      : (settings.outsideDhakaDeliveryCharge || 130);

  const discountAmount = appliedCoupon
    ? (appliedCoupon.discountAmount ??
        (appliedCoupon.discountType === 'percentage'
          ? Math.min((cartTotal * (appliedCoupon.discountValue || 0)) / 100, appliedCoupon.maxDiscount || Infinity)
          : (appliedCoupon.discountValue || 0))) || 0
    : 0;
  const grandTotal = Math.max(0, cartTotal - discountAmount + deliveryFee);

  const handleCopy = (text: string, label: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(label);
      showToast(`${label} copied to clipboard!`, 'info');
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleDivisionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setDivision(val);
    if (val === 'Dhaka') {
      setShippingLocation('inside-dhaka');
      setCity('Dhaka City');
    } else {
      setShippingLocation('outside-dhaka');
      setCity(val);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting || redirectingToGateway) return;

    if (!fullName.trim()) {
      showToast('Please enter your full name', 'warning');
      return;
    }

    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone.length < 11 || !/^01\d{9}$/.test(cleanPhone)) {
      showToast('Please enter a valid 11-digit Bangladeshi mobile number (e.g. 017XXXXXXXX)', 'warning');
      return;
    }

    if (!address.trim()) {
      showToast('Please enter your delivery street address', 'warning');
      return;
    }

    if (!area.trim()) {
      showToast('Please enter your Thana / Area', 'warning');
      return;
    }

    if (cart.length === 0) {
      showToast('Your shopping bag is empty', 'warning');
      onNavigate('home');
      return;
    }

    // Validate Manual payment inputs
    let manualDetails: ManualPaymentDetails | undefined = undefined;
    let transactionRef: string | undefined = undefined;

    if (selectedMethod === 'Manual bKash') {
      if (!bkashTrxId.trim()) {
        showToast('Please enter your bKash Transaction ID (TrxID)', 'warning');
        return;
      }
      if (!bkashSenderNumber.trim() || bkashSenderNumber.trim().length < 11) {
        showToast('Please enter your 11-digit Sender bKash Number', 'warning');
        return;
      }
      transactionRef = bkashTrxId.trim().toUpperCase();
      manualDetails = {
        method: 'bKash',
        senderNumber: bkashSenderNumber.trim(),
        transactionId: transactionRef,
        notes: `Sender bKash: ${bkashSenderNumber.trim()}, TrxID: ${transactionRef}`,
      };
    } else if (selectedMethod === 'Manual Nagad') {
      if (!nagadTrxId.trim()) {
        showToast('Please enter your Nagad Transaction ID (TrxID)', 'warning');
        return;
      }
      if (!nagadSenderNumber.trim() || nagadSenderNumber.trim().length < 11) {
        showToast('Please enter your 11-digit Sender Nagad Number', 'warning');
        return;
      }
      transactionRef = nagadTrxId.trim().toUpperCase();
      manualDetails = {
        method: 'Nagad',
        senderNumber: nagadSenderNumber.trim(),
        transactionId: transactionRef,
        notes: `Sender Nagad: ${nagadSenderNumber.trim()}, TrxID: ${transactionRef}`,
      };
    } else if (selectedMethod === 'Bank Transfer') {
      if (!isBankConfigured) {
        showToast('Bank transfer information is currently unavailable. Please choose another payment method.', 'warning');
        return;
      }
      if (!bankTrxRef.trim()) {
        showToast('Please enter your Bank Deposit / EFT Transaction Reference', 'warning');
        return;
      }
      if (!bankSenderName.trim()) {
        showToast('Please enter Sender Account / Depositor Name', 'warning');
        return;
      }
      transactionRef = bankTrxRef.trim();
      manualDetails = {
        method: 'Bank Transfer',
        senderNumber: bankSenderAccount.trim() || undefined,
        transactionId: transactionRef,
        bankName: bankSenderName.trim(),
        notes: `Depositor: ${bankSenderName.trim()}, Account/Ref: ${transactionRef}`,
      };
    }

    setIsSubmitting(true);

    try {
      // 1. Create order in system
      const order = await placeOrder({
        customerName: fullName.trim(),
        phone: cleanPhone,
        deliveryAddress: address.trim(),
        city: city.trim(),
        area: area.trim(),
        postalCode: postalCode.trim() || '1200',
        division: division.trim(),
        district: city.trim(),
        thana: thana.trim(),
        paymentMethod: selectedMethod,
        ...(orderNotes.trim() ? { notes: orderNotes.trim() } : {}),
        ...(transactionRef ? { transactionReference: transactionRef } : {}),
        ...(manualDetails ? { manualPaymentDetails: manualDetails } : {}),
        paymentStatus:
          selectedMethod === 'Online Payment (SSLCOMMERZ)'
            ? 'PENDING_PAYMENT'
            : selectedMethod === 'Cash on Delivery'
            ? 'Pending'
            : 'PAYMENT_VERIFICATION_REQUIRED',
        orderStatus: 'Pending',
        ...(selectedMethod === 'Online Payment (SSLCOMMERZ)' ? { paymentGateway: 'SSLCOMMERZ' } : {}),
      });

      // 2. If Online Payment Gateway (SSLCOMMERZ), initiate secure hosted payment session
      if (selectedMethod === 'Online Payment (SSLCOMMERZ)') {
        setRedirectingToGateway(true);
        showToast('Initiating SSLCOMMERZ secure payment gateway...', 'info');

        try {
          const initRes = await fetch('/api/payment/sslcommerz/init', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: order.id,
              amount: grandTotal,
              currency: 'BDT',
              customerName: fullName.trim(),
              customerEmail: currentUser?.email || 'customer@example.com',
              customerPhone: cleanPhone,
              address: address.trim(),
              city: city.trim(),
              postalCode: postalCode.trim() || '1200',
            }),
          });

          const initData = await initRes.json();

          if (initData.status === 'SUCCESS' && initData.gatewayUrl) {
            // Redirect customer safely to SSLCOMMERZ Hosted Checkout page
            window.location.href = initData.gatewayUrl;
            return;
          } else {
            console.warn('Gateway session init note:', initData);
            // If offline/sandbox fallback or container mode, notify customer
            showToast(
              initData.message || 'Payment gateway initiated in sandbox mode.',
              'info'
            );
            setIsSubmitting(false);
            setRedirectingToGateway(false);
            onOrderPlaced(order.id);
            return;
          }
        } catch (apiErr) {
          console.error('Failed to contact payment gateway API:', apiErr);
          showToast('Order saved! Please complete payment verification or contact support.', 'warning');
          setIsSubmitting(false);
          setRedirectingToGateway(false);
          onOrderPlaced(order.id);
          return;
        }
      }

      // For COD or Manual payment
      setIsSubmitting(false);
      showToast(
        selectedMethod === 'Cash on Delivery'
          ? 'Order placed successfully with Cash on Delivery!'
          : 'Order placed! Your transaction reference is submitted for verification.',
        'success'
      );
      onOrderPlaced(order.id);
    } catch (err: any) {
      console.error('Order placement error:', err);
      setIsSubmitting(false);
      setRedirectingToGateway(false);
      showToast('Failed to place order. Please check details and try again.', 'error');
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-md mx-auto py-20 text-center px-4">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
          <Truck className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-gray-900">Your shopping bag is empty</h2>
        <p className="text-xs text-gray-500 mt-1">Add your favorite Pakistani, Indian, or Fusion lawn outfits before checkout.</p>
        <button
          onClick={() => onNavigate('home')}
          className="mt-6 px-6 py-2.5 bg-black text-white text-xs font-bold rounded-full hover:bg-gray-800 transition-all shadow-xs"
        >
          Explore Collection
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Page Title & Breadcrumb */}
      <div className="border-b border-gray-100 pb-4">
        <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
          Checkout & Payment
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Delivery across Bangladesh • 256-bit SSL Encrypted • 100% Authentic Originals
        </p>
      </div>

      {/* Security Banner: Strictly No Card or PIN Stored */}
      <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex items-start gap-3 text-xs text-emerald-900">
        <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">Safe & Secure Payment Guarantee</p>
          <p className="text-emerald-800 text-[11px] leading-relaxed">
            We <strong className="font-bold">never store card numbers, CVV, OTP, or mobile wallet PINs</strong>.
            Online payments are processed directly on SSLCOMMERZ bank-grade hosted checkout.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmitOrder}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Columns: Customer Information, Address, Payment Methods */}
          <div className="lg:col-span-2 space-y-6">
            {/* 1. Contact Info */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-xs space-y-4">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-900 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center text-[10px] font-bold">1</span>
                <span>Customer Information</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sadia Rahman"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black transition-colors"
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">Mobile Number (11 Digits) *</label>
                  <input
                    type="tel"
                    required
                    placeholder="01XXXXXXXXX"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-mono transition-colors"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Courier delivery agent will call this number</p>
                </div>

                <div className="sm:col-span-2">
                  <label className="font-medium text-gray-600 block mb-1">Alternative Phone Number (Optional)</label>
                  <input
                    type="tel"
                    placeholder="e.g. 018XXXXXXXX"
                    value={altPhone}
                    onChange={e => setAltPhone(e.target.value)}
                    className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-mono"
                  />
                </div>
              </div>
            </div>

            {/* 2. Shipping Address */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center text-[10px] font-bold">2</span>
                  <span>Delivery Address in Bangladesh / ডেলিভারি ঠিকানা</span>
                </h2>
                {addresses && addresses.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Saved:</span>
                    {addresses.map((savedAddr) => (
                      <button
                        key={savedAddr.id}
                        type="button"
                        onClick={() => {
                          setDivision(savedAddr.division || 'Dhaka');
                          setCity(savedAddr.district || savedAddr.city || 'Dhaka');
                          setThana(savedAddr.thana || savedAddr.area || 'Dhanmondi');
                          setArea(savedAddr.area || savedAddr.thana || 'Dhanmondi');
                          setPostalCode(savedAddr.postalCode || '1205');
                          setAddress(savedAddr.addressLine || '');
                          if (savedAddr.recipientName) setFullName(savedAddr.recipientName);
                          if (savedAddr.phone) setPhone(savedAddr.phone);
                          showToast(`Applied saved address: ${savedAddr.label}`, 'info');
                        }}
                        className="px-2.5 py-1 bg-gray-100 hover:bg-black hover:text-white rounded-lg text-[10px] font-semibold text-gray-700 transition-colors cursor-pointer"
                      >
                        📍 {savedAddr.label} ({savedAddr.area || savedAddr.city})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <BangladeshAddressPicker
                values={{
                  division,
                  district: city,
                  thana,
                  area,
                  postalCode,
                  addressLine: address,
                }}
                onChange={(updates) => {
                  if (updates.division !== undefined) setDivision(updates.division);
                  if (updates.district !== undefined) setCity(updates.district);
                  if (updates.thana !== undefined) setThana(updates.thana);
                  if (updates.area !== undefined) setArea(updates.area);
                  if (updates.postalCode !== undefined) setPostalCode(updates.postalCode);
                  if (updates.addressLine !== undefined) setAddress(updates.addressLine);
                }}
                onShippingLocationChange={(loc) => setShippingLocation(loc)}
              />

              {/* Delivery Notes */}
              <div>
                <label className="font-bold text-gray-700 text-xs block mb-1">
                  Delivery Notes / বিশেষ ডেলিভারি নির্দেশনা (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Please call before delivery, leave with building reception/security guard if unavailable"
                  value={orderNotes}
                  onChange={e => setOrderNotes(e.target.value)}
                  className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
                />
              </div>
            </div>

            {/* 3. Payment Method Selection */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center text-[10px] font-bold">3</span>
                  <span>Payment Method</span>
                </h2>
                <span className="text-[11px] font-medium text-gray-500 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-emerald-600" />
                  SSLCOMMERZ 256-Bit TLS
                </span>
              </div>

              {/* Payment Options Grid */}
              <div className="space-y-3">
                {/* 1. Online Payment Gateway (SSLCOMMERZ) */}
                {isOnlineEnabled && (
                  <label
                    onClick={() => setSelectedMethod('Online Payment (SSLCOMMERZ)')}
                    className={`block p-4 rounded-2xl border transition-all cursor-pointer ${
                      selectedMethod === 'Online Payment (SSLCOMMERZ)'
                        ? 'border-black bg-gray-50/90 shadow-xs ring-1 ring-black'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={selectedMethod === 'Online Payment (SSLCOMMERZ)'}
                          onChange={() => setSelectedMethod('Online Payment (SSLCOMMERZ)')}
                          className="mt-1 accent-black"
                        />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-xs text-gray-900">
                              Online Payment (Cards & Mobile Wallets)
                            </span>
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                              Instant Confirmation
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-1">
                            Visa, Mastercard, AMEX, bKash, Nagad, Rocket, Upay, City Bank, DBBL, Brac Bank
                          </p>

                          {/* Channel Badges */}
                          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                            <span className="px-2 py-0.5 bg-white border border-gray-200 text-blue-800 font-bold text-[10px] rounded-md">
                              VISA
                            </span>
                            <span className="px-2 py-0.5 bg-white border border-gray-200 text-red-600 font-bold text-[10px] rounded-md">
                              Mastercard
                            </span>
                            <span className="px-2 py-0.5 bg-white border border-gray-200 text-pink-600 font-bold text-[10px] rounded-md">
                              bKash
                            </span>
                            <span className="px-2 py-0.5 bg-white border border-gray-200 text-orange-600 font-bold text-[10px] rounded-md">
                              Nagad
                            </span>
                            <span className="px-2 py-0.5 bg-white border border-gray-200 text-purple-600 font-bold text-[10px] rounded-md">
                              Rocket
                            </span>
                            <span className="px-2 py-0.5 bg-white border border-gray-200 text-gray-700 font-semibold text-[10px] rounded-md">
                              Net Banking
                            </span>
                          </div>
                        </div>
                      </div>
                      <CreditCard className="w-5 h-5 text-gray-700 shrink-0" />
                    </div>

                    {selectedMethod === 'Online Payment (SSLCOMMERZ)' && (
                      <div className="mt-3.5 pt-3 border-t border-gray-200/70 text-[11px] text-gray-600 space-y-1 bg-white/70 p-3 rounded-xl">
                        <p className="flex items-center gap-1.5 font-semibold text-gray-900">
                          <ExternalLink className="w-3 h-3 text-emerald-600" />
                          Secure Hosted Gateway Checkout
                        </p>
                        <p className="text-gray-500 text-[10.5px]">
                          Upon clicking &quot;Pay & Place Order&quot;, you will be securely redirected to SSLCOMMERZ
                          to enter your payment details on the official bank gateway page. Your credentials stay strictly between you and your bank.
                        </p>
                      </div>
                    )}
                  </label>
                )}

                {/* 2. Manual bKash */}
                {isManualBkashEnabled && (
                  <label
                    onClick={() => setSelectedMethod('Manual bKash')}
                    className={`block p-4 rounded-2xl border transition-all cursor-pointer ${
                      selectedMethod === 'Manual bKash'
                        ? 'border-pink-600 bg-pink-50/40 shadow-xs ring-1 ring-pink-600'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={selectedMethod === 'Manual bKash'}
                          onChange={() => setSelectedMethod('Manual bKash')}
                          className="mt-1 accent-pink-600"
                        />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-xs text-pink-900">
                              Manual bKash ({settings.manualBkash?.accountType || 'Personal'})
                            </span>
                            <span className="px-2 py-0.5 bg-pink-100 text-pink-800 text-[10px] font-bold rounded-full">
                              Manual TrxID Verification
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            Send money to our bKash account and submit your Transaction ID (TrxID)
                          </p>
                        </div>
                      </div>
                      <span className="font-black text-xs text-pink-600 px-2 py-1 bg-pink-100 rounded-md">bKash</span>
                    </div>

                    {selectedMethod === 'Manual bKash' && (
                      <div className="mt-4 pt-3 border-t border-pink-200/80 space-y-3 bg-white p-4 rounded-xl border border-pink-100">
                        {/* Account Details Box */}
                        <div className="flex items-center justify-between bg-pink-50 p-3 rounded-xl border border-pink-200 text-xs">
                          <div>
                            <span className="text-[10px] text-pink-700 font-bold uppercase block">
                              bKash {settings.manualBkash?.accountType} Number
                            </span>
                            <span className="font-mono font-black text-sm text-pink-950">
                              {settings.manualBkash?.accountNumber || '01XXXXXXXXX'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              handleCopy(settings.manualBkash?.accountNumber || '', 'bKash Number');
                            }}
                            className="px-3 py-1 bg-pink-600 hover:bg-pink-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                          >
                            {copiedField === 'bKash Number' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedField === 'bKash Number' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>

                        {/* Instructions */}
                        <p className="text-[11px] text-gray-600 whitespace-pre-line leading-relaxed">
                          {settings.manualBkash?.instructions ||
                            '1. Go to your bKash app or dial *247#\n2. Select "Send Money" or "Make Payment" to the number above\n3. Enter amount exactly matching your order total\n4. Copy the Transaction ID (TrxID) and enter below.'}
                        </p>

                        {/* Inputs */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="font-bold text-gray-700 text-[11px] block mb-1">
                              Sender bKash Number *
                            </label>
                            <input
                              type="tel"
                              placeholder="01XXXXXXXXX"
                              value={bkashSenderNumber}
                              onChange={e => setBkashSenderNumber(e.target.value)}
                              onClick={e => e.stopPropagation()}
                              className="w-full bg-gray-50 text-xs px-3 py-2 rounded-xl border border-gray-200 font-mono focus:outline-none focus:border-pink-600"
                            />
                          </div>

                          <div>
                            <label className="font-bold text-gray-700 text-[11px] block mb-1">
                              bKash Transaction ID (TrxID) *
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. BL92A8XYZ"
                              value={bkashTrxId}
                              onChange={e => setBkashTrxId(e.target.value.toUpperCase())}
                              onClick={e => e.stopPropagation()}
                              className="w-full bg-gray-50 text-xs px-3 py-2 rounded-xl border border-gray-200 font-mono uppercase focus:outline-none focus:border-pink-600"
                            />
                          </div>
                        </div>

                        <p className="text-[10px] text-gray-400 italic">
                          🔒 We will NEVER ask for your bKash PIN or OTP.
                        </p>
                      </div>
                    )}
                  </label>
                )}

                {/* 3. Manual Nagad */}
                {isManualNagadEnabled && (
                  <label
                    onClick={() => setSelectedMethod('Manual Nagad')}
                    className={`block p-4 rounded-2xl border transition-all cursor-pointer ${
                      selectedMethod === 'Manual Nagad'
                        ? 'border-orange-600 bg-orange-50/40 shadow-xs ring-1 ring-orange-600'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={selectedMethod === 'Manual Nagad'}
                          onChange={() => setSelectedMethod('Manual Nagad')}
                          className="mt-1 accent-orange-600"
                        />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-xs text-orange-900">
                              Manual Nagad ({settings.manualNagad?.accountType || 'Personal'})
                            </span>
                            <span className="px-2 py-0.5 bg-orange-100 text-orange-800 text-[10px] font-bold rounded-full">
                              Manual TrxID Verification
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            Send money to our Nagad account and provide Transaction ID
                          </p>
                        </div>
                      </div>
                      <span className="font-black text-xs text-orange-600 px-2 py-1 bg-orange-100 rounded-md">Nagad</span>
                    </div>

                    {selectedMethod === 'Manual Nagad' && (
                      <div className="mt-4 pt-3 border-t border-orange-200/80 space-y-3 bg-white p-4 rounded-xl border border-orange-100">
                        {/* Account Details Box */}
                        <div className="flex items-center justify-between bg-orange-50 p-3 rounded-xl border border-orange-200 text-xs">
                          <div>
                            <span className="text-[10px] text-orange-700 font-bold uppercase block">
                              Nagad {settings.manualNagad?.accountType} Number
                            </span>
                            <span className="font-mono font-black text-sm text-orange-950">
                              {settings.manualNagad?.accountNumber || '01XXXXXXXXX'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              handleCopy(settings.manualNagad?.accountNumber || '', 'Nagad Number');
                            }}
                            className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                          >
                            {copiedField === 'Nagad Number' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedField === 'Nagad Number' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>

                        {/* Instructions */}
                        <p className="text-[11px] text-gray-600 whitespace-pre-line leading-relaxed">
                          {settings.manualNagad?.instructions ||
                            '1. Open your Nagad app or dial *167#\n2. Send Money / Make Payment to the Nagad number above\n3. Copy the 8-digit Nagad Transaction ID and enter below.'}
                        </p>

                        {/* Inputs */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="font-bold text-gray-700 text-[11px] block mb-1">
                              Sender Nagad Number *
                            </label>
                            <input
                              type="tel"
                              placeholder="01XXXXXXXXX"
                              value={nagadSenderNumber}
                              onChange={e => setNagadSenderNumber(e.target.value)}
                              onClick={e => e.stopPropagation()}
                              className="w-full bg-gray-50 text-xs px-3 py-2 rounded-xl border border-gray-200 font-mono focus:outline-none focus:border-orange-600"
                            />
                          </div>

                          <div>
                            <label className="font-bold text-gray-700 text-[11px] block mb-1">
                              Nagad Transaction ID (TrxID) *
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. 71A9XZ23"
                              value={nagadTrxId}
                              onChange={e => setNagadTrxId(e.target.value.toUpperCase())}
                              onClick={e => e.stopPropagation()}
                              className="w-full bg-gray-50 text-xs px-3 py-2 rounded-xl border border-gray-200 font-mono uppercase focus:outline-none focus:border-orange-600"
                            />
                          </div>
                        </div>

                        <p className="text-[10px] text-gray-400 italic">
                          🔒 Never disclose your Nagad PIN or OTP.
                        </p>
                      </div>
                    )}
                  </label>
                )}

                {/* 4. Bank Transfer */}
                {isBankEnabled && (
                  <label
                    onClick={() => setSelectedMethod('Bank Transfer')}
                    className={`block p-4 rounded-2xl border transition-all cursor-pointer ${
                      selectedMethod === 'Bank Transfer'
                        ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-1 ring-indigo-600'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={selectedMethod === 'Bank Transfer'}
                          onChange={() => setSelectedMethod('Bank Transfer')}
                          className="mt-1 accent-indigo-600"
                        />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-xs text-indigo-900">
                              Direct Bank Transfer / Deposit (EFT / BEFTN / NPSB)
                            </span>
                            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] font-bold rounded-full">
                              Manual Bank Verification
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            Deposit to our official Bangladeshi bank account and attach transfer reference
                          </p>
                        </div>
                      </div>
                      <Building2 className="w-5 h-5 text-indigo-700 shrink-0" />
                    </div>

                    {selectedMethod === 'Bank Transfer' && (
                      <div className="mt-4 pt-3 border-t border-indigo-200/80 space-y-3 bg-white p-4 rounded-xl border border-indigo-100">
                        {!isBankConfigured ? (
                          <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                            <span className="font-medium">Bank transfer information is currently unavailable.</span>
                          </div>
                        ) : (
                          <>
                            {/* Bank Account Info Card */}
                            <div className="bg-indigo-50/80 p-3.5 rounded-xl border border-indigo-200 text-xs space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-gray-500 text-[11px]">Bank:</span>
                                <span className="font-bold text-gray-900">{settings.bankAccount?.bankName}</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-gray-500 text-[11px]">Account Name:</span>
                                <span className="font-bold text-gray-900">{settings.bankAccount?.accountName}</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-gray-500 text-[11px]">Account Number:</span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-black text-indigo-950">
                                    {settings.bankAccount?.accountNumber}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      handleCopy(settings.bankAccount?.accountNumber || '', 'Bank Account');
                                    }}
                                    className="px-2 py-0.5 bg-indigo-600 text-white rounded text-[10px] font-bold"
                                  >
                                    {copiedField === 'Bank Account' ? 'Copied' : 'Copy'}
                                  </button>
                                </div>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-gray-500 text-[11px]">Branch & Routing:</span>
                                <span className="text-gray-700">
                                  {settings.bankAccount?.branchName}
                                  {settings.bankAccount?.routingNumber ? ` (Routing: ${settings.bankAccount.routingNumber})` : ''}
                                </span>
                              </div>
                            </div>

                            {/* Instructions */}
                            <p className="text-[11px] text-gray-600 whitespace-pre-line leading-relaxed">
                              {settings.bankAccount?.instructions ||
                                'Transfer total amount via Internet Banking (NPSB/BEFTN) or cash deposit, then enter your transaction reference and sender bank account name below.'}
                            </p>

                            {/* Inputs */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                              <div>
                                <label className="font-bold text-gray-700 text-[11px] block mb-1">
                                  Depositor / Sender Bank Name *
                                </label>
                                <input
                                  type="text"
                                  placeholder="e.g. City Bank / Brac Bank"
                                  value={bankSenderName}
                                  onChange={e => setBankSenderName(e.target.value)}
                                  onClick={e => e.stopPropagation()}
                                  className="w-full bg-gray-50 text-xs px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-indigo-600"
                                />
                              </div>

                              <div>
                                <label className="font-bold text-gray-700 text-[11px] block mb-1">
                                  Transaction Reference / Deposit Slip No. *
                                </label>
                                <input
                                  type="text"
                                  placeholder="e.g. FT2409018423"
                                  value={bankTrxRef}
                                  onChange={e => setBankTrxRef(e.target.value)}
                                  onClick={e => e.stopPropagation()}
                                  className="w-full bg-gray-50 text-xs px-3 py-2 rounded-xl border border-gray-200 font-mono focus:outline-none focus:border-indigo-600"
                                />
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </label>
                )}

                {/* 5. Cash on Delivery (COD) */}
                {isCodEnabled && (
                  <label
                    onClick={() => setSelectedMethod('Cash on Delivery')}
                    className={`block p-4 rounded-2xl border transition-all cursor-pointer ${
                      selectedMethod === 'Cash on Delivery'
                        ? 'border-black bg-gray-50/90 shadow-xs ring-1 ring-black'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={selectedMethod === 'Cash on Delivery'}
                          onChange={() => setSelectedMethod('Cash on Delivery')}
                          className="mt-1 accent-black"
                        />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-xs text-gray-900">
                              Cash on Delivery (COD)
                            </span>
                            <span className="px-2 py-0.5 bg-gray-200 text-gray-800 text-[10px] font-bold rounded-full">
                              Pay in Cash Upon Arrival
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            Hand cash payment directly to the delivery rider when your parcel is delivered
                          </p>
                        </div>
                      </div>
                      <Truck className="w-5 h-5 text-gray-700 shrink-0" />
                    </div>
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary & Place Order */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-xs space-y-5 sticky top-24">
            <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center justify-between">
              <span>Order Summary</span>
              <span className="text-xs font-normal text-gray-500">{cart.length} item{cart.length > 1 ? 's' : ''}</span>
            </h2>

            {/* Item list */}
            <div className="max-h-56 overflow-y-auto divide-y divide-gray-100 text-xs pr-1">
              {cart.map((item, idx) => {
                const itemProd = item.product || {
                  id: item.productId || item.id,
                  name: item.name,
                  category: (item as any).category || 'Collection',
                  images: [item.image].filter(Boolean),
                  salePrice: item.price,
                };
                const itemImg = itemProd.images?.[0] || item.image || 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80';
                const itemName = itemProd.name || item.name;
                const itemPrice = itemProd.salePrice || item.price || 0;
                const itemKey = item.id || `${item.productId || idx}-${item.selectedSize || ''}-${item.selectedColor || ''}`;

                return (
                  <div key={itemKey} className="py-2.5 flex items-center gap-3">
                    <SafeImage
                      src={itemImg || SAFE_FALLBACK_IMAGE}
                      alt={itemName}
                      className="w-11 h-13 object-cover rounded-xl bg-gray-100 shrink-0 border border-gray-100"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate text-xs">{itemName}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        {item.selectedSize && `Size: ${item.selectedSize}`}
                        {item.selectedSize && item.selectedColor && ' • '}
                        {item.selectedColor && `Color: ${item.selectedColor}`}
                      </p>
                      <p className="text-[10px] text-gray-400">Qty: {item.quantity}</p>
                    </div>
                    <span className="font-bold text-gray-900 text-xs">
                      {formatBDT(itemPrice * item.quantity)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Calculations Breakdown */}
            <div className="space-y-2.5 text-xs text-gray-600 border-t border-gray-100 pt-3">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-gray-900">{formatBDT(cartTotal)}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-pink-600 font-medium">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span>-{formatBDT(discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <div>
                  <span>Shipping</span>
                  <span className="text-[11px] text-gray-400 block">
                    {shippingLocation === 'inside-dhaka' ? 'Inside Dhaka (24-48 hrs)' : 'Outside Dhaka (48-72 hrs)'}
                  </span>
                </div>
                <span className="font-semibold text-gray-900">
                  {deliveryFee === 0 ? <span className="text-emerald-600 font-bold">FREE</span> : formatBDT(deliveryFee)}
                </span>
              </div>

              <div className="border-t border-gray-100 pt-3 flex justify-between text-sm font-extrabold text-[#111827]">
                <span>Total Payable</span>
                <span className="text-base text-black">{formatBDT(grandTotal)}</span>
              </div>
            </div>

            {/* Selected payment reminder */}
            <div className="bg-gray-50 p-3 rounded-xl border border-gray-200/80 text-[11px] text-gray-600 flex items-center justify-between">
              <span>Selected Method:</span>
              <span className="font-bold text-gray-900">{selectedMethod}</span>
            </div>

            {/* Submit / Proceed CTA */}
            <button
              type="submit"
              disabled={isSubmitting || redirectingToGateway}
              className="w-full py-3.5 bg-black hover:bg-gray-800 active:scale-98 text-white font-extrabold rounded-full text-xs sm:text-sm shadow-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              {redirectingToGateway ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Connecting to SSLCOMMERZ Gateway...</span>
                </>
              ) : isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Processing Order...</span>
                </>
              ) : selectedMethod === 'Online Payment (SSLCOMMERZ)' ? (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>Pay {formatBDT(grandTotal)} via SSLCOMMERZ</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Place Order • {formatBDT(grandTotal)}</span>
                </>
              )}
            </button>

            <div className="space-y-1 pt-1 text-center">
              <p className="text-[10px] text-gray-400 flex items-center justify-center gap-1">
                <CheckCircle className="w-3 h-3 text-emerald-500" />
                Verified authentic original products with replacement guarantee
              </p>
              <p className="text-[10px] text-gray-500">
                Support: <span className="font-semibold text-gray-800">{settings.phone}</span>
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
