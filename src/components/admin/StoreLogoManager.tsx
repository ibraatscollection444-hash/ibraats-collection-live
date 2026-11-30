import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Trash2,
  RefreshCw,
  Eye,
  ShieldCheck,
  Smartphone,
  Monitor,
  Receipt,
  X,
  Sparkles,
  Info,
} from 'lucide-react';
import {
  validateLogoFile,
  getImageDimensions,
  formatBytes,
  uploadLogoToStorage,
  removeLogoFromStorage,
  humanizeStorageError,
  MAX_LOGO_SIZE_BYTES,
  UploadLogoResult,
} from '../../firebase/storage';

export const StoreLogoManager: React.FC = () => {
  const { settings, updateSettings, showToast, isAdmin, currentUser } = useStore();

  // Selection & staging state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageMeta, setImageMeta] = useState<{ width: number; height: number; size: number } | null>(null);

  // Upload & processing state
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [currentLogoFailed, setCurrentLogoFailed] = useState(false);

  // Confirmation modal state
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  // Live preview mode in simulator
  const [previewTab, setPreviewTab] = useState<'desktop' | 'mobile' | 'receipt'>('desktop');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortSaveRef = useRef<boolean>(false);
  const safetyTimeoutRef = useRef<any>(null);

  // Clean up object URL and timeouts when unmounting
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      if (safetyTimeoutRef.current) {
        clearTimeout(safetyTimeoutRef.current);
      }
    };
  }, [previewUrl]);

  // Handle file selection from file input or drag-and-drop
  const handleFileSelect = async (file: File) => {
    setErrorMessage('');
    setSuccessMessage('');
    setNoticeMessage('');

    if (!isAdmin) {
      setErrorMessage('Access Denied: Only authenticated store administrators can upload branding logos.');
      return;
    }

    const validation = validateLogoFile(file);
    if (!validation.valid) {
      setErrorMessage(validation.error || 'Invalid logo image file.');
      return;
    }

    try {
      const dimensions = await getImageDimensions(file);
      const url = URL.createObjectURL(file);

      // Clean up previous blob if any
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }

      setSelectedFile(file);
      setPreviewUrl(url);
      setImageMeta({
        width: dimensions.width,
        height: dimensions.height,
        size: file.size,
      });
    } catch {
      setErrorMessage('Could not load image preview. Please try another image file.');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleCancelSelection = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setImageMeta(null);
    setErrorMessage('');
  };

  // Upload and persist logo with guaranteed timeout and error handling
  const handleSaveLogo = async () => {
    if (!selectedFile) return;

    if (!isAdmin) {
      setErrorMessage('Authentication required: Only authorized administrators can update store settings.');
      return;
    }

    // Re-verify file before starting upload
    const validation = validateLogoFile(selectedFile);
    if (!validation.valid) {
      setErrorMessage(validation.error || 'Invalid logo image file.');
      return;
    }

    setUploading(true);
    setUploadPercent(5);
    setUploadStatusText('Preparing logo image...');
    setErrorMessage('');
    setSuccessMessage('');
    setNoticeMessage('');
    abortSaveRef.current = false;

    // Safety timeout: Never spin for more than 20 seconds under any circumstance
    if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);
    safetyTimeoutRef.current = setTimeout(() => {
      if (!abortSaveRef.current) {
        abortSaveRef.current = true;
        setUploading(false);
        setUploadStatusText('');
        setErrorMessage('Upload request timed out after 20 seconds. Please check your network connection and try again.');
      }
    }, 20000);

    try {
      // 1. Upload to storage (instant client-side optimization with cloud Data URI)
      const result: UploadLogoResult = await uploadLogoToStorage(
        selectedFile,
        (percent, statusText) => {
          if (!abortSaveRef.current) {
            setUploadPercent(percent);
            if (statusText) setUploadStatusText(statusText);
          }
        }
      );

      if (abortSaveRef.current) return;

      // 2. Persist in Firestore settings
      setUploadStatusText('Saving logo to store settings in Firestore...');
      setUploadPercent(95);

      await updateSettings({
        logoUrl: result.downloadUrl,
        logoStoragePath: result.storagePath,
        logoUpdatedAt: new Date().toISOString(),
      });

      if (safetyTimeoutRef.current) {
        clearTimeout(safetyTimeoutRef.current);
        safetyTimeoutRef.current = null;
      }

      setUploadPercent(100);
      setSuccessMessage('Store logo saved successfully! It is now active across the entire app.');
      showToast('Store logo saved & published to app', 'success');

      if (result.note) {
        setNoticeMessage(result.note);
      }

      // Clear staged file after successful save
      handleCancelSelection();
    } catch (err: any) {
      if (safetyTimeoutRef.current) {
        clearTimeout(safetyTimeoutRef.current);
        safetyTimeoutRef.current = null;
      }
      console.error('Save logo error:', err);
      const friendlyError = humanizeStorageError(err);
      setErrorMessage(friendlyError);
      showToast(friendlyError, 'error');
    } finally {
      if (safetyTimeoutRef.current) {
        clearTimeout(safetyTimeoutRef.current);
        safetyTimeoutRef.current = null;
      }
      setUploading(false);
      setUploadStatusText('');
    }
  };

  // Abort upload action
  const handleAbortUpload = () => {
    abortSaveRef.current = true;
    if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);
    setUploading(false);
    setUploadStatusText('');
    setErrorMessage('Logo upload was canceled.');
  };

  // Remove existing logo
  const handleConfirmRemove = async () => {
    setIsRemoving(true);
    setErrorMessage('');
    setSuccessMessage('');
    setNoticeMessage('');

    const removeTimeout = setTimeout(() => {
      setIsRemoving(false);
      setErrorMessage('Remove operation timed out. Please refresh and try again.');
    }, 15000);

    try {
      await removeLogoFromStorage(settings.logoStoragePath);

      await updateSettings({
        logoUrl: '',
        logoStoragePath: '',
        logoUpdatedAt: new Date().toISOString(),
      });

      clearTimeout(removeTimeout);
      setShowRemoveConfirm(false);
      setSuccessMessage('Store logo removed. The app has reverted to the default brand typography.');
      showToast('Logo removed successfully', 'success');
    } catch (err: any) {
      clearTimeout(removeTimeout);
      console.error('Remove logo error:', err);
      setErrorMessage(err.message || 'Failed to remove store logo.');
      showToast('Failed to remove logo', 'error');
    } finally {
      clearTimeout(removeTimeout);
      setIsRemoving(false);
    }
  };

  const currentLogo = settings.logoUrl;
  const activeLogoForPreview = previewUrl || (!currentLogoFailed ? currentLogo : null);

  return (
    <div id="store-logo-branding-section" className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-6">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleInputChange}
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
      />

      {/* Header & Badges */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-black text-white">
              <ImageIcon className="w-4 h-4" />
            </span>
            <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight">
              Store Logo & Official Branding
            </h2>
          </div>
          <p className="text-xs text-gray-500">
            Upload and manage the official logo displayed on the customer header, mobile menu, invoices, and admin portal.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {currentLogo && !currentLogoFailed ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Custom Logo Active & Persistent</span>
            </span>
          ) : currentLogo && currentLogoFailed ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-300">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
              <span>Upload Needed (Container File Expired)</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700 border border-gray-200">
              <span>Default Typography Active</span>
            </span>
          )}
        </div>
      </div>

      {/* Error Feedback Banner */}
      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-xs text-red-800 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold">Upload Notice</p>
            <p className="mt-0.5 leading-relaxed">{errorMessage}</p>
          </div>
          <button
            onClick={() => setErrorMessage('')}
            className="text-red-400 hover:text-red-700 p-1"
            title="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Success Feedback Banner */}
      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 text-xs text-emerald-900 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold">Success</p>
            <p className="mt-0.5 leading-relaxed">{successMessage}</p>
          </div>
          <button
            onClick={() => setSuccessMessage('')}
            className="text-emerald-400 hover:text-emerald-700 p-1"
            title="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Informational Setup Notice (e.g. Firebase Console Cloud Storage guide) */}
      {noticeMessage && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-start gap-3 text-xs text-blue-900 animate-in fade-in">
          <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-1">
            <p className="font-bold">Firebase Cloud Storage Setup Note</p>
            <p className="text-[11px] text-blue-800 leading-relaxed">{noticeMessage}</p>
            <p className="text-[10px] text-blue-600">
              Tip: To enable direct Google Cloud Storage bucket uploads in Firebase, open Firebase Console &rarr; Build &rarr; Storage &rarr; Click &quot;Get Started&quot;.
            </p>
          </div>
          <button
            onClick={() => setNoticeMessage('')}
            className="text-blue-400 hover:text-blue-700 p-1"
            title="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Side-by-Side: Current Logo vs Staged Logo Preview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Current Active Logo */}
        <div className="bg-gray-50/70 rounded-2xl border border-gray-200/70 p-5 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                Current Active Logo
              </span>
              {currentLogo && settings.logoUpdatedAt && (
                <span className="text-[10px] text-gray-400 font-mono">
                  Updated: {new Date(settings.logoUpdatedAt).toLocaleDateString('en-GB')}
                </span>
              )}
            </div>

            {/* Logo Viewer Canvas */}
            <div className="h-40 rounded-xl border border-gray-200 bg-white flex flex-col items-center justify-center p-4 relative overflow-hidden shadow-2xs group">
              {currentLogo && !currentLogoFailed ? (
                <>
                  <img
                    src={currentLogo}
                    alt={settings.storeName || "Ibraat's Collection"}
                    onError={() => {
                      console.warn('Current store logo failed to load (ephemeral file missing from server restart):', currentLogo);
                      setCurrentLogoFailed(true);
                    }}
                    className="max-h-24 max-w-full object-contain transition-transform group-hover:scale-105"
                  />
                  <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-black/75 text-white text-[9px] font-mono rounded">
                    Active in App
                  </div>
                </>
              ) : currentLogo && currentLogoFailed ? (
                <div className="flex flex-col items-center text-center p-3 text-amber-700 bg-amber-50/80 rounded-lg max-w-xs">
                  <AlertCircle className="w-5 h-5 text-amber-600 mb-1" />
                  <span className="text-xs font-bold">Previous File Missing from Server</span>
                  <span className="text-[10px] text-amber-800 mt-1 leading-tight">
                    The previous logo was saved on the ephemeral container disk before cloud persistence was configured. Please upload your logo again to save it permanently in Firestore!
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center p-2">
                  <span className="text-lg font-black tracking-tight text-gray-900 font-serif-luxury">
                    Ibraat&apos;s Collection
                  </span>
                  <span className="text-[8px] uppercase tracking-[0.2em] font-bold text-gray-400">
                    BANGLADESH ONLINE STORE
                  </span>
                  <span className="mt-2 text-[10px] text-gray-400">
                    (Default brand typographic crest)
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Current Logo Actions */}
          <div className="pt-2 border-t border-gray-200/60 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white hover:bg-gray-100 text-gray-900 font-bold rounded-xl text-xs border border-gray-200 transition-colors shadow-2xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{currentLogo ? 'Replace Logo' : 'Upload First Logo'}</span>
            </button>

            {currentLogo && (
              <button
                type="button"
                onClick={() => setShowRemoveConfirm(true)}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-xl text-xs border border-red-200 transition-colors cursor-pointer"
                title="Remove custom logo"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Remove</span>
              </button>
            )}
          </div>
        </div>

        {/* Card 2: Staged New Logo Preview or Drag-and-Drop Area */}
        <div className="bg-gray-50/70 rounded-2xl border border-gray-200/70 p-5 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                {selectedFile ? 'Selected New Logo (Preview Before Saving)' : 'Upload New Logo'}
              </span>
              {selectedFile && (
                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  Unsaved Staging
                </span>
              )}
            </div>

            {selectedFile && previewUrl ? (
              <div className="space-y-3">
                {/* Staged Preview Canvas */}
                <div className="h-40 rounded-xl border border-dashed border-black/40 bg-white flex flex-col items-center justify-center p-4 relative overflow-hidden shadow-2xs">
                  <img
                    src={previewUrl}
                    alt="New logo staged preview"
                    className="max-h-24 max-w-full object-contain"
                  />
                  <div className="absolute top-2 right-2 px-2 py-0.5 bg-amber-500 text-white text-[9px] font-bold rounded">
                    PREVIEW
                  </div>
                </div>

                {/* File Metadata Details */}
                {imageMeta && (
                  <div className="bg-white rounded-xl border border-gray-200 p-2.5 text-[11px] text-gray-600 grid grid-cols-3 gap-2 text-center font-mono">
                    <div>
                      <span className="text-[9px] text-gray-400 block font-sans">Dimensions</span>
                      <strong className="text-gray-900">{imageMeta.width}×{imageMeta.height}px</strong>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-400 block font-sans">File Size</span>
                      <strong className="text-gray-900">{formatBytes(imageMeta.size)}</strong>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-400 block font-sans">Format</span>
                      <strong className="text-gray-900">{selectedFile.type.split('/')[1]?.toUpperCase() || 'IMG'}</strong>
                    </div>
                  </div>
                )}

                {/* Upload Progress Bar (when active) */}
                {uploading && (
                  <div className="space-y-2 p-3 bg-white rounded-xl border border-gray-200 animate-in fade-in">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-700">{uploadStatusText}</span>
                      <span className="font-mono font-bold text-gray-900">{uploadPercent}%</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-black h-2.5 transition-all duration-300 rounded-full"
                        style={{ width: `${uploadPercent}%` }}
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleAbortUpload}
                        className="text-[10px] text-red-600 hover:text-red-800 font-semibold underline cursor-pointer"
                      >
                        Cancel Upload
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Drag & Drop Upload Zone */
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
                className="h-40 rounded-xl border-2 border-dashed border-gray-300 hover:border-black bg-white hover:bg-gray-50/50 flex flex-col items-center justify-center p-4 cursor-pointer transition-colors text-center group"
              >
                <div className="w-10 h-10 rounded-full bg-gray-100 group-hover:bg-black group-hover:text-white flex items-center justify-center text-gray-600 transition-colors mb-2">
                  <Upload className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-gray-900">
                  Click to select logo or drag image here
                </p>
                <p className="text-[10px] text-gray-400 mt-1">
                  Supports PNG, JPEG, WEBP, SVG • Max 5MB
                </p>
              </div>
            )}
          </div>

          {/* Actions for Staged Logo */}
          <div className="pt-2 border-t border-gray-200/60 flex items-center justify-between gap-2">
            {selectedFile ? (
              <>
                <button
                  type="button"
                  onClick={handleSaveLogo}
                  disabled={uploading}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 bg-black hover:bg-gray-800 disabled:bg-gray-400 text-white font-bold rounded-xl text-xs transition-colors shadow-xs cursor-pointer"
                >
                  {uploading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{uploadStatusText || 'Saving to Firebase...'}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Save Logo</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCancelSelection}
                  disabled={uploading}
                  className="px-3 py-2.5 bg-white hover:bg-gray-100 text-gray-600 font-bold rounded-xl text-xs border border-gray-200 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 bg-black hover:bg-gray-800 text-white font-bold rounded-xl text-xs transition-colors shadow-xs cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Select Logo from Computer / Phone</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Brand Simulator: See How Logo Appears Across Views */}
      <div className="bg-gray-50/50 rounded-2xl border border-gray-200/60 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-gray-700" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-900">
              Live Brand Simulator
            </h3>
            <span className="text-[10px] text-gray-400 font-normal">
              (Preview logo in real app touchpoints)
            </span>
          </div>

          {/* Simulator Tabs */}
          <div className="flex bg-white rounded-xl p-1 border border-gray-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => setPreviewTab('desktop')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                previewTab === 'desktop' ? 'bg-black text-white' : 'text-gray-600 hover:text-black'
              }`}
            >
              <Monitor className="w-3 h-3" />
              <span>Desktop Header</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewTab('mobile')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                previewTab === 'mobile' ? 'bg-black text-white' : 'text-gray-600 hover:text-black'
              }`}
            >
              <Smartphone className="w-3 h-3" />
              <span>Mobile Drawer</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewTab('receipt')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                previewTab === 'receipt' ? 'bg-black text-white' : 'text-gray-600 hover:text-black'
              }`}
            >
              <Receipt className="w-3 h-3" />
              <span>Order Invoice</span>
            </button>
          </div>
        </div>

        {/* Simulator Render Box */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 overflow-hidden">
          {previewTab === 'desktop' && (
            <div className="border border-gray-100 rounded-xl p-3 bg-white flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2.5">
                {activeLogoForPreview ? (
                  <img
                    src={activeLogoForPreview}
                    alt={settings.storeName}
                    className="h-8 w-auto max-w-[140px] object-contain"
                  />
                ) : null}
                <div className="flex flex-col">
                  <span className="text-base font-extrabold tracking-tighter text-[#111827]">
                    {settings.storeName || "Ibraat's Collection"}
                  </span>
                  <span className="text-[7.5px] uppercase tracking-[0.2em] font-bold text-gray-400 font-bengali">
                    BANGLADESH ONLINE STORE
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-400">
                <span className="hidden md:inline">পোশাক • জুয়েলারি • মেকআপ</span>
                <span className="w-20 h-7 bg-gray-100 rounded-full flex items-center justify-center text-[10px]">
                  কার্ট (০)
                </span>
              </div>
            </div>
          )}

          {previewTab === 'mobile' && (
            <div className="max-w-xs mx-auto border border-gray-200 rounded-2xl p-4 bg-gray-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {activeLogoForPreview && (
                  <img
                    src={activeLogoForPreview}
                    alt={settings.storeName}
                    className="h-9 w-auto max-w-[70px] object-contain rounded"
                  />
                )}
                <div className="flex flex-col">
                  <span className="font-extrabold text-sm text-gray-900 tracking-tight">
                    {settings.storeName || "Ibraat's Collection"}
                  </span>
                  <span className="text-[9px] text-gray-500 font-medium">
                    Basumati Bazar, Vatara, Dhaka
                  </span>
                </div>
              </div>
              <span className="text-gray-400 font-bold text-xs">✕</span>
            </div>
          )}

          {previewTab === 'receipt' && (
            <div className="max-w-md mx-auto border border-gray-100 rounded-xl p-4 bg-white space-y-3 font-sans">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <div className="flex items-center gap-2">
                  {activeLogoForPreview && (
                    <img
                      src={activeLogoForPreview}
                      alt={settings.storeName}
                      className="h-7 w-auto object-contain"
                    />
                  )}
                  <div>
                    <span className="font-extrabold text-sm text-gray-900 block">
                      {settings.storeName || "Ibraat's Collection"}
                    </span>
                    <span className="text-[9px] text-gray-400">Customer Order Receipt</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-gray-900">#ORD-98234</span>
                  <span className="text-[9px] text-emerald-600 block font-bold">PAID (bKash)</span>
                </div>
              </div>
              <div className="text-[10px] text-gray-500 flex justify-between">
                <span>1x Luxury Saree & Earrings</span>
                <span className="font-bold text-gray-900 font-mono">৳3,450</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Guidelines & Android Launcher Explanation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-gray-600">
        <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-1.5">
          <p className="font-bold text-gray-900 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-black" />
            <span>Recommended Image Guidelines</span>
          </p>
          <ul className="text-[11px] text-gray-500 list-disc list-inside space-y-0.5">
            <li>Format: PNG with transparent background, or SVG/WEBP</li>
            <li>Ratio: Horizontal banner (3:1 to 4:1) or neat square emblem</li>
            <li>Resolution: At least 300px width for high-density mobile screens</li>
            <li>File size: Maximum 5MB</li>
          </ul>
        </div>

        <div className="bg-amber-50/60 rounded-2xl p-4 border border-amber-200/60 space-y-1.5 text-amber-900">
          <p className="font-bold flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-amber-700" />
            <span>Note on Android App Launcher Icon</span>
          </p>
          <p className="text-[11px] text-amber-800 leading-relaxed">
            The logo managed here immediately updates all <strong>in-app headers, footers, mobile drawers, and invoices</strong> across all devices without rebuilding. However, the external Android OS app icon on the home screen is compiled into the APK (mipmap resources) and requires a fresh app build.
          </p>
        </div>
      </div>

      {/* Remove Logo Confirmation Modal */}
      {showRemoveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-gray-100 animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 border border-red-100 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-gray-900">
                Remove Custom Store Logo?
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                The logo will be deleted from store branding. The customer header and mobile menu will revert to the default &quot;Ibraat&apos;s Collection&quot; typographic crest.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRemoveConfirm(false)}
                disabled={isRemoving}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Keep Logo
              </button>
              <button
                type="button"
                onClick={handleConfirmRemove}
                disabled={isRemoving}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-bold rounded-xl text-xs transition-colors shadow-xs cursor-pointer"
              >
                {isRemoving ? 'Removing...' : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
