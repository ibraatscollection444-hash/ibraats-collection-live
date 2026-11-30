import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { StoreLogo } from '../common/StoreLogo';
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Store,
  Database,
  Sliders,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  KeyRound,
} from 'lucide-react';
import { ADMIN_EMAIL } from '../../firebase/auth';
import {
  firebaseConfig,
  saveFirebaseConfigOverride,
  resetFirebaseConfigOverride,
  parseFirebaseConfigSnippet,
} from '../../firebase/config';

interface AdminLoginPageProps {
  onNavigate: (tab: string, param?: any) => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onNavigate }) => {
  const { loginAdmin, sendAdminPasswordReset, isAdmin, currentUser, settings } = useStore();

  // Form state
  const [signInIdentifier, setSignInIdentifier] = useState(ADMIN_EMAIL);
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPassword, setShowSignInPassword] = useState(false);

  // Status & feedback state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Diagnostic panel state
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [isEditingConfig, setIsEditingConfig] = useState(false);
  const [rawConfigSnippet, setRawConfigSnippet] = useState('');
  const [customProjectId, setCustomProjectId] = useState(firebaseConfig.projectId);
  const [customApiKey, setCustomApiKey] = useState(firebaseConfig.apiKey);
  const [customAuthDomain, setCustomAuthDomain] = useState(firebaseConfig.authDomain);
  const [configFeedback, setConfigFeedback] = useState('');

  // Handle snippet paste auto-population
  const handleSnippetPaste = (snippetText: string) => {
    setRawConfigSnippet(snippetText);
    const parsed = parseFirebaseConfigSnippet(snippetText);
    if (parsed) {
      if (parsed.projectId) setCustomProjectId(parsed.projectId);
      if (parsed.apiKey) setCustomApiKey(parsed.apiKey);
      if (parsed.authDomain) setCustomAuthDomain(parsed.authDomain);
      setConfigFeedback('Configuration snippet parsed successfully!');
    }
  };

  // Handle Admin Sign In using Firebase signInWithEmailAndPassword()
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setErrorCode('');
    setSuccessMessage('');

    const trimmedIdentifier = signInIdentifier.trim();
    if (!trimmedIdentifier) {
      setErrorMessage('Please enter the store admin email or mobile number.');
      return;
    }
    if (!signInPassword) {
      setErrorMessage('Please enter your admin password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await loginAdmin(trimmedIdentifier, signInPassword);
      if (!res.success) {
        setErrorMessage(res.message);
        setErrorCode(res.code || '');
        return;
      }

      setSuccessMessage('Admin verified! Opening Admin Dashboard...');
      setTimeout(() => {
        onNavigate('admin-dashboard');
      }, 400);
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please verify your credentials.');
      setErrorCode(err.code || '');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle saving customized Firebase project configuration
  const handleSaveCustomConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customProjectId.trim() || !customApiKey.trim()) {
      setConfigFeedback('Project ID and API Key are required.');
      return;
    }
    saveFirebaseConfigOverride({
      projectId: customProjectId.trim(),
      apiKey: customApiKey.trim(),
      authDomain: customAuthDomain.trim() || `${customProjectId.trim()}.firebaseapp.com`,
    });
  };

  const handleResetConfig = () => {
    resetFirebaseConfigOverride();
  };

  // Handle Password Reset Email
  const handleForgotPassword = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const targetEmail = signInIdentifier.trim() || ADMIN_EMAIL;
      const res = await sendAdminPasswordReset(targetEmail);
      if (res.success) {
        setSuccessMessage(`Password reset email sent to ${targetEmail}. Please check your inbox.`);
      } else {
        setErrorMessage(res.message);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to send password reset email.');
    } finally {
      setIsLoading(false);
    }
  };

  // If already authenticated as admin
  if (isAdmin && currentUser) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 p-8 shadow-xs text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-extrabold text-gray-900">Admin Session Active</h1>
            <p className="text-xs text-gray-500">
              You are currently signed in as <strong className="text-gray-900">{currentUser.displayName || currentUser.email}</strong> ({currentUser.role}).
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              id="admin-dashboard-btn"
              onClick={() => onNavigate('admin-dashboard')}
              className="w-full py-3 bg-black hover:bg-gray-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <span>Go to Admin Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              id="return-storefront-btn"
              onClick={() => onNavigate('home')}
              className="w-full py-2.5 border border-gray-200 hover:border-gray-300 text-gray-700 font-semibold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-10 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 p-6 sm:p-10 shadow-xs space-y-7">
        {/* Header Branding */}
        <div className="text-center space-y-3">
          <div className="flex justify-center mb-1">
            <StoreLogo size="lg" showText={false} />
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-black text-white rounded-full text-[11px] font-extrabold tracking-wider uppercase">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>Store Admin Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 font-serif-luxury">
            {settings.storeName || "Ibraat's Collection"}
          </h1>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Authorized management portal for store catalog, orders, and customer administration.
          </p>
        </div>

        {/* Feedback Messages */}
        {errorMessage && (
          <div
            id="admin-error-banner"
            className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs space-y-2.5"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <div className="flex-1 leading-relaxed">
                <span className="font-bold">Authentication Notice: </span>
                <span>{errorMessage}</span>
              </div>
            </div>

            {errorCode && (
              <div className="pt-2 border-t border-red-200/70 text-[11px] font-mono flex items-center justify-between flex-wrap gap-1">
                <span>Firebase Error Code: <strong className="text-red-900">{errorCode}</strong></span>
                <span className="text-red-700">Project: {firebaseConfig.projectId}</span>
              </div>
            )}

            {errorCode === 'auth/operation-not-allowed' && (
              <div className="p-3 bg-white/90 rounded-xl border border-red-100 text-[11px] text-gray-700 space-y-1.5 leading-relaxed">
                <div className="font-bold text-gray-900 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                  <span>How to resolve in Firebase Console:</span>
                </div>
                <p>
                  Identity Platform reports that password sign-in is disabled on Firebase project <strong>{firebaseConfig.projectId}</strong>.
                </p>
                <ul className="list-disc list-inside space-y-1 text-gray-600">
                  <li>
                    Go to <strong>Firebase Console &gt; Project ({firebaseConfig.projectId}) &gt; Authentication &gt; Sign-in method</strong>.
                  </li>
                  <li>
                    Click on <strong>Email/Password</strong>. Even if shown as Enabled, toggle the switch <strong>Disable &gt; Save</strong>, then <strong>Enable &gt; Save</strong> to force Identity Platform to re-sync.
                  </li>
                  <li>
                    If your admin account was created in another Firebase project, expand the <strong>Firebase Project Diagnostics</strong> below to connect the matching project.
                  </li>
                </ul>
              </div>
            )}

            {(errorCode === 'auth/api-key-not-valid' || errorCode.includes('api-key-not-valid')) && (
              <div className="p-3 bg-white/90 rounded-xl border border-red-100 text-[11px] text-gray-700 space-y-1.5 leading-relaxed">
                <div className="font-bold text-gray-900 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                  <span>How to resolve Firebase API Key error:</span>
                </div>
                <p>
                  Google Identity Toolkit rejected the Web API Key for project <strong>{firebaseConfig.projectId}</strong>.
                </p>
                <ul className="list-disc list-inside space-y-1 text-gray-600">
                  <li>
                    Open <strong>Firebase Console &gt; Project Settings &gt; General &gt; Your apps &gt; Web apps</strong> (or check <strong>Web API Key</strong>).
                  </li>
                  <li>
                    In <strong>Google Cloud Console &gt; APIs &amp; Services &gt; Credentials</strong>, ensure the key is not restricted against <strong>Identity Toolkit API</strong>.
                  </li>
                  <li>
                    You can paste your Firebase Web App configuration snippet in the <strong>Firebase Project Diagnostics</strong> below to connect the active key.
                  </li>
                </ul>
              </div>
            )}
          </div>
        )}

        {successMessage && (
          <div
            id="admin-success-banner"
            className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl text-xs flex items-start gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <div className="flex-1 leading-relaxed font-semibold">{successMessage}</div>
          </div>
        )}

        {/* Admin Sign In Form */}
        <form onSubmit={handleSignIn} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-700 flex items-center justify-between">
              <span>Admin Email</span>
              <button
                type="button"
                onClick={() => setSignInIdentifier(ADMIN_EMAIL)}
                className="text-[11px] text-gray-400 hover:text-black font-semibold underline cursor-pointer"
              >
                Reset to {ADMIN_EMAIL}
              </button>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                id="admin-email-input"
                type="email"
                value={signInIdentifier}
                onChange={(e) => setSignInIdentifier(e.target.value)}
                placeholder="ibraatscollection444@gmail.com"
                className="w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-black transition-colors"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-gray-700">Admin Password</label>
              <button
                id="admin-forgot-password-btn"
                type="button"
                onClick={handleForgotPassword}
                className="text-[11px] text-gray-500 hover:text-black font-semibold cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                id="admin-password-input"
                type={showSignInPassword ? 'text' : 'password'}
                value={signInPassword}
                onChange={(e) => setSignInPassword(e.target.value)}
                placeholder="Enter your admin password"
                className="w-full pl-10 pr-10 py-2.5 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-black transition-colors"
                required
              />
              <button
                id="toggle-admin-password-visibility-btn"
                type="button"
                onClick={() => setShowSignInPassword(!showSignInPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label={showSignInPassword ? 'Hide password' : 'Show password'}
              >
                {showSignInPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            id="admin-submit-btn"
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-black hover:bg-gray-800 disabled:bg-gray-400 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer"
          >
            {isLoading ? (
              <span>Authenticating Admin...</span>
            ) : (
              <>
                <span>Sign In to Admin Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Expandable Firebase Project Diagnostics & Configuration Tool */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowDiagnostics(!showDiagnostics)}
            className="w-full py-2 px-3 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-200/80 text-[11px] font-semibold text-gray-600 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-gray-500" />
              <span>Firebase Project Diagnostics</span>
            </span>
            {showDiagnostics ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showDiagnostics && (
            <div className="mt-2.5 p-3.5 bg-gray-50 rounded-2xl border border-gray-200 text-xs space-y-3">
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between py-1 border-b border-gray-200/60">
                  <span className="text-gray-500">Firebase Console Name:</span>
                  <span className="font-bold text-gray-900">ibraat&apos;s collection</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-200/60">
                  <span className="text-gray-500">Google Cloud Project ID:</span>
                  <span className="font-mono font-bold text-gray-800">{firebaseConfig.projectId}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-200/60">
                  <span className="text-gray-500">Auth Domain:</span>
                  <span className="font-mono text-gray-700">{firebaseConfig.authDomain}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-200/60">
                  <span className="text-gray-500">Firestore DB:</span>
                  <span className="font-mono text-gray-700">{firebaseConfig.firestoreDatabaseId || '(default)'}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-gray-500">Auth Method:</span>
                  <span className="font-bold text-emerald-700">Firebase signInWithEmailAndPassword</span>
                </div>
              </div>

              <div className="p-2.5 bg-emerald-50/80 rounded-xl border border-emerald-200/70 text-[11px] text-emerald-900 leading-relaxed">
                <strong>Active Project:</strong> Connected to <strong>&quot;ibraat&apos;s collection&quot;</strong> (Project ID: <span className="font-mono font-bold">{firebaseConfig.projectId}</span>). Both Firebase Authentication and Cloud Firestore instance are bound to this project.
              </div>

              {!isEditingConfig ? (
                <div className="pt-1 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingConfig(true)}
                    className="py-1.5 px-2.5 bg-white border border-gray-200 hover:border-gray-400 rounded-lg text-[11px] font-semibold text-gray-700 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Sliders className="w-3 h-3 text-gray-500" />
                    <span>Connect Other Firebase Project</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetConfig}
                    className="py-1.5 px-2.5 text-[11px] font-semibold text-gray-500 hover:text-black flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Reset Default</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveCustomConfig} className="pt-2 border-t border-gray-200 space-y-2.5 text-[11px]">
                  <p className="text-[11px] text-gray-700 font-medium">
                    Paste your Firebase Web App configuration snippet from Firebase Console (<em>Project Settings &gt; Your apps &gt; Config</em>):
                  </p>
                  <div>
                    <textarea
                      value={rawConfigSnippet}
                      onChange={(e) => handleSnippetPaste(e.target.value)}
                      placeholder='const firebaseConfig = { apiKey: "...", projectId: "...", ... };'
                      className="w-full h-18 px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-[11px] font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-500">Project ID</label>
                      <input
                        type="text"
                        value={customProjectId}
                        onChange={(e) => setCustomProjectId(e.target.value)}
                        placeholder="e.g. ibraat-s-collection"
                        className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-500">API Key</label>
                      <input
                        type="text"
                        value={customApiKey}
                        onChange={(e) => setCustomApiKey(e.target.value)}
                        placeholder="AIzaSy..."
                        className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-mono"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-500">Auth Domain</label>
                      <input
                        type="text"
                        value={customAuthDomain}
                        onChange={(e) => setCustomAuthDomain(e.target.value)}
                        placeholder="e.g. ibraat-s-collection.firebaseapp.com"
                        className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                      />
                    </div>
                  </div>

                  {configFeedback && (
                    <p className="text-emerald-700 font-medium text-[11px]">{configFeedback}</p>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="submit"
                      className="py-1.5 px-3 bg-black text-white font-bold rounded-lg text-[11px] cursor-pointer"
                    >
                      Save & Reconnect
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingConfig(false)}
                      className="py-1.5 px-3 border border-gray-200 text-gray-600 font-semibold rounded-lg text-[11px] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Bottom Navigation */}
        <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-gray-500 hover:text-black font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Return to Storefront</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="text-gray-500 hover:text-black font-semibold transition-colors cursor-pointer"
          >
            Customer Sign In →
          </button>
        </div>
      </div>
    </div>
  );
};
