import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  Building2,
  Save,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { BankAccountConfig } from '../../types';

interface AdminBankSettingsProps {
  className?: string;
}

export const AdminBankSettings: React.FC<AdminBankSettingsProps> = ({ className = '' }) => {
  const { settings, updateSettings, isAdmin, showToast } = useStore();

  const currentBank = settings.bankAccount;
  const isConfigured = Boolean(
    currentBank &&
    currentBank.bankName?.trim() &&
    currentBank.accountName?.trim() &&
    currentBank.accountNumber?.trim() &&
    currentBank.branchName?.trim()
  );

  const [isEditing, setIsEditing] = useState<boolean>(!isConfigured);
  const [isSaving, setIsSaving] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Form field state
  const [bankName, setBankName] = useState(currentBank?.bankName || '');
  const [accountName, setAccountName] = useState(currentBank?.accountName || '');
  const [accountNumber, setAccountNumber] = useState(currentBank?.accountNumber || '');
  const [branchName, setBranchName] = useState(currentBank?.branchName || '');
  const [routingNumber, setRoutingNumber] = useState(currentBank?.routingNumber || '');
  const [instructions, setInstructions] = useState(currentBank?.instructions || '');
  const [enabled, setEnabled] = useState(currentBank?.enabled !== false);

  // Sync state when settings in StoreContext change (e.g. from Firestore listener)
  useEffect(() => {
    if (settings.bankAccount) {
      setBankName(settings.bankAccount.bankName || '');
      setAccountName(settings.bankAccount.accountName || '');
      setAccountNumber(settings.bankAccount.accountNumber || '');
      setBranchName(settings.bankAccount.branchName || '');
      setRoutingNumber(settings.bankAccount.routingNumber || '');
      setInstructions(settings.bankAccount.instructions || '');
      setEnabled(settings.bankAccount.enabled !== false);
    } else {
      setBankName('');
      setAccountName('');
      setAccountNumber('');
      setBranchName('');
      setRoutingNumber('');
      setInstructions('');
      setEnabled(true);
      setIsEditing(true);
    }
  }, [settings.bankAccount]);

  // Security check: only authorized admin can view/edit
  if (!isAdmin) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-xs flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>Access Denied: Only store administrators can access Bank Transfer Settings.</span>
      </div>
    );
  }

  const handleSaveBankAccount = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation: prevent empty bank information
    const cleanBank = bankName.trim();
    const cleanAccName = accountName.trim();
    const cleanAccNum = accountNumber.trim();
    const cleanBranch = branchName.trim();
    const cleanRouting = routingNumber.trim();
    const cleanInstructions = instructions.trim();

    if (!cleanBank) {
      showToast('Validation Error: Bank Name is required.', 'warning');
      return;
    }
    if (!cleanAccName) {
      showToast('Validation Error: Account Holder Name is required.', 'warning');
      return;
    }
    if (!cleanAccNum) {
      showToast('Validation Error: Account Number is required.', 'warning');
      return;
    }
    if (!cleanBranch) {
      showToast('Validation Error: Branch Name is required.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const updatedBankAccount: BankAccountConfig = {
        enabled,
        bankName: cleanBank,
        accountName: cleanAccName,
        accountNumber: cleanAccNum,
        branchName: cleanBranch,
        routingNumber: cleanRouting || undefined,
        instructions:
          cleanInstructions ||
          'Transfer total order amount via BEFTN, NPSB, RTGS, or Online Banking to the account above. Enter your Transaction Reference or Sender Account number below.',
      };

      await updateSettings({
        bankAccount: updatedBankAccount,
      });

      setIsEditing(false);
      showToast('Bank Account Settings saved successfully!', 'success');
    } catch (err: any) {
      console.error('Failed to save bank settings:', err);
      showToast(err.message || 'Failed to save bank account settings. Please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearBankAccount = async () => {
    setIsSaving(true);
    try {
      const clearedBankAccount: BankAccountConfig = {
        enabled: false,
        bankName: '',
        accountName: '',
        accountNumber: '',
        branchName: '',
        routingNumber: '',
        instructions: '',
      };

      await updateSettings({
        bankAccount: clearedBankAccount,
      });

      setBankName('');
      setAccountName('');
      setAccountNumber('');
      setBranchName('');
      setRoutingNumber('');
      setInstructions('');
      setEnabled(false);
      setShowClearConfirm(false);
      setIsEditing(true);

      showToast('Bank account details cleared. Bank Transfer is now marked as unavailable.', 'info');
    } catch (err: any) {
      console.error('Failed to clear bank settings:', err);
      showToast(err.message || 'Failed to clear bank account. Please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className={`bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-xs space-y-5 ${className}`}>
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-gray-900 tracking-tight">
                Bank Transfer Settings
              </h2>
              <p className="text-[11px] sm:text-xs text-gray-500">
                Configure your store&apos;s Bangladeshi company bank account for customer deposits
              </p>
            </div>
          </div>
        </div>

        {/* Status Badge & Mode Controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {isConfigured && currentBank?.enabled ? (
            <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold rounded-full flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>Active in Checkout</span>
            </span>
          ) : (
            <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold rounded-full flex items-center gap-1">
              <AlertCircle className="w-3 h-3 text-amber-600" />
              <span>Unavailable in Checkout</span>
            </span>
          )}

          {!isEditing && isConfigured && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Bank Account</span>
            </button>
          )}
        </div>
      </div>

      {/* VIEW MODE: Clean summary card when already configured and not in edit mode */}
      {!isEditing && isConfigured && currentBank && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-indigo-50/70 to-slate-50 border border-indigo-100/80 rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
              <div className="bg-white p-3 rounded-xl border border-indigo-50 shadow-2xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-0.5">
                  Bank Name
                </span>
                <span className="text-sm font-bold text-gray-900">{currentBank.bankName}</span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-indigo-50 shadow-2xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-0.5">
                  Account Name
                </span>
                <span className="text-sm font-bold text-gray-900">{currentBank.accountName}</span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-indigo-50 shadow-2xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-0.5">
                  Account Number
                </span>
                <span className="text-sm font-mono font-black text-indigo-950">{currentBank.accountNumber}</span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-indigo-50 shadow-2xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-0.5">
                  Branch Name
                </span>
                <span className="text-xs font-semibold text-gray-800">{currentBank.branchName}</span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-indigo-50 shadow-2xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-0.5">
                  Routing Number
                </span>
                <span className="text-xs font-mono font-semibold text-gray-800">
                  {currentBank.routingNumber || 'Not specified'}
                </span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-indigo-50 shadow-2xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-0.5">
                  Channel Status
                </span>
                <span className={`text-xs font-bold ${currentBank.enabled ? 'text-emerald-700' : 'text-gray-500'}`}>
                  {currentBank.enabled ? 'Enabled' : 'Disabled (Hidden)'}
                </span>
              </div>
            </div>

            {/* Customer Instructions Preview */}
            {currentBank.instructions && (
              <div className="bg-white/80 p-3 rounded-xl border border-indigo-50 text-[11px] text-gray-600">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                  Customer Instructions
                </span>
                <p className="whitespace-pre-line leading-relaxed">{currentBank.instructions}</p>
              </div>
            )}
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Visible to customers only during checkout when Bank Transfer is selected.</span>
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Bank Account</span>
              </button>

              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                className="px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear/Remove Bank Account</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT / ADD MODE: Form with all 6 required and optional fields */}
      {isEditing && (
        <form onSubmit={handleSaveBankAccount} className="space-y-4">
          <div className="flex items-center justify-between bg-indigo-50/50 p-3 rounded-xl border border-indigo-100 text-xs">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-700" />
              <span className="font-bold text-indigo-950">
                {isConfigured ? 'Edit Bank Account Details' : 'Configure New Bank Account'}
              </span>
            </div>

            <label className="flex items-center gap-2 cursor-pointer font-bold text-gray-800 text-xs select-none">
              <input
                type="checkbox"
                checked={enabled}
                onChange={e => setEnabled(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              <span>Enable in Customer Checkout</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* Field 1: Bank Name */}
            <div>
              <label className="font-bold text-gray-800 block mb-1">
                1. Bank Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. City Bank PLC / Dutch-Bangla Bank Limited"
                value={bankName}
                onChange={e => setBankName(e.target.value)}
                className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-indigo-600 focus:bg-white transition-all font-medium text-gray-900"
              />
              <p className="text-[10px] text-gray-400 mt-1">Official commercial bank registered in Bangladesh</p>
            </div>

            {/* Field 2: Account Name */}
            <div>
              <label className="font-bold text-gray-800 block mb-1">
                2. Account Name (Holder) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Ibraat's Collection"
                value={accountName}
                onChange={e => setAccountName(e.target.value)}
                className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-indigo-600 focus:bg-white transition-all font-medium text-gray-900"
              />
              <p className="text-[10px] text-gray-400 mt-1">Exact corporate or business account title</p>
            </div>

            {/* Field 3: Account Number */}
            <div>
              <label className="font-bold text-gray-800 block mb-1">
                3. Account Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 1502498234001"
                value={accountNumber}
                onChange={e => setAccountNumber(e.target.value)}
                className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-indigo-600 focus:bg-white transition-all font-mono font-bold text-gray-900"
              />
              <p className="text-[10px] text-gray-400 mt-1">Customers will copy this number to transfer funds</p>
            </div>

            {/* Field 4: Branch Name */}
            <div>
              <label className="font-bold text-gray-800 block mb-1">
                4. Branch Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Gulshan-2 Branch, Dhaka"
                value={branchName}
                onChange={e => setBranchName(e.target.value)}
                className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-indigo-600 focus:bg-white transition-all font-medium text-gray-900"
              />
              <p className="text-[10px] text-gray-400 mt-1">Branch where account is maintained</p>
            </div>

            {/* Field 5: Routing Number (Optional) */}
            <div className="sm:col-span-2">
              <label className="font-bold text-gray-800 block mb-1">
                5. Routing Number <span className="text-gray-400 font-normal">(Optional for BEFTN/NPSB)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. 225261329 (9-digit Bangladesh Bank routing code)"
                value={routingNumber}
                onChange={e => setRoutingNumber(e.target.value)}
                className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-indigo-600 focus:bg-white transition-all font-mono text-gray-900"
              />
            </div>

            {/* Field 6: Additional Payment Instructions (Optional) */}
            <div className="sm:col-span-2">
              <label className="font-bold text-gray-800 block mb-1">
                6. Additional Payment Instructions <span className="text-gray-400 font-normal">(Optional)</span>
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Transfer the total order amount via BEFTN, NPSB, RTGS, or CityTouch Internet Banking to the account above. Enter your Transaction Reference or Sender Account number below."
                value={instructions}
                onChange={e => setInstructions(e.target.value)}
                className="w-full bg-gray-50 text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-indigo-600 focus:bg-white transition-all leading-relaxed text-gray-900"
              />
              <p className="text-[10px] text-gray-400 mt-1">
                Displayed to customers above the Transaction Reference input box
              </p>
            </div>
          </div>

          {/* Form Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-gray-100">
            <div className="flex items-center gap-2">
              {isConfigured && (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  disabled={isSaving}
                  className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              )}

              {isConfigured && (
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(true)}
                  disabled={isSaving}
                  className="px-3.5 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear/Remove Bank Account</span>
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 bg-black hover:bg-gray-800 active:scale-98 text-white text-xs font-extrabold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Bank Account</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Confirmation Dialog: Clear/Remove Bank Account */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-gray-100">
            <div className="flex items-center gap-2.5 text-red-600">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h3 className="font-extrabold text-sm text-gray-900">Remove Bank Account?</h3>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Are you sure you want to clear this bank account? Customers will see &ldquo;Bank transfer information is currently unavailable&rdquo; during checkout until new details are saved.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Keep Account
              </button>
              <button
                type="button"
                onClick={handleClearBankAccount}
                disabled={isSaving}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Yes, Clear Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
