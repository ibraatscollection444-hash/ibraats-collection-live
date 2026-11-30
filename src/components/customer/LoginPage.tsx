import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  ShieldCheck,
  User,
  Mail,
  Lock,
  ArrowRight,
  Phone,
  AlertCircle,
  Loader2,
  MapPin,
  ChevronDown,
  ChevronUp,
  KeyRound,
  Sparkles,
  Copy,
  Check,
  Eye,
  EyeOff,
  X,
  ExternalLink,
  CheckCircle2,
  Smartphone,
  Shield,
  RotateCcw,
} from 'lucide-react';
import { ADMIN_EMAIL, ADMIN_PHONE, extractResetCode } from '../../firebase/auth';
import { BangladeshAddressPicker, AddressFormValues } from '../common/BangladeshAddressPicker';
import { StoreLogo } from '../common/StoreLogo';

interface LoginPageProps {
  onNavigate: (tab: string, param?: any) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate }) => {
  const {
    login,
    register,
    isAdmin,
    sendCustomerPasswordReset,
    confirmCustomerPasswordReset,
    sendPhoneResetOtp,
    verifyPhoneOtpAndReset,
    generateStrongPassword,
    addAddress,
  } = useStore();

  const [isRegister, setIsRegister] = useState(false);

  // Main Form states
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successInfo, setSuccessInfo] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Optional delivery address during registration
  const [includeAddress, setIncludeAddress] = useState(false);
  const [addressValues, setAddressValues] = useState<AddressFormValues>({
    division: 'Dhaka',
    district: 'Dhaka',
    thana: 'Dhanmondi',
    area: 'Dhanmondi',
    postalCode: '1205',
    addressLine: '',
  });

  // Forgot Password Modal States
  const [showForgotModal, setShowForgotModal] = useState(false);
  // Method: 'phone-otp' (Mobile OTP) | 'email-link' (Email Reset Link)
  const [resetMethod, setResetMethod] = useState<'phone-otp' | 'email-link'>('phone-otp');

  // Phone OTP Reset States
  const [phoneOtpStep, setPhoneOtpStep] = useState<'enter-phone' | 'enter-otp-and-pass'>('enter-phone');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [otpPreviewCode, setOtpPreviewCode] = useState('');
  const [phoneResetError, setPhoneResetError] = useState('');
  const [phoneResetSuccess, setPhoneResetSuccess] = useState('');
  const [isPhoneResetLoading, setIsPhoneResetLoading] = useState(false);

  // Email Reset States
  const [emailResetStep, setEmailResetStep] = useState<'request' | 'sent' | 'set-password'>('request');
  const [resetEmailIdentifier, setResetEmailIdentifier] = useState('');
  const [sentEmailAddress, setSentEmailAddress] = useState('');
  const [resetCodeOrLink, setResetCodeOrLink] = useState('');
  const [emailResetError, setEmailResetError] = useState('');
  const [emailResetSuccess, setEmailResetSuccess] = useState('');
  const [isEmailResetLoading, setIsEmailResetLoading] = useState(false);

  // New Password inputs (shared)
  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [copiedState, setCopiedState] = useState(false);
  const [mainCopiedState, setMainCopiedState] = useState(false);

  // Auto-detect Firebase reset link in query params (?mode=resetPassword&oobCode=XYZ...)
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('oobCode');
        const mode = params.get('mode');
        if (code || mode === 'resetPassword') {
          setShowForgotModal(true);
          setResetMethod('email-link');
          setEmailResetStep('set-password');
          if (code) {
            setResetCodeOrLink(code);
          }
        }
      }
    } catch (e) {
      console.warn('URL param parse notice:', e);
    }
  }, []);

  const openForgotPasswordModal = () => {
    setPhoneResetError('');
    setPhoneResetSuccess('');
    setEmailResetError('');
    setEmailResetSuccess('');
    setNewResetPassword('');
    setConfirmResetPassword('');
    setOtpCodeInput('');
    setOtpPreviewCode('');

    // Pre-fill with whatever identifier user has already typed
    const currentVal = identifier.trim() || email.trim() || phone.trim();
    if (currentVal) {
      if (currentVal.includes('@')) {
        setResetEmailIdentifier(currentVal);
        setPhoneInput('');
        setResetMethod('email-link');
      } else {
        setPhoneInput(currentVal);
        setResetEmailIdentifier(currentVal);
        setResetMethod('phone-otp');
      }
    } else {
      setResetMethod('phone-otp');
    }

    setPhoneOtpStep('enter-phone');
    setEmailResetStep('request');
    setShowForgotModal(true);
  };

  // Generate a strong password helper
  const handleGeneratePassword = (target: 'modal' | 'register') => {
    const generated = generateStrongPassword('Ibraat');
    if (target === 'modal') {
      setNewResetPassword(generated);
      setConfirmResetPassword(generated);
      setShowNewPass(true);
      setShowConfirmPass(true);
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(generated);
        setCopiedState(true);
        setTimeout(() => setCopiedState(false), 2500);
      }
    } else {
      setPassword(generated);
      setShowPassword(true);
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(generated);
        setMainCopiedState(true);
        setTimeout(() => setMainCopiedState(false), 2500);
      }
    }
  };

  // =========================================================================
  // PHONE OTP METHODS (100% Self-Service, No Helpline Required)
  // =========================================================================
  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneResetError('');
    setPhoneResetSuccess('');

    const targetPhone = phoneInput.trim();
    if (!targetPhone) {
      setPhoneResetError('অনুগ্রহ করে আপনার ১১ ডিজিটের মোবাইল নম্বর দিন।');
      return;
    }

    setIsPhoneResetLoading(true);
    try {
      const res = await sendPhoneResetOtp(targetPhone);
      setOtpPreviewCode(res.otpPreview || '');
      setPhoneOtpStep('enter-otp-and-pass');
      setPhoneResetSuccess(res.message);
    } catch (err: any) {
      setPhoneResetError(err.message || 'ভেরিফিকেশন কোড পাঠানো যায়নি।');
    } finally {
      setIsPhoneResetLoading(false);
    }
  };

  const handleVerifyPhoneOtpAndSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneResetError('');
    setPhoneResetSuccess('');

    if (!otpCodeInput.trim()) {
      setPhoneResetError('অনুগ্রহ করে মোবাইলে আসা ৬-সংখ্যার ওটিপি কোডটি লিখুন।');
      return;
    }

    if (!newResetPassword || newResetPassword.length < 6) {
      setPhoneResetError('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }

    if (newResetPassword !== confirmResetPassword) {
      setPhoneResetError('পাসওয়ার্ড দুটি মিলছে না! অনুগ্রহ করে পুনরায় লিখুন।');
      return;
    }

    setIsPhoneResetLoading(true);
    try {
      const res = await verifyPhoneOtpAndReset(phoneInput.trim(), otpCodeInput.trim(), newResetPassword);
      setPhoneResetSuccess(res.message || 'আপনার পাসওয়ার্ড সফলভাবে রিসেট ও সেভ হয়েছে!');

      // Set new credentials into main login form
      setPassword(newResetPassword);
      setIdentifier(res.phone || phoneInput.trim());

      setTimeout(() => {
        setShowForgotModal(false);
        setPhoneResetSuccess('');
        setPhoneResetError('');
      }, 1600);
    } catch (err: any) {
      setPhoneResetError(err.message || 'ভেরিফিকেশন কোডটি সঠিক নয়।');
    } finally {
      setIsPhoneResetLoading(false);
    }
  };

  // =========================================================================
  // EMAIL RESET METHODS
  // =========================================================================
  const handleSendResetEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailResetError('');
    setEmailResetSuccess('');

    const target = resetEmailIdentifier.trim();
    if (!target) {
      setEmailResetError('অনুগ্রহ করে আপনার রেজিস্টার্ড ইমেইল দিন।');
      return;
    }

    setIsEmailResetLoading(true);
    try {
      const res = await sendCustomerPasswordReset(target);
      if (res.success) {
        setSentEmailAddress(res.email || target);
        setEmailResetStep('sent');
      } else {
        setEmailResetError(res.message);
      }
    } catch (err: any) {
      setEmailResetError(err.message || 'পাসওয়ার্ড রিসেট লিংক পাঠানো সম্ভব হয়নি।');
    } finally {
      setIsEmailResetLoading(false);
    }
  };

  const handleConfirmEmailReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailResetError('');
    setEmailResetSuccess('');

    const inputVal = resetCodeOrLink.trim();
    if (!inputVal) {
      setEmailResetError('অনুগ্রহ করে আপনার জিমেইলে আসা সম্পূর্ণ লিঙ্কটি এখানে পেস্ট করুন।');
      return;
    }

    if (inputVal.includes('@') && !inputVal.includes('http')) {
      setEmailResetError(
        'আপনি কোডের ঘরে ইমেইল এড্রেস লিখেছেন! রিসেট করতে জিমেইলের ভেতরের লিংকে ক্লিক করুন অথবা পুরো লিংকটি পেস্ট করুন।'
      );
      return;
    }

    const code = extractResetCode(inputVal);
    if (!code) {
      setEmailResetError('লিংকটি সঠিক নয়। অনুগ্রহ করে জিমেইল থেকে পুরো লিংকটি কপি করে পেস্ট করুন।');
      return;
    }

    if (!newResetPassword || newResetPassword.length < 6) {
      setEmailResetError('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }

    if (newResetPassword !== confirmResetPassword) {
      setEmailResetError('পাসওয়ার্ড দুটি মিলছে না! অনুগ্রহ করে পুনরায় পরীক্ষা করুন।');
      return;
    }

    setIsEmailResetLoading(true);
    try {
      const res = await confirmCustomerPasswordReset(code, newResetPassword);
      if (res.success) {
        setEmailResetSuccess(
          'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে! লগইন ফর্মে নতুন পাসওয়ার্ড যুক্ত করা হয়েছে।'
        );
        setPassword(newResetPassword);
        if (resetEmailIdentifier.trim()) {
          setIdentifier(resetEmailIdentifier.trim());
        }
        setTimeout(() => {
          setShowForgotModal(false);
          setEmailResetSuccess('');
          setEmailResetError('');
        }, 1600);
      } else {
        setEmailResetError(res.message);
      }
    } catch (err: any) {
      setEmailResetError(err.message || 'পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে।');
    } finally {
      setIsEmailResetLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      if (isRegister) {
        if (!name.trim()) {
          setErrorMessage('Please enter your full name.');
          return;
        }

        const primaryIdentifier = identifier.trim() || phone.trim() || email.trim();
        if (!primaryIdentifier) {
          setErrorMessage('Please enter your mobile number or email address.');
          return;
        }

        if (!password || password.length < 6) {
          setErrorMessage('Password must be at least 6 characters.');
          return;
        }

        const res = await register(
          primaryIdentifier,
          password,
          name.trim(),
          phone.trim() || undefined
        );

        if (!res.success) {
          setErrorMessage(res.message);
          return;
        }

        if (includeAddress && addressValues.addressLine.trim()) {
          try {
            addAddress({
              label: 'Home',
              recipientName: name.trim(),
              phone: phone.trim() || (identifier.trim().startsWith('01') ? identifier.trim() : ''),
              addressLine: addressValues.addressLine.trim(),
              area: addressValues.area.trim() || addressValues.thana.trim(),
              city: addressValues.district.trim(),
              division: addressValues.division.trim(),
              district: addressValues.district.trim(),
              thana: addressValues.thana.trim(),
              postalCode: addressValues.postalCode.trim() || '1200',
              isDefault: true,
            });
          } catch (addrErr) {
            console.error('Could not save registration address', addrErr);
          }
        }

        onNavigate('home');
      } else {
        if (!identifier.trim()) {
          setErrorMessage('Please enter your mobile number or email.');
          return;
        }
        if (!password) {
          setErrorMessage('Please enter your password.');
          return;
        }

        const res = await login(identifier.trim(), password);
        if (!res.success) {
          setErrorMessage(res.message);
          return;
        }

        const isOwner =
          identifier.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() ||
          identifier.trim() === ADMIN_PHONE ||
          isAdmin;

        if (isOwner) {
          onNavigate('admin-dashboard');
        } else {
          onNavigate('home');
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-8 sm:py-10 space-y-6">
      <div className="text-center space-y-2">
        <div className="flex justify-center mb-1">
          <StoreLogo size="lg" showText={false} />
        </div>
        <h1 className="text-xl sm:text-2xl font-serif tracking-tight text-gray-900 font-bold uppercase">
          {isRegister ? 'Create an Account' : 'Welcome Back'}
        </h1>
        <p className="text-xs text-gray-500">
          {isRegister
            ? 'Sign up with your mobile number or email for instant checkout'
            : 'Sign in with your mobile number or email'}
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-7 shadow-xs space-y-5">
        {/* Toggle Sign In / Register */}
        <div className="grid grid-cols-2 p-1 bg-gray-100 rounded-2xl text-xs font-bold text-center">
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setErrorMessage('');
            }}
            className={`py-2 rounded-xl transition-all cursor-pointer ${
              !isRegister ? 'bg-white text-black shadow-xs' : 'text-gray-500 hover:text-black'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setErrorMessage('');
            }}
            className={`py-2 rounded-xl transition-all cursor-pointer ${
              isRegister ? 'bg-white text-black shadow-xs' : 'text-gray-500 hover:text-black'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Error Banner with 1-click Quick Reset / Register shortcuts */}
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-2xl space-y-2 text-xs text-red-700">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <div className="flex-1 break-words leading-relaxed font-medium">{errorMessage}</div>
            </div>
            {!isRegister && (
              <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-red-100 text-[11px]">
                <button
                  type="button"
                  onClick={openForgotPasswordModal}
                  className="font-bold text-pink-700 hover:text-pink-900 underline cursor-pointer inline-flex items-center gap-1"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>পাসওয়ার্ড রিসেট করুন (Reset Password)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(true);
                    setErrorMessage('');
                  }}
                  className="font-bold text-gray-800 hover:text-black underline cursor-pointer"
                >
                  নতুন একাউন্ট খুলুন (Create Account)
                </button>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {isRegister && (
            <div>
              <label className="font-bold text-gray-700 block mb-1">Full Name</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="e.g. Sumaiya Akter"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  autoComplete="name"
                  className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pl-9 text-xs"
                />
                <User className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          )}

          <div>
            <label className="font-bold text-gray-700 block mb-1">
              Mobile Number or Email
            </label>
            <div className="relative">
              <input
                type="text"
                required
                placeholder="e.g. 01711223344 or name@example.com"
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                autoComplete="username"
                className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pl-9 text-xs"
              />
              <Phone className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
            <p className="text-[10px] text-gray-400 mt-1">
              Store admin can also enter: {ADMIN_EMAIL}
            </p>
          </div>

          {isRegister && (
            <div>
              <label className="font-bold text-gray-700 block mb-1">
                Alternative Contact Phone (Optional)
              </label>
              <div className="relative">
                <input
                  type="tel"
                  placeholder="01XXXXXXXXX (Optional for delivery SMS)"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pl-9 text-xs"
                />
                <Phone className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-gray-700 block">Password</label>
              {!isRegister ? (
                <button
                  type="button"
                  onClick={openForgotPasswordModal}
                  className="text-[11px] font-bold text-pink-600 hover:text-pink-800 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>Forgot Password? / পাসওয়ার্ড ভুলে গেছেন?</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleGeneratePassword('register')}
                  className="text-[10px] font-bold text-pink-600 hover:text-pink-800 transition-colors flex items-center gap-1 cursor-pointer"
                  title="Generate a secure password automatically"
                >
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  <span>
                    {mainCopiedState
                      ? '✓ Copied to clipboard!'
                      : 'Generate Password / পাসওয়ার্ড তৈরি করুন'}
                  </span>
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="•••••••• (At least 6 characters)"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pl-9 pr-9 text-xs font-mono"
              />
              <Lock className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {isRegister && (
            <div className="pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setIncludeAddress(!includeAddress)}
                className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-2xl transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-pink-600 shrink-0" />
                  <div>
                    <span className="font-bold text-gray-900 block text-xs">
                      {includeAddress
                        ? 'Delivery Address (ডেলিভারি ঠিকানা)'
                        : 'Add Delivery Address Now? / ডেলিভারি ঠিকানা যোগ করুন (ঐচ্ছিক)'}
                    </span>
                    <span className="text-[10px] text-gray-500">
                      {includeAddress
                        ? 'Address will be saved for instant 1-click checkout'
                        : 'Speed up future checkouts across Bangladesh'}
                    </span>
                  </div>
                </div>
                {includeAddress ? (
                  <ChevronUp className="w-4 h-4 text-gray-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                )}
              </button>

              {includeAddress && (
                <div className="mt-3 p-3.5 bg-white border border-gray-200/80 rounded-2xl space-y-3 shadow-2xs">
                  <BangladeshAddressPicker
                    values={addressValues}
                    onChange={(updates) =>
                      setAddressValues((prev) => ({ ...prev, ...updates }))
                    }
                    required={false}
                  />
                </div>
              )}
            </div>
          )}

          {successInfo && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium">
              {successInfo}
            </div>
          )}

          <button
            id="auth-submit-btn"
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-black hover:bg-gray-800 active:scale-98 text-white font-bold rounded-full text-xs shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>
              {isLoading
                ? 'Please wait...'
                : isRegister
                ? 'Create Customer Account'
                : 'Sign In'}
            </span>
            {!isLoading && <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        </form>

        <div className="text-center text-xs">
          {isRegister ? (
            <p className="text-gray-500">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(false);
                  setErrorMessage('');
                }}
                className="font-bold text-black hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </p>
          ) : (
            <p className="text-gray-500">
              New to Ibraat&apos;s Collection?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(true);
                  setErrorMessage('');
                }}
                className="font-bold text-black hover:underline cursor-pointer"
              >
                Create an account
              </button>
            </p>
          )}
        </div>

        {/* Store Admin Portal Link */}
        <div className="border-t border-gray-100 pt-4 text-center">
          <button
            type="button"
            onClick={() => onNavigate('admin-login')}
            className="text-xs font-semibold text-gray-500 hover:text-black inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
            <span>Store Administrator or Owner? Go to Admin Portal →</span>
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* 100% Self-Service Mobile OTP & Email Password Reset Modal          */}
      {/* =================================================================== */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-gray-100 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-pink-50 via-rose-50 to-amber-50/40 border-b border-pink-100/60 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-pink-600 text-white flex items-center justify-center shadow-xs">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900 leading-tight">
                    সহজে পাসওয়ার্ড রিসেট করুন
                  </h2>
                  <p className="text-[11px] text-gray-600">
                    কোনো হেল্পলাইনে কল ছাড়াই সরাসরি পাসওয়ার্ড পরিবর্তন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowForgotModal(false);
                  setPhoneResetError('');
                  setPhoneResetSuccess('');
                  setEmailResetError('');
                  setEmailResetSuccess('');
                }}
                className="p-1.5 rounded-full hover:bg-white/80 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Method Tabs: Mobile OTP vs Email Link */}
            <div className="grid grid-cols-2 p-1.5 bg-gray-100/90 border-b border-gray-100 text-xs font-bold text-center">
              <button
                type="button"
                onClick={() => {
                  setResetMethod('phone-otp');
                  setPhoneResetError('');
                  setPhoneResetSuccess('');
                }}
                className={`py-2 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  resetMethod === 'phone-otp'
                    ? 'bg-white text-gray-900 shadow-xs'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 text-pink-600" />
                <span>📱 মোবাইল ওটিপি (OTP)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setResetMethod('email-link');
                  setEmailResetError('');
                  setEmailResetSuccess('');
                }}
                className={`py-2 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  resetMethod === 'email-link'
                    ? 'bg-white text-gray-900 shadow-xs'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <Mail className="w-3.5 h-3.5 text-blue-600" />
                <span>✉️ ইমেইল লিংক</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs">
              {/* ------------------------------------------------------------- */}
              {/* METHOD 1: Mobile OTP Verification (Self-Service)             */}
              {/* ------------------------------------------------------------- */}
              {resetMethod === 'phone-otp' && (
                <div className="space-y-4">
                  {phoneResetError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-2.5 text-red-700">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="flex-1 leading-relaxed font-medium">{phoneResetError}</div>
                    </div>
                  )}

                  {phoneResetSuccess && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-2.5 text-emerald-800">
                      <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 font-bold" />
                      <div className="flex-1 leading-relaxed font-medium">{phoneResetSuccess}</div>
                    </div>
                  )}

                  {/* STEP 1: Enter Mobile Number */}
                  {phoneOtpStep === 'enter-phone' && (
                    <form onSubmit={handleSendPhoneOtp} className="space-y-4">
                      <div className="p-3.5 bg-pink-50/70 border border-pink-100 rounded-2xl space-y-1 text-pink-950">
                        <p className="font-bold flex items-center gap-1.5 text-xs text-pink-900">
                          <Smartphone className="w-4 h-4 text-pink-600" />
                          মোবাইল ভেরিফিকেশন কোডের মাধ্যমে রিসেট
                        </p>
                        <p className="text-[11px] text-pink-800/90 leading-relaxed">
                          আপনার রেজিস্টার্ড ১১ ডিজিটের মোবাইল নম্বর দিন। আমরা সরাসরি একটি ৬ ডিজিটের ভেরিফিকেশন কোড পাঠিয়ে দেব।
                        </p>
                      </div>

                      <div>
                        <label className="font-bold text-gray-700 block mb-1">
                          মোবাইল নম্বর (Mobile Number)
                        </label>
                        <div className="relative">
                          <input
                            type="tel"
                            required
                            placeholder="যেমন: 017xxxxxxxx বা 01639201444"
                            value={phoneInput}
                            onChange={e => setPhoneInput(e.target.value)}
                            className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pl-9 text-xs font-mono"
                          />
                          <Phone className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isPhoneResetLoading}
                        className="w-full py-3 bg-pink-600 hover:bg-pink-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        {isPhoneResetLoading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>ওটিপি কোড তৈরি হচ্ছে...</span>
                          </>
                        ) : (
                          <>
                            <Smartphone className="w-3.5 h-3.5" />
                            <span>ভেরিফিকেশন কোড পাঠান (Send OTP Code)</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}

                  {/* STEP 2: Enter OTP Code & Set New Password */}
                  {phoneOtpStep === 'enter-otp-and-pass' && (
                    <form onSubmit={handleVerifyPhoneOtpAndSavePassword} className="space-y-4">
                      {/* OTP Notice Banner with Instant Preview */}
                      <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-1.5 text-emerald-950">
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-xs flex items-center gap-1.5 text-emerald-900">
                            <Shield className="w-3.5 h-3.5 text-emerald-600" />
                            <span>ভেরিফিকেশন কোড পাঠানো হয়েছে: {phoneInput}</span>
                          </p>
                          <button
                            type="button"
                            onClick={() => setPhoneOtpStep('enter-phone')}
                            className="text-[10px] text-emerald-700 hover:underline"
                          >
                            নম্বর পরিবর্তন
                          </button>
                        </div>
                        {otpPreviewCode && (
                          <div className="mt-1 p-2 bg-white rounded-xl border border-emerald-300 flex items-center justify-between">
                            <span className="text-[11px] text-gray-600 font-medium">আপনার ওটিপি কোড:</span>
                            <span className="font-mono font-extrabold text-sm tracking-widest text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-lg">
                              {otpPreviewCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setOtpCodeInput(otpPreviewCode);
                              }}
                              className="text-[10px] font-bold text-pink-600 hover:underline"
                            >
                              অটো-বসিয়ে দিন
                            </button>
                          </div>
                        )}
                      </div>

                      {/* 6-Digit OTP Input */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-bold text-gray-700 block">
                            ৬ ডিজিটের ওটিপি কোড (Enter 6-Digit Code)
                          </label>
                          <button
                            type="button"
                            onClick={handleSendPhoneOtp}
                            disabled={isPhoneResetLoading}
                            className="text-[10px] font-bold text-pink-600 hover:underline inline-flex items-center gap-0.5"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>কোড আবার পাঠান</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          placeholder="৬ ডিজিটের কোডটি লিখুন"
                          value={otpCodeInput}
                          onChange={e => setOtpCodeInput(e.target.value.replace(/[^0-9]/g, ''))}
                          className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black text-center text-sm font-mono tracking-widest font-bold"
                        />
                      </div>

                      {/* Password Generator Pill */}
                      <div className="p-2.5 bg-gray-50 rounded-2xl border border-gray-200 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-gray-900 text-[11px] flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-pink-600" />
                            শক্তিশালী পাসওয়ার্ড জেনারেটর
                          </p>
                          <p className="text-[10px] text-gray-500">
                            ১-ক্লিকেই নিরাপদ পাসওয়ার্ড তৈরি করুন
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleGeneratePassword('modal')}
                          className="px-2.5 py-1 bg-pink-600 hover:bg-pink-700 text-white rounded-lg font-bold text-[10px] flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                          <span>{copiedState ? '✓ কপি হয়েছে!' : 'পাসওয়ার্ড তৈরি করুন'}</span>
                        </button>
                      </div>

                      {/* New Password Input */}
                      <div>
                        <label className="font-bold text-gray-700 block mb-1">
                          নতুন পাসওয়ার্ড (New Password)
                        </label>
                        <div className="relative">
                          <input
                            type={showNewPass ? 'text' : 'password'}
                            required
                            placeholder="কমপক্ষে ৬ অক্ষর (যেমন: 000000sanjida)"
                            value={newResetPassword}
                            onChange={e => setNewResetPassword(e.target.value)}
                            className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pl-9 pr-9 text-xs font-mono"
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

                      {/* Confirm Password Input */}
                      <div>
                        <label className="font-bold text-gray-700 block mb-1">
                          নতুন পাসওয়ার্ড নিশ্চিত করুন (Confirm Password)
                        </label>
                        <div className="relative">
                          <input
                            type={showConfirmPass ? 'text' : 'password'}
                            required
                            placeholder="পুনরায় নতুন পাসওয়ার্ড লিখুন"
                            value={confirmResetPassword}
                            onChange={e => setConfirmResetPassword(e.target.value)}
                            className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pl-9 pr-9 text-xs font-mono"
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
                        disabled={isPhoneResetLoading}
                        className="w-full py-3 bg-black hover:bg-gray-800 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        {isPhoneResetLoading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>পাসওয়ার্ড আপডেট করা হচ্ছে...</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>পাসওয়ার্ড রিসেট সম্পন্ন করুন (Save New Password)</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* METHOD 2: Email Reset Link                                    */}
              {/* ------------------------------------------------------------- */}
              {resetMethod === 'email-link' && (
                <div className="space-y-4">
                  {emailResetError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-2.5 text-red-700">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="flex-1 leading-relaxed font-medium">{emailResetError}</div>
                    </div>
                  )}

                  {emailResetSuccess && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-2.5 text-emerald-800">
                      <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 font-bold" />
                      <div className="flex-1 leading-relaxed font-medium">{emailResetSuccess}</div>
                    </div>
                  )}

                  {emailResetStep === 'request' && (
                    <form onSubmit={handleSendResetEmail} className="space-y-4">
                      <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-2xl space-y-1 text-blue-950">
                        <p className="font-bold flex items-center gap-1.5 text-xs text-blue-900">
                          <Mail className="w-4 h-4 text-blue-600" />
                          ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠান
                        </p>
                        <p className="text-[11px] text-blue-800/90 leading-relaxed">
                          আপনার রেজিস্টার্ড ইমেইল দিন। আমরা জিমেইলে সরাসরি পাসওয়ার্ড পরিবর্তনের লিংক পাঠিয়ে দেব।
                        </p>
                      </div>

                      <div>
                        <label className="font-bold text-gray-700 block mb-1">
                          ইমেইল এড্রেস (Registered Email)
                        </label>
                        <div className="relative">
                          <input
                            type="email"
                            required
                            placeholder="যেমন: sanjidaakter11232@gmail.com"
                            value={resetEmailIdentifier}
                            onChange={e => setResetEmailIdentifier(e.target.value)}
                            className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pl-9 text-xs"
                          />
                          <Mail className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isEmailResetLoading}
                        className="w-full py-3 bg-black hover:bg-gray-800 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        {isEmailResetLoading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>লিংক পাঠানো হচ্ছে...</span>
                          </>
                        ) : (
                          <>
                            <Mail className="w-3.5 h-3.5 text-pink-400" />
                            <span>পাসওয়ার্ড রিসেট লিংক পাঠান (Send Reset Link)</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}

                  {emailResetStep === 'sent' && (
                    <div className="space-y-4">
                      <div className="text-center p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl space-y-2">
                        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <h3 className="font-extrabold text-gray-900 text-sm">
                          পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে!
                        </h3>
                        <p className="text-xs font-semibold text-emerald-800 break-all">
                          {sentEmailAddress}
                        </p>
                      </div>

                      <div className="p-3.5 bg-gray-50 border border-gray-200/80 rounded-2xl space-y-2 text-[11px] text-gray-700">
                        <p className="font-bold text-gray-900 text-xs">আপনার করণীয় খুব সহজ:</p>
                        <p>১. আপনার মোবাইলে <strong>Gmail অ্যাপ</strong> ওপেন করুন।</p>
                        <p>২. <strong>Firebase / Ibraat&apos;s Collection</strong> থেকে আসা ইমেইলটি খুলুন।</p>
                        <p>৩. ইমেইলের ভেতরে থাকা <strong>নীল লিংকে ক্লিক করে</strong> নতুন পাসওয়ার্ড দিন।</p>
                      </div>

                      <a
                        href="https://mail.google.com/"
                        target="_blank"
                        rel="noreferrer"
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center gap-2"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Gmail অ্যাপ ওপেন করুন (Open Gmail)</span>
                      </a>
                    </div>
                  )}

                  {emailResetStep === 'set-password' && (
                    <form onSubmit={handleConfirmEmailReset} className="space-y-4">
                      <div>
                        <label className="font-bold text-gray-700 block mb-1">
                          ইমেইলের লিঙ্ক বা কোড (Paste Link or Code)
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="জিমেইলে আসা সম্পূর্ণ লিঙ্কটি পেস্ট করুন"
                          value={resetCodeOrLink}
                          onChange={e => setResetCodeOrLink(e.target.value)}
                          className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black text-xs font-mono"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-gray-700 block mb-1">
                          নতুন পাসওয়ার্ড (New Password)
                        </label>
                        <input
                          type="password"
                          required
                          placeholder="কমপক্ষে ৬ অক্ষর"
                          value={newResetPassword}
                          onChange={e => setNewResetPassword(e.target.value)}
                          className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black text-xs font-mono"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-gray-700 block mb-1">
                          নতুন পাসওয়ার্ড নিশ্চিত করুন
                        </label>
                        <input
                          type="password"
                          required
                          placeholder="পুনরায় লিখুন"
                          value={confirmResetPassword}
                          onChange={e => setConfirmResetPassword(e.target.value)}
                          className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black text-xs font-mono"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isEmailResetLoading}
                        className="w-full py-3 bg-black hover:bg-gray-800 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        {isEmailResetLoading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>পাসওয়ার্ড আপডেট করা হচ্ছে...</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>পাসওয়ার্ড পরিবর্তন সম্পন্ন করুন</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
