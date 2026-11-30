import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import { formatBDT } from '../../utils/formatters';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';
import { FacebookShowcaseStudio } from './FacebookShowcaseStudio';
import {
  Share2,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Send,
  Globe,
  Search,
  ShoppingBag,
  Sparkles,
  FileSpreadsheet,
  Code2,
  Trash2,
  Download,
  AlertTriangle,
} from 'lucide-react';

interface AdminFacebookSyncProps {
  onPreviewLiveCatalog?: () => void;
}

interface ServerFacebookState {
  enabled: boolean;
  pageName: string;
  pageUrl: string;
  pageId: string;
  publicStoreUrl?: string;
  autoPostOnProductAdd: boolean;
  liveCatalogEnabled: boolean;
  hasAccessToken: boolean;
  tokenPreview?: string;
  lastSyncAt?: string | null;
  syncedPosts?: Array<{
    productId: string;
    productName: string;
    postId?: string;
    permalink?: string;
    syncedAt: string;
    method: string;
  }>;
}

export const AdminFacebookSync: React.FC<AdminFacebookSyncProps> = ({
  onPreviewLiveCatalog,
}) => {
  const { products, settings, updateProduct, showToast } = useStore();

  const runtimeOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const isGatedPreviewHost =
    typeof window !== 'undefined' && /^ais-(dev|pre)-/i.test(window.location.hostname);

  // Form states
  const [enabled, setEnabled] = useState<boolean>(
    settings.facebookIntegration?.enabled ?? true
  );
  const [pageName, setPageName] = useState<string>(
    settings.facebookIntegration?.pageName || "Ibraat's Collection Official"
  );
  const [pageUrl, setPageUrl] = useState<string>(
    settings.facebookIntegration?.pageUrl || ''
  );
  const [pageId, setPageId] = useState<string>(
    settings.facebookIntegration?.pageId || ''
  );
  const [publicStoreUrl, setPublicStoreUrl] = useState<string>(
    settings.facebookIntegration?.publicStoreUrl || ''
  );
  const [pageAccessTokenInput, setPageAccessTokenInput] = useState<string>('');
  const [autoPostOnProductAdd, setAutoPostOnProductAdd] = useState<boolean>(
    settings.facebookIntegration?.autoPostOnProductAdd ?? true
  );
  const [liveCatalogEnabled, setLiveCatalogEnabled] = useState<boolean>(
    settings.facebookIntegration?.liveCatalogEnabled ?? true
  );

  const normalizedPublicOrigin = publicStoreUrl.trim().replace(/\/+$/, '');
  const origin =
    normalizedPublicOrigin && /^https?:\/\//i.test(normalizedPublicOrigin)
      ? normalizedPublicOrigin
      : runtimeOrigin;
  const isUsingGatedPreviewForShare =
    isGatedPreviewHost && !normalizedPublicOrigin;
  const liveCatalogUrl = `${origin}/?view=live-catalog`;
  const liveShortUrl = `${origin}/fb-live`;
  const csvFeedUrl = `${origin}/api/facebook/catalog-feed.csv`;
  const xmlFeedUrl = `${origin}/api/facebook/catalog-feed.xml`;

  const [hasSavedToken, setHasSavedToken] = useState<boolean>(
    Boolean(settings.facebookIntegration?.hasAccessToken)
  );
  const [tokenPreview, setTokenPreview] = useState<string>('');
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(
    settings.facebookIntegration?.lastSyncAt || null
  );
  const [recentSyncedPosts, setRecentSyncedPosts] = useState<
    NonNullable<ServerFacebookState['syncedPosts']>
  >([]);

  const [isLoadingConfig, setIsLoadingConfig] = useState<boolean>(true);
  const [isSavingConfig, setIsSavingConfig] = useState<boolean>(false);
  const [isTestingConn, setIsTestingConn] = useState<boolean>(false);
  const [selectingPageId, setSelectingPageId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    pageInfo?: string;
    diagnosis?: string;
    fixSteps?: string[];
    grantedPermissions?: string[];
    missingPermissions?: string[];
    managedPages?: Array<{
      id: string;
      name: string;
      category?: string;
      link?: string;
      tasks?: string[];
    }>;
  } | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [publishingProductId, setPublishingProductId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [pagePickerSearch, setPagePickerSearch] = useState<string>('');

  // Load config from server
  const loadConfig = async () => {
    setIsLoadingConfig(true);
    try {
      const res = await fetch('/api/facebook/config');
      const data = await res.json();
      if (data.success && data.config) {
        const c = data.config as ServerFacebookState;
        setEnabled(c.enabled);
        if (c.pageName) setPageName(c.pageName);
        if (c.pageUrl) setPageUrl(c.pageUrl);
        if (c.pageId) setPageId(c.pageId);
        if (c.publicStoreUrl) setPublicStoreUrl(c.publicStoreUrl);
        setAutoPostOnProductAdd(c.autoPostOnProductAdd);
        setLiveCatalogEnabled(c.liveCatalogEnabled);
        setHasSavedToken(Boolean(c.hasAccessToken));
        setTokenPreview(c.tokenPreview || '');
        if (c.lastSyncAt) setLastSyncAt(c.lastSyncAt);
        setRecentSyncedPosts(Array.isArray(c.syncedPosts) ? c.syncedPosts : []);
      }
    } catch (err) {
      console.warn('Error loading Facebook config:', err);
    } finally {
      setIsLoadingConfig(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const copyText = async (text: string, id: string, label = 'লিংক কপি হয়েছে!') => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedId(id);
      showToast(label, 'success');
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      showToast('কপি করতে সমস্যা হয়েছে', 'warning');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent, clearToken = false) => {
    e.preventDefault();
    setIsSavingConfig(true);
    setTestResult(null);
    try {
      const payload: Record<string, any> = {
        enabled,
        pageName: pageName.trim() || "Ibraat's Collection Official",
        pageUrl: pageUrl.trim(),
        pageId: pageId.trim(),
        publicStoreUrl: publicStoreUrl.trim(),
        autoPostOnProductAdd,
        liveCatalogEnabled,
      };
      if (clearToken) {
        payload.clearToken = true;
      } else if (pageAccessTokenInput.trim()) {
        payload.pageAccessToken = pageAccessTokenInput.trim();
      }

      const res = await fetch('/api/facebook/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save configuration');
      }

      if (data.config) {
        if (data.config.pageId !== undefined) setPageId(data.config.pageId);
        if (data.config.pageName) setPageName(data.config.pageName);
        if (data.config.pageUrl !== undefined) setPageUrl(data.config.pageUrl);
      }
      setHasSavedToken(Boolean(data.config?.hasAccessToken));
      setTokenPreview(data.config?.tokenPreview || '');
      setLastSyncAt(data.config?.lastSyncAt || null);
      setPageAccessTokenInput('');
      showToast(
        clearToken
          ? 'Page Access Token মুছে ফেলা হয়েছে।'
          : data.message || 'ফেসবুক পেজ সেটিংস সফলভাবে সেভ হয়েছে!',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'সেটিংস সেভ করতে সমস্যা হয়েছে', 'error');
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleTestConnection = async () => {
    setIsTestingConn(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/facebook/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageId: pageId.trim(),
          pageAccessToken: pageAccessTokenInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.success && data.page) {
        // Automatically populate the real verified Page ID, Page Name, URL & saved Page Token!
        if (data.page.id) setPageId(String(data.page.id));
        if (data.page.name) setPageName(String(data.page.name));
        if (data.page.link && !pageUrl) setPageUrl(String(data.page.link));
        if (data.config) {
          setHasSavedToken(Boolean(data.config.hasAccessToken));
          setTokenPreview(data.config.tokenPreview || '');
          setLastSyncAt(data.config.lastSyncAt || null);
        }
        setPageAccessTokenInput('');
        setTestResult({
          ok: true,
          message: data.message || `সফলভাবে "${data.page.name}" পেজের সাথে সংযুক্ত হয়েছে!`,
          pageInfo: `Page: ${data.page.name} (ID: ${data.page.id})${
            data.page.category ? ` · ${data.page.category}` : ''
          }${
            data.page.fanCount !== undefined ? ` · ${data.page.fanCount.toLocaleString()} followers` : ''
          }`,
          grantedPermissions: Array.isArray(data.grantedPermissions) ? data.grantedPermissions : undefined,
          missingPermissions: Array.isArray(data.missingPermissions) ? data.missingPermissions : undefined,
        });
        showToast(data.message || 'Facebook Page verified!', 'success');
      } else {
        setTestResult({
          ok: false,
          message: data.error || 'সংযোগ যাচাই ব্যর্থ হয়েছে। Page ID ও Token পরীক্ষা করুন।',
          diagnosis: data.diagnosis,
          fixSteps: Array.isArray(data.fixSteps) ? data.fixSteps : undefined,
          grantedPermissions: Array.isArray(data.grantedPermissions) ? data.grantedPermissions : undefined,
          missingPermissions: Array.isArray(data.missingPermissions) ? data.missingPermissions : undefined,
          managedPages: Array.isArray(data.managedPages) ? data.managedPages : undefined,
        });
      }
    } catch (err: any) {
      setTestResult({
        ok: false,
        message: err.message || 'নেটওয়ার্ক ত্রুটির কারণে যাচাই করা যায়নি।',
      });
    } finally {
      setIsTestingConn(false);
    }
  };

  const handleSelectManagedPage = async (selectedId: string) => {
    setSelectingPageId(selectedId);
    try {
      const res = await fetch('/api/facebook/select-page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageId: selectedId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'পেজ সিলেক্ট করা যায়নি');
      }
      if (data.page) {
        setPageId(String(data.page.id));
        if (data.page.name) setPageName(String(data.page.name));
        if (data.page.link) setPageUrl(String(data.page.link));
      }
      if (data.config) {
        setHasSavedToken(Boolean(data.config.hasAccessToken));
        setTokenPreview(data.config.tokenPreview || '');
        setLastSyncAt(data.config.lastSyncAt || null);
      }
      setPageAccessTokenInput('');
      setTestResult({
        ok: true,
        message: data.message,
        pageInfo: data.page ? `Page: ${data.page.name} (ID: ${data.page.id})` : undefined,
      });
      showToast(data.message || 'ফেসবুক পেজ সংযুক্ত হয়েছে!', 'success');
    } catch (err: any) {
      showToast(err.message || 'পেজ সিলেক্ট করতে সমস্যা হয়েছে', 'error');
    } finally {
      setSelectingPageId(null);
    }
  };

  const buildProductCaption = (p: Product) => {
    const productLink = `${origin}/?product=${encodeURIComponent(p.id)}`;
    const price = Number(p.salePrice || p.regularPrice || 0);
    const regPrice = Number(p.regularPrice || price);
    const discountPart =
      regPrice > price ? ` (আগের দাম: ৳${regPrice.toLocaleString()})` : '';
    return `✨ ${p.name}
💰 দাম: ৳${price.toLocaleString()}${discountPart}
📦 ক্যাটাগরি: ${p.category || 'Collection'}
🚚 সারা বাংলাদেশে ক্যাশ অন ডেলিভারি (COD) সুবিধা!

👉 সরাসরি অর্ডার করতে লিংকে ক্লিক করুন:
${productLink}

🛍️ আমাদের সব লাইভ কালেকশন স্ক্রল করে দেখতে ক্লিক করুন:
${liveCatalogUrl}`;
  };

  const handlePublishProduct = async (product: Product) => {
    setPublishingProductId(product.id);
    try {
      const res = await fetch('/api/facebook/publish-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          product,
          origin,
        }),
      });
      const data = await res.json();

      if (data.postId) {
        await updateProduct(product.id, {
          facebookPostId: data.postId,
          facebookPermalink: data.permalink || undefined,
          facebookSyncedAt: new Date().toISOString(),
        }).catch(console.warn);
      }

      if (data.success) {
        showToast(
          data.message || `"${product.name}" ফেসবুক লাইভ ক্যাটালগে সিঙ্ক হয়েছে!`,
          'success'
        );
        await loadConfig();
      } else {
        showToast(
          data.error || 'সরাসরি পোস্ট হয়নি — শেয়ার বাটন ব্যবহার করে ১ ক্লিকে পোস্ট করুন।',
          'warning'
        );
      }
    } catch (err: any) {
      showToast(err.message || 'সিঙ্ক করতে সমস্যা হয়েছে', 'error');
    } finally {
      setPublishingProductId(null);
    }
  };

  const handleDownloadAndCopyPost = async (product: Product) => {
    const caption = buildProductCaption(product);
    await copyText(caption, `dl-${product.id}`, 'পোস্টের লেখা ও লিংক কপি হয়েছে! ছবি ডাউনলোড হচ্ছে...');
    try {
      const imgUrl = `/api/facebook/product-image/${encodeURIComponent(product.id)}.jpg`;
      const res = await fetch(imgUrl);
      if (res.ok) {
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = `${(product.sku || product.id || 'product').replace(/[^a-zA-Z0-9_-]/g, '')}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      }
    } catch {
      // Fallback: caption is already copied
    }
  };

  const activeProducts = useMemo(() => {
    return products
      .filter((p) => p && (p.status === 'active' || !p.status))
      .filter((p) => {
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return (
          (p.name || '').toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q)
        );
      });
  }, [products, searchTerm]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
            <Share2 className="w-3.5 h-3.5" />
            <span>Facebook Page Integration &amp; Live Link</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight mt-1">
            ফেসবুক পেজ লাইভ ক্যাটালগ ও অটো-শেয়ার
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            অ্যাপে প্রোডাক্ট আপলোড করার সাথে সাথে ছবি ও সরাসরি লিংক ফেসবুক পেজে পাঠান এবং কাস্টমারদের জন্য লাইভ স্ক্রল ক্যাটালগ লিংক শেয়ার করুন।
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onPreviewLiveCatalog && (
            <button
              type="button"
              onClick={onPreviewLiveCatalog}
              className="px-4 py-2.5 bg-[#111827] hover:bg-black text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>লাইভ শোকেস প্রিভিউ</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadConfig}
            disabled={isLoadingConfig}
            className="p-2.5 bg-white border border-gray-200 hover:border-black rounded-xl text-gray-700 cursor-pointer"
            title="Refresh sync status"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingConfig ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 0. Facebook Live Rotating Showcase Studio (Video Reel & Multi-Photo Carousel) */}
      <FacebookShowcaseStudio
        products={activeProducts}
        pageName={pageName}
        origin={origin}
        hasSavedToken={hasSavedToken}
        showToast={showToast}
        onCarouselPublished={loadConfig}
      />

      {/* 1. Shareable Live Showcase Link Card */}
      <div className="bg-[#111827] text-white rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-pink-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>কাস্টমারদের জন্য লাইভ স্ক্রল ক্যাটালগ লিংক (Live Link)</span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold">
              আপনার ফেসবুক পেজের Bio, Pinned Post অথবা &quot;Shop Now&quot; বাটনে এই লিংকটি দিন
            </h2>
            <p className="text-xs text-gray-300 font-bengali leading-relaxed">
              ফেসবুক পেজের কাস্টমাররা এই লিংকে ঢুকে অ্যাপের সব লাইভ প্রোডাক্ট ডানে-বামে স্ক্রল করে সরিয়ে সরিয়ে দেখতে পারবে এবং সাথে সাথে অর্ডার করতে পারবে।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                copyText(liveCatalogUrl, 'live-main', 'লাইভ ক্যাটালগ লিংক কপি হয়েছে!')
              }
              className="px-4 py-2.5 bg-white text-gray-900 hover:bg-gray-100 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedId === 'live-main' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === 'live-main' ? 'কপি হয়েছে' : 'লিংক কপি করুন'}</span>
            </button>

            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(liveCatalogUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 bg-[#1877F2] hover:bg-[#166FE5] text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <span>ফেসবুকে শেয়ার করুন</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          <div className="bg-white/10 border border-white/15 rounded-xl p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block">
                Primary Live Link
              </span>
              <code className="text-xs text-pink-200 truncate block">{liveCatalogUrl}</code>
            </div>
            <button
              type="button"
              onClick={() => copyText(liveCatalogUrl, 'url-1')}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white shrink-0 cursor-pointer"
            >
              {copiedId === 'url-1' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="bg-white/10 border border-white/15 rounded-xl p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 block">
                Short Live Link
              </span>
              <code className="text-xs text-sky-200 truncate block">{liveShortUrl}</code>
            </div>
            <button
              type="button"
              onClick={() => copyText(liveShortUrl, 'url-2')}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white shrink-0 cursor-pointer"
            >
              {copiedId === 'url-2' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {isUsingGatedPreviewForShare && (
          <div className="bg-amber-500/15 border border-amber-400/40 rounded-xl p-4 flex items-start gap-2.5 text-xs text-amber-100 font-bengali">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div className="space-y-2 leading-relaxed w-full">
              <p className="font-extrabold text-white">
                কোনো টাকা বা বিলিং কার্ড ছাড়াই অ্যাপ ফ্রি পাবলিশ করার সহজ উপায় (Render.com Free):
              </p>
              <p>
                এখনের <code className="px-1 bg-black/40 rounded font-mono">ais-dev</code> প্রিভিউ লিংক কেবল আপনার ব্রাউজারে খোলে এবং এখান থেকে Publish বাটন চাপলে Google Cloud বিলিং কার্ড চায়।
              </p>
              <ol className="list-decimal list-inside space-y-1 text-amber-100/95">
                <li>
                  উপরের মেনু বারের ডানপাশে থাকা <strong>GitHub</strong> বাটনে ক্লিক করে কোডটি আপনার ফ্রি GitHub অ্যাকাউন্টে সেভ করুন (ফ্রি হোস্টিংয়ের সব সেটিংস ও <code className="px-1 bg-black/40 rounded font-mono">render.yaml</code> আগে থেকেই রেডি আছে)।
                </li>
                <li>
                  <a href="https://render.com" target="_blank" rel="noopener noreferrer" className="underline font-bold text-white">Render.com</a>-এ GitHub দিয়ে ফ্রি সাইন-আপ করে <strong>New → Blueprint</strong> (অথবা <strong>Web Service</strong>) থেকে রিপোজিটরি সিলেক্ট করে <strong>Free</strong> প্ল্যান দিন (কোনো কার্ড লাগবে না)।
                </li>
                <li>
                  Build Command: <code className="px-1.5 py-0.5 bg-black/45 rounded font-mono text-[11px]">npm install &amp;&amp; npm run build</code> এবং Start Command: <code className="px-1.5 py-0.5 bg-black/45 rounded font-mono text-[11px]">npm start</code> (পরিবেশ সেটিংসে শুধু আপনার ফ্রি <code className="px-1 bg-black/40 rounded font-mono">GEMINI_API_KEY</code> যোগ করুন)।
                </li>
                <li>
                  পাবলিশ হয়ে পাওয়া <code className="px-1 bg-black/40 rounded font-mono">https://...onrender.com</code> লিংকটি নিচের <strong>Public Store URL</strong> ঘরে সেভ করলেই আপনার সাইট ১০০% ফ্রি লাইভ হবে এবং ফেসবুকে &quot;Cookie check&quot; আর আসবে না!
                </li>
              </ol>
            </div>
          </div>
        )}
      </div>

      {/* 2. Configuration Form & Meta Commerce Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Facebook Page Setup Form */}
        <form
          onSubmit={(e) => handleSaveConfig(e, false)}
          className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-gray-900">
                Facebook Page সংযোগ সেটিংস
              </h3>
              <p className="text-[11px] text-gray-500 mt-0.5">
                আপনার ফেসবুক পেজের নাম, লিংক এবং ঐচ্ছিক Graph API টোকেন যুক্ত করুন
              </p>
            </div>
            <label className="flex items-center gap-2 font-bold text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="rounded border-gray-300 text-black focus:ring-black"
              />
              <span>সক্রিয় (Enabled)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="font-bold text-gray-700 block mb-1">
                Facebook Page Name
              </label>
              <input
                type="text"
                value={pageName}
                onChange={(e) => setPageName(e.target.value)}
                placeholder="Ibraat's Collection Official"
                className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-medium"
              />
            </div>

            <div>
              <label className="font-bold text-gray-700 block mb-1">
                Facebook Page URL
              </label>
              <input
                type="url"
                value={pageUrl}
                onChange={(e) => setPageUrl(e.target.value)}
                placeholder="https://www.facebook.com/yourpage"
                className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-medium"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-gray-700 block mb-1">
              Public Store URL (Published Website Link — Cookie Check বন্ধ করবে)
            </label>
            <input
              type="url"
              value={publicStoreUrl}
              onChange={(e) => setPublicStoreUrl(e.target.value)}
              placeholder="Publish করার পর পাওয়া https://...run.app বা কাস্টম ডোমেইন দিন"
              className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-mono text-[11px]"
            />
          </div>

          <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-gray-900">
                অটো-পোস্ট API সেটিংস (Meta Graph API — Optional)
              </span>
              {hasSavedToken && (
                <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Token Saved ({tokenPreview})</span>
                </span>
              )}
            </div>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              Page ID ও Page Access Token দিলে অ্যাপ থেকে পণ্য আপলোডের সাথে সাথেই স্বয়ংক্রিয়ভাবে ফেসবুক পেজে ছবি ও লিংক পোস্ট হবে। টোকেন না দিলেও ১-ক্লিক শেয়ার ও লাইভ ক্যাটালগ লিংক কাজ করবে।
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-gray-700 block mb-1">
                  Facebook Page ID
                </label>
                <input
                  type="text"
                  value={pageId}
                  onChange={(e) => setPageId(e.target.value)}
                  placeholder="e.g. 102938475610293"
                  className="w-full bg-white p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">
                  {hasSavedToken ? 'Replace Page Access Token' : 'Page Access Token'}
                </label>
                <input
                  type="password"
                  value={pageAccessTokenInput}
                  onChange={(e) => setPageAccessTokenInput(e.target.value)}
                  placeholder={hasSavedToken ? '•••••••• (Saved on server)' : 'EAA... token paste করুন'}
                  className="w-full bg-white p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-mono"
                />
              </div>
            </div>

            {hasSavedToken && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={(e) => handleSaveConfig(e, true)}
                  disabled={isSavingConfig}
                  className="text-[11px] font-bold text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>সংরক্ষিত টোকেন মুছুন</span>
                </button>
              </div>
            )}

            <div className="p-2.5 bg-blue-50/80 border border-blue-200/80 rounded-lg text-[11px] text-blue-950 font-bengali leading-relaxed">
              <span className="font-bold">বিশেষ তথ্য:</span> উপরের <strong>লাইভ ক্যাটালগ লিংক</strong>, <strong>CSV/XML ফিড</strong> এবং নিচের <strong>Share to FB</strong> বাটন টোকেন ছাড়াই এখনই ১০০% কাজ করে। আর সরাসরি স্বয়ংক্রিয় পোস্ট করতে Meta Graph API টোকেনে{' '}
              <code className="px-1 py-0.5 bg-white rounded border border-blue-200 font-mono text-[10px]">pages_read_engagement</code> ও{' '}
              <code className="px-1 py-0.5 bg-white rounded border border-blue-200 font-mono text-[10px]">pages_manage_posts</code> পারমিশন অনুমোদিত থাকতে হয়।
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
            <label className="flex items-center gap-2 font-bold text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPostOnProductAdd}
                onChange={(e) => setAutoPostOnProductAdd(e.target.checked)}
                className="rounded border-gray-300 text-black focus:ring-black"
              />
              <span>পণ্য আপলোডের সাথে সাথে ফেসবুকে সিঙ্ক/পোস্ট হবে</span>
            </label>

            <label className="flex items-center gap-2 font-bold text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={liveCatalogEnabled}
                onChange={(e) => setLiveCatalogEnabled(e.target.checked)}
                className="rounded border-gray-300 text-black focus:ring-black"
              />
              <span>লাইভ ক্যাটালগ লিংক চালু রাখুন</span>
            </label>
          </div>

          {testResult && (
            <div
              className={`p-3.5 rounded-xl border text-xs space-y-2.5 ${
                testResult.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="flex items-start gap-2">
                {testResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 min-w-0">
                  <p className="font-bold leading-relaxed font-bengali">{testResult.message}</p>
                  {testResult.pageInfo && (
                    <p className="text-[11px] opacity-85 font-mono">{testResult.pageInfo}</p>
                  )}
                  {testResult.diagnosis && (
                    <p className="text-[11px] leading-relaxed font-bengali opacity-90">
                      {testResult.diagnosis}
                    </p>
                  )}
                </div>
              </div>

              {/* Missing Permissions Indicator */}
              {testResult.missingPermissions && testResult.missingPermissions.length > 0 && (
                <div className="bg-white/80 border border-red-200/80 rounded-lg p-2.5 space-y-1">
                  <p className="text-[11px] font-bold text-red-800">
                    অনুপস্থিত পারমিশন (Missing Permissions):
                  </p>
                  <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                    {testResult.missingPermissions.map((perm) => (
                      <span
                        key={perm}
                        className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-bold"
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* One-Click Discovered Pages Picker (when User Token manages multiple pages) */}
              {testResult.managedPages && testResult.managedPages.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p className="text-[11px] font-extrabold text-gray-900">
                      এই টোকেনে পাওয়া ফেসবুক পেজগুলো ({testResult.managedPages.length}টি) — ১ ক্লিকে যুক্ত করুন:
                    </p>
                    {testResult.managedPages.length > 4 && (
                      <input
                        type="text"
                        value={pagePickerSearch}
                        onChange={(e) => setPagePickerSearch(e.target.value)}
                        placeholder="পেজের নাম খুঁজুন..."
                        className="bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-[11px] focus:outline-none focus:border-black sm:w-44"
                      />
                    )}
                  </div>
                  <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                    {testResult.managedPages
                      .filter((mp) => {
                        if (!pagePickerSearch.trim()) return true;
                        const q = pagePickerSearch.toLowerCase();
                        return (
                          mp.name.toLowerCase().includes(q) ||
                          mp.id.includes(q) ||
                          (mp.category || '').toLowerCase().includes(q)
                        );
                      })
                      .map((mp) => (
                        <div
                          key={mp.id}
                          className="bg-white border border-gray-200 rounded-xl p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 text-xs truncate">{mp.name}</p>
                            <p className="text-[10px] text-gray-500 font-mono">
                              ID: {mp.id}
                              {mp.category ? ` · ${mp.category}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelectManagedPage(mp.id)}
                            disabled={selectingPageId === mp.id}
                            className="px-3 py-1.5 rounded-lg bg-black hover:bg-gray-800 text-white text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            {selectingPageId === mp.id ? 'যুক্ত হচ্ছে...' : 'এই পেজ যুক্ত করুন'}
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Step-by-Step Bengali Fix Guide */}
              {testResult.fixSteps && testResult.fixSteps.length > 0 && (
                <div className="bg-white/90 border border-red-200/70 rounded-lg p-3 space-y-1.5 text-gray-800 font-bengali">
                  <p className="text-[11px] font-extrabold text-gray-900">
                    {testResult.managedPages && testResult.managedPages.length > 0
                      ? 'আপনার বাকি পেজগুলো এখানে আনতে যা করবেন (৩০ সেকেন্ড):'
                      : 'সঠিক সমাধান (৩০ সেকেন্ডে ঠিক করুন):'}
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
                    {testResult.fixSteps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                  <div className="pt-1">
                    <a
                      href="https://developers.facebook.com/tools/explorer/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1877F2] hover:underline"
                    >
                      <span>Meta Graph API Explorer ওপেন করুন</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100">
            <span className="text-[11px] text-gray-400">
              {lastSyncAt
                ? `Last updated: ${new Date(lastSyncAt).toLocaleString()}`
                : 'Not synced yet'}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTestingConn || (!pageAccessTokenInput.trim() && !hasSavedToken)}
                className="px-4 py-2 rounded-xl border border-gray-300 hover:border-black text-gray-800 font-bold disabled:opacity-50 cursor-pointer"
              >
                {isTestingConn ? 'যাচাই হচ্ছে...' : 'Test & Auto-Detect'}
              </button>
              <button
                type="submit"
                disabled={isSavingConfig}
                className="px-5 py-2 rounded-xl bg-black hover:bg-gray-800 text-white font-bold disabled:opacity-50 cursor-pointer"
              >
                {isSavingConfig ? 'সেভ হচ্ছে...' : 'Save Settings'}
              </button>
            </div>
          </div>
        </form>

        {/* Right: Meta Commerce Manager Live Data Feeds & Guide */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-4 text-xs">
          <div>
            <h3 className="font-extrabold text-sm text-gray-900">
              Facebook Shop / Meta Commerce Live Feeds
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">
              অ্যাপের সব প্রোডাক্ট, ছবি, দাম ও স্টক সরাসরি ফেসবুক শপে লাইভ রাখার জন্য নিচের ফিড লিংক ব্যবহার করুন।
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-800 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>CSV Live Catalog Feed</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(csvFeedUrl, 'csv', 'CSV Feed URL কপি হয়েছে!')}
                    className="text-[11px] font-bold text-black hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === 'csv' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>Copy</span>
                  </button>
                  <a
                    href={csvFeedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-bold text-blue-600 hover:underline"
                  >
                    Open
                  </a>
                </div>
              </div>
              <code className="text-[11px] text-gray-600 break-all block">{csvFeedUrl}</code>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-800 flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-purple-600" />
                  <span>XML RSS Product Feed</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(xmlFeedUrl, 'xml', 'XML Feed URL কপি হয়েছে!')}
                    className="text-[11px] font-bold text-black hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === 'xml' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>Copy</span>
                  </button>
                  <a
                    href={xmlFeedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-bold text-blue-600 hover:underline"
                  >
                    Open
                  </a>
                </div>
              </div>
              <code className="text-[11px] text-gray-600 break-all block">{xmlFeedUrl}</code>
            </div>
          </div>

          <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-2 text-[11px] text-gray-700 font-bengali">
            <p className="font-extrabold text-gray-900">কিভাবে ফেসবুক পেজে যুক্ত করবেন:</p>
            <ol className="list-decimal list-inside space-y-1 leading-relaxed">
              <li>
                উপরের <strong>Primary Live Link</strong> কপি করে আপনার ফেসবুক পেজের Action Button (<strong>Shop Now</strong>) ও Pinned Post-এ সেট করুন।
              </li>
              <li>
                ফেসবুক শপ ট্যাব চালু থাকলে Meta Commerce Manager-এ <strong>Data Feed → Scheduled Feed</strong>-এ CSV বা XML লিংক বসিয়ে hourly sync দিন।
              </li>
              <li>
                অথবা বাম পাশের ফর্মে Page ID + Token দিলে প্রতিবার প্রোডাক্ট আপলোডের সাথে সাথেই সরাসরি পেজে ছবি ও লিংক পোস্ট হবে।
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* 3. Live Products Sync & Instant Share Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-black" />
              <span>সব লাইভ প্রোডাক্ট ({activeProducts.length}) — ফেসবুকে ১-ক্লিক পোস্ট ও লিংক শেয়ার</span>
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">
              যেকোনো পণ্যের ছবি, দাম ও ডিরেক্ট লিংক কপি করুন অথবা সরাসরি ফেসবুক পেজে পাঠান
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="পণ্য খুঁজুন..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-8 pr-3 py-2 text-xs focus:outline-none focus:border-black"
            />
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {activeProducts.map((p) => {
            const productLink = `${origin}/?product=${encodeURIComponent(p.id)}`;
            const caption = buildProductCaption(p);
            const fbShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productLink)}&quote=${encodeURIComponent(caption)}`;
            const isPublishing = publishingProductId === p.id;
            const imgSrc =
              (Array.isArray(p.images) && p.images[0]) ||
              (p as any).image ||
              SAFE_FALLBACK_IMAGE;

            const recentSync = recentSyncedPosts.find((s) => s.productId === p.id);
            const syncedAt = p.facebookSyncedAt || recentSync?.syncedAt;

            return (
              <div
                key={p.id}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5 hover:bg-gray-50/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <SafeImage
                    src={imgSrc}
                    alt={p.name}
                    className="w-12 h-14 rounded-xl object-cover bg-gray-100 border border-gray-200 shrink-0"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold text-xs text-gray-900 truncate">{p.name}</p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-500 tabular-nums">
                      <span>{p.category}</span>
                      <span>·</span>
                      <span className="font-bold text-gray-900">{formatBDT(p.salePrice)}</span>
                      <span>·</span>
                      <span>SKU: {p.sku}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[10px]">
                      <a
                        href={productLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline truncate max-w-[260px]"
                      >
                        {productLink}
                      </a>
                      {syncedAt && (
                        <span className="text-emerald-700 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Synced {new Date(syncedAt).toLocaleDateString()}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDownloadAndCopyPost(p)}
                    className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    title="ছবি ডাউনলোড ও পোস্টের লেখা কপি করে সরাসরি ফেসবুক পেজে আপলোড করুন (Cookie Check ছাড়াই!)"
                  >
                    {copiedId === `dl-${p.id}` ? (
                      <Check className="w-3 h-3 text-emerald-700" />
                    ) : (
                      <Download className="w-3 h-3" />
                    )}
                    <span>Photo + Text</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      copyText(caption, `cap-${p.id}`, 'পোস্টের লেখা ও লিংক কপি হয়েছে!')
                    }
                    className="px-3 py-1.5 rounded-lg border border-gray-200 hover:border-black text-gray-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer bg-white"
                  >
                    {copiedId === `cap-${p.id}` ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>Copy Post</span>
                  </button>

                  <a
                    href={fbShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-[11px] font-bold flex items-center gap-1"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>Share to FB</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handlePublishProduct(p)}
                    disabled={isPublishing}
                    className="px-3 py-1.5 rounded-lg bg-black hover:bg-gray-800 text-white text-[11px] font-bold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className={`w-3 h-3 ${isPublishing ? 'animate-pulse' : ''}`} />
                    <span>{isPublishing ? 'Posting...' : 'Auto-Post'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
