import React, { useState, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import { formatBDT } from '../../utils/formatters';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Check,
  X,
  Upload,
  Image as ImageIcon,
  Power,
  Sparkles,
  AlertCircle,
  Tag,
  Layers,
  ArrowUpDown,
  Copy,
  CheckCheck,
  Wand2,
  RefreshCw,
  Zap,
  CheckCircle2,
  ChevronRight,
  Share2,
} from 'lucide-react';

export const AdminProducts: React.FC = () => {
  const { products, categories, settings, addProduct, updateProduct, deleteProduct, addCategory, showToast } = useStore();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Add Category inline modal state
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCatNameEn, setNewCatNameEn] = useState('');
  const [newCatNameBn, setNewCatNameBn] = useState('');
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  // Delete Product Confirmation Modal state
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeletingProduct, setIsDeletingProduct] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleRequestDelete = (p: Product) => {
    setProductToDelete(p);
    setDeleteError('');
  };

  const handleCloseDeleteModal = () => {
    if (isDeletingProduct) return;
    setProductToDelete(null);
    setDeleteError('');
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    setIsDeletingProduct(true);
    setDeleteError('');
    try {
      await deleteProduct(productToDelete.id);
      setProductToDelete(null);
    } catch (err: any) {
      console.error('Failed to delete product:', err);
      setDeleteError(err?.message || 'পণ্যটি ডেটাবেজ থেকে মুছতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setIsDeletingProduct(false);
    }
  };

  // Form states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [brand, setBrand] = useState("Ibraat's Collection");
  const [category, setCategory] = useState('Dress');
  const [regularPrice, setRegularPrice] = useState<number | ''>(3200);
  const [salePrice, setSalePrice] = useState<number | ''>(2650);
  const [stockQuantity, setStockQuantity] = useState<number | ''>(20);
  const [sku, setSku] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [sizesText, setSizesText] = useState('Free Size');
  const [colorsText, setColorsText] = useState('Red, Maroon');
  const [weight, setWeight] = useState('500g');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [featured, setFeatured] = useState(false);
  const [newArrival, setNewArrival] = useState(true);
  const [autoPublishFacebook, setAutoPublishFacebook] = useState(true);

  // AI Product Copywriter & Visual Assistant State
  const [aiCopy, setAiCopy] = useState<{
    titleEn: string;
    titleBn: string;
    subtitle?: string;
    description: string;
    category: string;
    suggestedPrice?: number;
    suggestedSalePrice?: number;
    suggestedColors?: string[];
    suggestedSizes?: string[];
    tags?: string[];
    keyHighlights?: string[];
  } | null>(null);
  const [isGeneratingAiCopy, setIsGeneratingAiCopy] = useState(false);
  const [aiCopyError, setAiCopyError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [modalActiveTab, setModalActiveTab] = useState<'form' | 'ai'>('form');
  const [aiTone, setAiTone] = useState<'royal' | 'modern' | 'short'>('royal');
  const [selectedAiImageIndex, setSelectedAiImageIndex] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Copy text to clipboard with feedback
  const copyToClipboard = async (text: string, fieldId: string) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedField(fieldId);
      showToast('কপি করা হয়েছে! (Copied to clipboard)', 'success');
      setTimeout(() => setCopiedField(null), 2500);
    } catch {
      showToast('কপি করতে সমস্যা হয়েছে', 'warning');
    }
  };

  // Generate AI copy from image
  const generateAiCopy = async (imageSrc?: string) => {
    const targetImage = imageSrc || images[selectedAiImageIndex] || images[0];
    if (!targetImage) {
      showToast('অনুগ্রহ করে আগে একটি পণ্যের ছবি আপলোড করুন', 'warning');
      return;
    }

    setIsGeneratingAiCopy(true);
    setAiCopyError(null);

    try {
      const res = await fetch('/api/admin/ai/generate-product-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: targetImage,
          categoryHint: category,
          existingTitle: name,
          tone: aiTone,
        }),
      });

      const json = await res.json();
      if (json.success && json.data) {
        setAiCopy(json.data);
        showToast('✨ এআই পণ্যের টাইটেল ও ডেসক্রিপশন তৈরি করেছে!', 'success');
      } else {
        setAiCopyError(json.error || 'Failed to generate product copy');
      }
    } catch (err: any) {
      console.error('AI copy error:', err);
      setAiCopyError(err.message || 'Error connecting to AI service');
    } finally {
      setIsGeneratingAiCopy(false);
    }
  };

  // Apply all generated suggestions to form with 1 click
  const applyAllAiSuggestions = (useBengaliTitle = false) => {
    if (!aiCopy) return;

    // Apply Title
    const selectedTitle = useBengaliTitle && aiCopy.titleBn ? aiCopy.titleBn : (aiCopy.titleEn || aiCopy.titleBn);
    if (selectedTitle) setName(selectedTitle);

    // Apply Description
    if (aiCopy.description) setDescription(aiCopy.description);

    // Apply Category
    if (aiCopy.category) {
      const matchedCat = categories.find(
        (c) => c.name.toLowerCase() === aiCopy.category.toLowerCase()
      );
      if (matchedCat) {
        setCategory(matchedCat.name);
      }
    }

    // Apply Colors
    if (aiCopy.suggestedColors && aiCopy.suggestedColors.length > 0) {
      setColorsText(aiCopy.suggestedColors.join(', '));
    }

    // Apply Sizes
    if (aiCopy.suggestedSizes && aiCopy.suggestedSizes.length > 0) {
      setSizesText(aiCopy.suggestedSizes.join(', '));
    }

    // Apply Prices if default
    if (aiCopy.suggestedPrice && (!regularPrice || regularPrice === 3000 || regularPrice === 3200)) {
      setRegularPrice(aiCopy.suggestedPrice);
    }
    if (aiCopy.suggestedSalePrice && (!salePrice || salePrice === 2500 || salePrice === 2650)) {
      setSalePrice(aiCopy.suggestedSalePrice);
    }

    showToast('⚡ এআই এর সব তথ্য ফর্মে সফলভাবে বসানো হয়েছে!', 'success');
  };

  // Handlers for Add New Category modal
  const handleOpenAddCategory = () => {
    setNewCatNameEn('');
    setNewCatNameBn('');
    setShowAddCategoryModal(true);
  };

  const handleCloseAddCategory = () => {
    setShowAddCategoryModal(false);
    setNewCatNameEn('');
    setNewCatNameBn('');
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEn = newCatNameEn.trim();
    if (!cleanEn) {
      showToast('Category Name (English) is required', 'warning');
      return;
    }

    setIsSavingCategory(true);
    try {
      const created = await addCategory({
        name: cleanEn,
        nameBn: newCatNameBn.trim(),
        slug: cleanEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        active: true,
      });

      // Close modal and reset fields
      setShowAddCategoryModal(false);
      setNewCatNameEn('');
      setNewCatNameBn('');

      // Automatically select the newly created category in the active product form
      if (created && created.name) {
        setCategory(created.name);
      } else {
        setCategory(cleanEn);
      }
    } catch (err: any) {
      console.error('Error adding category:', err);
    } finally {
      setIsSavingCategory(false);
    }
  };

  // Quick preset images for fast demo testing
  const PRESET_IMAGES = [
    { label: 'Pakistani Suit', url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80' },
    { label: 'Jamdani Saree', url: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80' },
    { label: 'Bridal Lehenga', url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80' },
    { label: 'Matte Lipstick', url: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=800&q=80' },
    { label: 'Designer Bag', url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80' },
    { label: 'Gold Jewellery', url: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80' },
  ];

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setDescription('');
    setBrand("Ibraat's Collection");
    // Dynamically pick first active category from Firestore
    const firstActive = categories.find((c) => c.active !== false)?.name || categories[0]?.name || '';
    setCategory(firstActive);
    setRegularPrice(3000);
    setSalePrice(2500);
    setStockQuantity(15);
    setSku(`IC-${Math.floor(1000 + Math.random() * 9000)}`);
    setImages(['https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80']);
    setUrlInput('');
    setVideoUrl('');
    setSizesText('Free Size');
    setColorsText('Standard');
    setWeight('500g');
    setStatus('active');
    setFeatured(false);
    setNewArrival(true);
    setAutoPublishFacebook(settings.facebookIntegration?.autoPostOnProductAdd ?? true);
    setAiCopy(null);
    setAiCopyError(null);
    setModalActiveTab('form');
    setSelectedAiImageIndex(0);
    setShowModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setDescription(p.description);
    setBrand(p.brand);
    setCategory(p.category);
    setRegularPrice(p.regularPrice);
    setSalePrice(p.salePrice);
    setStockQuantity(p.stockQuantity);
    setSku(p.sku);
    setImages(p.images && p.images.length > 0 ? [...p.images] : []);
    setUrlInput('');
    setVideoUrl(p.videoUrl || '');
    setSizesText(p.sizes ? p.sizes.join(', ') : '');
    setColorsText(p.colors ? p.colors.join(', ') : '');
    setWeight(p.weight || '500g');
    setStatus(p.status || 'active');
    setFeatured(p.featured);
    setNewArrival(p.newArrival);
    setAutoPublishFacebook(false);
    setAiCopy(null);
    setAiCopyError(null);
    setModalActiveTab('form');
    setSelectedAiImageIndex(0);
    setShowModal(true);
  };

  // Helper to compress local file uploads to compact JPEG data URLs
  const compressImageFile = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (!dataUrl) return resolve('');
        const img = new Image();
        img.onload = () => {
          const maxDim = 900;
          let width = img.width;
          let height = img.height;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
          } else {
            resolve(dataUrl);
          }
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  };

  // Handle local file uploads (read as Data URL)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files) as File[];
    const validFiles = fileList.filter(
      (file: File) => file?.type && typeof file.type.startsWith === 'function' && file.type.startsWith('image/')
    );

    if (validFiles.length === 0) {
      showToast('Please select valid image files (JPG, PNG, WebP)', 'warning');
      e.target.value = '';
      return;
    }

    showToast(`Uploading ${validFiles.length} image(s)...`, 'info');
    const processed: string[] = [];
    for (const file of validFiles) {
      const compressed = await compressImageFile(file);
      if (compressed) {
        processed.push(compressed);
      }
    }

    if (processed.length > 0) {
      setImages((prev) => [...prev, ...processed]);
      showToast(`${processed.length} image(s) attached and optimized`, 'success');
      // Automatically trigger AI copywriter as requested by user!
      generateAiCopy(processed[0]);
    }
    // Clear input
    e.target.value = '';
  };

  const handleAddUrlImage = () => {
    if (!urlInput.trim()) return;
    const addedUrl = urlInput.trim();
    setImages((prev) => [...prev, addedUrl]);
    setUrlInput('');
    showToast('Image URL added', 'success');
    // Automatically trigger AI copywriter for URL image
    generateAiCopy(addedUrl);
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleToggleStatus = async (p: Product) => {
    const newStatus = p.status === 'active' ? 'inactive' : 'active';
    try {
      await updateProduct(p.id, { status: newStatus });
      showToast(`Product is now ${newStatus === 'active' ? 'Active in store' : 'Disabled (Hidden)'}`, 'success');
    } catch {
      showToast('Failed to update product status', 'error');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Product name is required', 'warning');
      return;
    }

    const reg = Number(regularPrice) || 0;
    const sale = Number(salePrice) || reg;
    const stock = Number(stockQuantity) || 0;

    const sizes = sizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const colors = colorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const discountPercentage =
      reg > sale ? Math.round(((reg - sale) / reg) * 100) : 0;

    const finalImages =
      images.length > 0
        ? images
        : ['https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80'];

    const productPayload = {
      name: name.trim(),
      description: description.trim(),
      brand: brand.trim(),
      category,
      regularPrice: reg,
      salePrice: sale,
      stockQuantity: stock,
      sku: sku.trim() || `IC-${Math.floor(1000 + Math.random() * 9000)}`,
      images: finalImages,
      ...(videoUrl.trim() ? { videoUrl: videoUrl.trim() } : { videoUrl: '' }),
      sizes: sizes.length > 0 ? sizes : ['Free Size'],
      colors: colors.length > 0 ? colors : ['Standard'],
      weight: weight.trim(),
      status,
      featured,
      newArrival,
      discountPercentage,
    };

    setIsSubmitting(true);
    try {
      let savedProduct: Product | null = null;
      if (editingProduct) {
        await updateProduct(editingProduct.id, productPayload);
        savedProduct = { ...editingProduct, ...productPayload };
        showToast('Product updated successfully in Firestore!', 'success');
      } else {
        savedProduct = (await addProduct(productPayload)) || null;
        showToast('New product published immediately to customer store!', 'success');
      }

      if (autoPublishFacebook && savedProduct && productPayload.status === 'active') {
        const effectiveOrigin =
          settings.facebookIntegration?.publicStoreUrl?.trim() || window.location.origin;
        fetch('/api/facebook/publish-product', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productId: savedProduct.id,
            product: savedProduct,
            origin: effectiveOrigin,
          }),
        })
          .then((r) => r.json())
          .then((fbData) => {
            if (fbData?.postId && savedProduct) {
              updateProduct(savedProduct.id, {
                facebookPostId: fbData.postId,
                facebookPermalink: fbData.permalink || undefined,
                facebookSyncedAt: new Date().toISOString(),
              }).catch(console.warn);
            }
            if (fbData?.success) {
              showToast(
                fbData.message || 'পণ্যটি ফেসবুক লাইভ ক্যাটালগে যুক্ত হয়েছে!',
                'success'
              );
            } else if (fbData?.error) {
              showToast(
                `লাইভ শোকেসে যুক্ত হয়েছে, তবে ফেসবুক পেজে অটো-পোস্ট হয়নি: ${fbData.error}`,
                'warning'
              );
            }
          })
          .catch(console.warn);
      }

      setShowModal(false);
    } catch (err: any) {
      showToast(err.message || 'Error saving product', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (p?.name || '').toLowerCase().includes(q) ||
      (p?.sku || '').toLowerCase().includes(q) ||
      (p?.category || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
              Products Catalog ({products.length})
            </h1>
            <span className="bg-black text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
              Live Firestore Sync
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Create, update stock, edit pricing, and toggle store visibility in real-time
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 px-5 py-2.5 bg-black hover:bg-gray-800 active:scale-95 text-white text-xs font-bold rounded-full shadow-sm transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Search & Filter bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="Search by title, category, or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-gray-50 text-xs rounded-full pl-9 pr-4 py-2.5 border border-gray-200 focus:outline-none focus:border-black"
          />
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Status and Category Filter Pills */}
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <div className="flex items-center bg-gray-100 p-0.5 rounded-full text-xs shrink-0">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                statusFilter === 'all' ? 'bg-white text-black shadow-xs' : 'text-gray-600'
              }`}
            >
              All ({products.length})
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                statusFilter === 'active' ? 'bg-emerald-500 text-white shadow-xs' : 'text-gray-600'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setStatusFilter('inactive')}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                statusFilter === 'inactive' ? 'bg-gray-800 text-white shadow-xs' : 'text-gray-600'
              }`}
            >
              Disabled
            </button>
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-gray-50 text-xs rounded-full px-3 py-1.5 border border-gray-200 focus:outline-none focus:border-black shrink-0 font-medium"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Desktop & Tablet Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 text-[11px] bg-gray-50/50">
                <th className="py-3 px-4 font-medium">Product</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Regular Price</th>
                <th className="py-3 px-4 font-medium">Discount Price</th>
                <th className="py-3 px-4 font-medium">Stock</th>
                <th className="py-3 px-4 font-medium">Store Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredProducts.map((p) => {
                const discount =
                  p.regularPrice > p.salePrice
                    ? Math.round(((p.regularPrice - p.salePrice) / p.regularPrice) * 100)
                    : 0;

                return (
                  <tr key={p.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={p.images?.[0] || (p as any).image || SAFE_FALLBACK_IMAGE}
                          alt=""
                          className="w-11 h-14 rounded-lg object-cover bg-gray-100 shrink-0 border border-gray-100"
                        />
                        <div>
                          <p className="font-semibold text-gray-900 line-clamp-1 max-w-[220px]">
                            {p.name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-gray-400 font-mono">SKU: {p.sku}</span>
                            {p.sizes?.length > 0 && (
                              <span className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.2 rounded">
                                {p.sizes.slice(0, 2).join(', ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-600 font-medium">{p.category}</td>
                    <td className="py-3 px-4 text-gray-400 line-through">{formatBDT(p.regularPrice)}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900">{formatBDT(p.salePrice)}</div>
                      {discount > 0 && (
                        <span className="text-[10px] text-pink-600 font-bold bg-pink-50 px-1.5 py-0.2 rounded">
                          -{discount}%
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-bold inline-flex items-center gap-1 ${
                          p.stockQuantity === 0
                            ? 'text-red-600'
                            : p.stockQuantity <= 5
                            ? 'text-amber-600'
                            : 'text-emerald-700'
                        }`}
                      >
                        {p.stockQuantity === 0 ? 'Out of Stock' : `${p.stockQuantity} pcs`}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleStatus(p)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                          p.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                        title="Click to toggle active / disabled status"
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            p.status === 'active' ? 'bg-emerald-500' : 'bg-gray-400'
                          }`}
                        />
                        <span>{p.status === 'active' ? 'Active' : 'Disabled'}</span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <a
                          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                            `${window.location.origin}/?product=${encodeURIComponent(p.id)}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                          title="Share product with live link to Facebook Page"
                        >
                          <Share2 className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => openEditModal(p)}
                          className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 hover:text-black transition-colors"
                          title="Edit Product"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleRequestDelete(p)}
                          className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors cursor-pointer"
                          title="Delete Product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Product Cards (Mobile-first Daraz style) */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filteredProducts.map((p) => {
          const discount =
            p.regularPrice > p.salePrice
              ? Math.round(((p.regularPrice - p.salePrice) / p.regularPrice) * 100)
              : 0;

          return (
            <div
              key={p.id}
              className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-xs flex items-center gap-3.5"
            >
              <SafeImage
                src={p.images?.[0] || (p as any).image || SAFE_FALLBACK_IMAGE}
                alt=""
                className="w-16 h-20 rounded-xl object-cover bg-gray-100 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                    {p.category}
                  </span>
                  <button
                    onClick={() => handleToggleStatus(p)}
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      p.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {p.status === 'active' ? 'Active' : 'Disabled'}
                  </button>
                </div>
                <h4 className="font-bold text-xs text-gray-900 truncate mt-0.5">{p.name}</h4>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="font-extrabold text-sm text-gray-900">{formatBDT(p.salePrice)}</span>
                  {discount > 0 && (
                    <span className="text-[10px] text-gray-400 line-through">
                      {formatBDT(p.regularPrice)}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-50 text-[11px]">
                  <span className="text-gray-500">
                    Stock: <strong className="text-gray-900">{p.stockQuantity} pcs</strong>
                  </span>
                  <div className="flex items-center gap-1">
                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                        `${window.location.origin}/?product=${encodeURIComponent(p.id)}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                      title="Share on Facebook"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </a>
                    <button
                      onClick={() => openEditModal(p)}
                      className="p-1.5 rounded-lg bg-gray-50 text-gray-700 hover:bg-gray-100"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleRequestDelete(p)}
                      className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                      title="Delete Product"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Product Modal with AI Copilot Side Panel */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-6xl w-full shadow-2xl flex flex-col max-h-[95vh] overflow-hidden border border-gray-100">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-5 sm:px-7 py-3.5 bg-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-600 to-amber-500 flex items-center justify-center text-white shadow-xs">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-black text-base sm:text-lg text-gray-900">
                      {editingProduct ? 'Edit Product' : 'Add New Product to Store'}
                    </h3>
                    <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                      <Wand2 className="w-3 h-3 text-purple-600" />
                      <span>AI Copilot Active</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500">
                    ছবি আপলোড করার সাথে সাথে এআই পাশে টাইটেল ও ডেসক্রিপশন তৈরি করে দিবে
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-full text-gray-400 hover:text-black hover:bg-gray-100 transition-colors"
                title="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Tab Toggle (< lg screens) */}
            <div className="flex lg:hidden border-b border-gray-100 bg-gray-50/90 p-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setModalActiveTab('form')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                  modalActiveTab === 'form'
                    ? 'bg-white text-black shadow-xs'
                    : 'text-gray-500 hover:text-black'
                }`}
              >
                <span>📝 পণ্য তথ্য ফর্ম</span>
              </button>
              <button
                type="button"
                onClick={() => setModalActiveTab('ai')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                  modalActiveTab === 'ai'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-xs'
                    : 'text-purple-700 hover:text-purple-900 bg-purple-50/80'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  ✨ এআই সহকারী{' '}
                  {isGeneratingAiCopy ? '(বিশ্লেষণ চলছে...)' : aiCopy ? '● রেডি' : ''}
                </span>
              </button>
            </div>

            {/* Modal Body: 2 Columns on Desktop */}
            <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto">
              {/* Left Column: Product Input Form */}
              <div
                className={`lg:col-span-7 p-5 sm:p-7 space-y-4 overflow-y-auto ${
                  modalActiveTab === 'form' ? 'block' : 'hidden lg:block'
                }`}
              >
                {/* AI Notification Alert Banner if copy is ready */}
                {aiCopy && (
                  <div className="p-3.5 bg-gradient-to-r from-purple-50 via-pink-50 to-amber-50 rounded-2xl border border-purple-200/80 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 truncate">
                          ✨ এআই এই ছবির জন্য বিবরণ ও টাইটেল তৈরি করেছে!
                        </p>
                        <p className="text-[11px] text-gray-600 truncate">
                          ডান পাশের প্যানেল থেকে কপি করুন অথবা এক ক্লিকে ফর্মে বসান।
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => applyAllAiSuggestions(false)}
                        className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 shadow-xs transition-colors"
                      >
                        <Zap className="w-3 h-3" />
                        <span>এক ক্লিকে বসান</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalActiveTab('ai')}
                        className="lg:hidden px-2 py-1.5 bg-white text-purple-700 border border-purple-200 rounded-lg font-bold text-[11px]"
                      >
                        দেখুন
                      </button>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
                  {/* Image Upload & Management Section */}
                  <div className="space-y-2.5 p-3.5 bg-gray-50/80 rounded-2xl border border-gray-100">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-gray-800 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-black" />
                        <span>Product Images ({images.length})</span>
                      </label>
                      <div className="flex items-center gap-2">
                        {images.length > 0 && (
                          <button
                            type="button"
                            onClick={() => generateAiCopy(images[selectedAiImageIndex] || images[0])}
                            disabled={isGeneratingAiCopy}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-100 hover:bg-purple-200 text-purple-800 transition-colors cursor-pointer"
                            title="Re-run AI copywriter on this image"
                          >
                            <Sparkles className={`w-3 h-3 ${isGeneratingAiCopy ? 'animate-spin' : ''}`} />
                            <span>{isGeneratingAiCopy ? 'AI বিশ্লেষণ হচ্ছে...' : '✨ এআই দিয়ে লিখুন'}</span>
                          </button>
                        )}
                        <span className="text-[10px] text-gray-500">Upload or URL</span>
                      </div>
                    </div>

                    {/* Upload Buttons */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        accept="image/*"
                        multiple
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-1.5 px-3 py-2 bg-black hover:bg-gray-800 text-white rounded-xl text-xs font-bold transition-transform active:scale-95 shadow-xs"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload from Device</span>
                      </button>

                      <div className="flex-1 flex gap-1 min-w-[200px]">
                        <input
                          type="url"
                          placeholder="Paste Image URL..."
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          className="flex-1 bg-white text-xs px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-medium"
                        />
                        <button
                          type="button"
                          onClick={handleAddUrlImage}
                          className="px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl font-bold transition-colors"
                        >
                          Add
                        </button>
                      </div>
                    </div>

                    {/* Quick Presets with Auto-AI Hook */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pt-1 text-[10px]">
                      <span className="text-gray-400 font-medium shrink-0">Quick Presets:</span>
                      {PRESET_IMAGES.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setImages((prev) => [...prev, preset.url]);
                            generateAiCopy(preset.url);
                          }}
                          className="bg-white hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200 text-gray-700 px-2 py-0.5 rounded-lg border border-gray-200 shrink-0 transition-colors"
                          title="Click to add image and auto-generate title & description with AI"
                        >
                          +{preset.label}
                        </button>
                      ))}
                    </div>

                    {/* Uploaded Images Thumbnails */}
                    {images.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex gap-2 overflow-x-auto pb-1">
                          {images.map((img, idx) => (
                            <div
                              key={idx}
                              onClick={() => {
                                setSelectedAiImageIndex(idx);
                                generateAiCopy(img);
                              }}
                              className={`relative w-16 h-20 rounded-xl overflow-hidden border-2 shrink-0 group bg-gray-100 cursor-pointer transition-all ${
                                selectedAiImageIndex === idx
                                  ? 'border-purple-600 shadow-md ring-2 ring-purple-200'
                                  : 'border-gray-200 hover:border-gray-400'
                              }`}
                              title="Click to analyze this image with AI"
                            >
                              <SafeImage src={img || SAFE_FALLBACK_IMAGE} alt="" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeImage(idx);
                                }}
                                className="absolute top-1 right-1 p-1 bg-black/70 hover:bg-red-600 text-white rounded-full transition-colors"
                                title="Remove image"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                              {selectedAiImageIndex === idx && (
                                <span className="absolute top-1 left-1 w-2.5 h-2.5 bg-purple-500 rounded-full border border-white" />
                              )}
                              {idx === 0 && (
                                <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[8px] text-white text-center py-0.5 font-bold">
                                  Cover
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                        <p className="text-[10px] text-gray-400">
                          টিপস: যেকোনো ছবিতে ক্লিক করলে এআই সেই ছবি অনুযায়ী নতুন ডেসক্রিপশন তৈরি করবে।
                        </p>
                      </div>
                    )}

                    {/* Optional Product Video URL for Live Feed & Facebook Page Video */}
                    <div className="pt-2 border-t border-gray-200/80 space-y-1">
                      <label className="font-bold text-gray-700 block text-[11px]">
                        Product Video Link (Optional — দারাজ লাইভ ও ফেসবুকে ভিডিও আকারে চলবে)
                      </label>
                      <input
                        type="url"
                        placeholder="https://...mp4 (ভিডিও না দিলে ছবিই স্লাইড হয়ে লাইভে দেখাবে)"
                        value={videoUrl}
                        onChange={(e) => setVideoUrl(e.target.value)}
                        className="w-full bg-white text-xs px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-medium"
                      />
                    </div>
                  </div>

                  {/* Form fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-bold text-gray-700 block">Product Name *</label>
                        {aiCopy && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setName(aiCopy.titleEn)}
                              className="text-[10px] text-purple-700 hover:text-purple-900 font-bold bg-purple-50 px-2 py-0.5 rounded border border-purple-200"
                              title="Apply English AI Title"
                            >
                              Use English Title
                            </button>
                            <button
                              type="button"
                              onClick={() => setName(aiCopy.titleBn)}
                              className="text-[10px] text-pink-700 hover:text-pink-900 font-bold bg-pink-50 px-2 py-0.5 rounded border border-pink-200"
                              title="Apply Bengali AI Title"
                            >
                              বাংলা নাম বসান
                            </button>
                          </div>
                        )}
                      </div>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Designer Jamdani Silk Saree"
                        className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-medium"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-bold text-gray-700 block">Category *</label>
                        {aiCopy && aiCopy.category && (
                          <button
                            type="button"
                            onClick={() => {
                              const match = categories.find(
                                (c) => c.name.toLowerCase() === aiCopy.category.toLowerCase()
                              );
                              if (match) setCategory(match.name);
                            }}
                            className="text-[10px] text-purple-700 font-bold hover:underline"
                          >
                            Suggested: {aiCopy.category}
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          id="product-category-dropdown"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          required
                          className="flex-1 bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-medium text-xs sm:text-sm"
                        >
                          {categories.length === 0 ? (
                            <option value="">No categories available</option>
                          ) : (
                            categories.map((c) => (
                              <option
                                key={c.id}
                                value={c.name}
                                disabled={c.active === false && (!editingProduct || editingProduct.category !== c.name)}
                              >
                                {c.name} {c.nameBn ? `(${c.nameBn})` : ''} {c.active === false ? '• [Inactive]' : ''}
                              </option>
                            ))
                          )}
                        </select>
                        <button
                          type="button"
                          id="btn-add-category-inline"
                          onClick={handleOpenAddCategory}
                          title="Add New Category"
                          className="w-10 h-10 shrink-0 bg-black hover:bg-gray-800 active:scale-95 text-white rounded-xl flex items-center justify-center transition-all shadow-xs cursor-pointer"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                      {categories.find((c) => c.name === category)?.active === false && (
                        <p className="text-[11px] text-amber-600 mt-1">
                          ⚠️ Note: This category is marked as Inactive.
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Brand / Label</label>
                      <input
                        type="text"
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-medium"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Regular Price (৳ BDT) *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={regularPrice}
                        onChange={(e) => setRegularPrice(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-bold"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-gray-700 block mb-1">
                        Discount / Sale Price (৳ BDT) *
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={salePrice}
                        onChange={(e) => setSalePrice(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-bold text-pink-600"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Stock Quantity *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={stockQuantity}
                        onChange={(e) => setStockQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-bold"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-gray-700 block mb-1">SKU Code</label>
                      <input
                        type="text"
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        placeholder="e.g. IC-7821"
                        className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-mono"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-bold text-gray-700 block">Product Description *</label>
                        {aiCopy && aiCopy.description && (
                          <button
                            type="button"
                            onClick={() => setDescription(aiCopy.description)}
                            className="text-[10px] text-purple-700 hover:text-purple-900 font-bold bg-purple-50 px-2 py-0.5 rounded border border-purple-200"
                          >
                            ✨ Use AI Description
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe material, embroidery, design, weave, and care instructions..."
                        className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black leading-relaxed font-normal"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-bold text-gray-700 block">Sizes (comma separated)</label>
                        {aiCopy && aiCopy.suggestedSizes && aiCopy.suggestedSizes.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSizesText(aiCopy.suggestedSizes!.join(', '))}
                            className="text-[10px] text-purple-700 font-bold hover:underline"
                          >
                            Use AI Sizes
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={sizesText}
                        onChange={(e) => setSizesText(e.target.value)}
                        placeholder="S, M, L, XL or Free Size"
                        className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-bold text-gray-700 block">Colors (comma separated)</label>
                        {aiCopy && aiCopy.suggestedColors && aiCopy.suggestedColors.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setColorsText(aiCopy.suggestedColors!.join(', '))}
                            className="text-[10px] text-purple-700 font-bold hover:underline"
                          >
                            Use AI Colors
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={colorsText}
                        onChange={(e) => setColorsText(e.target.value)}
                        placeholder="Red, Maroon, Black, Gold"
                        className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Store Visibility Status</label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as any)}
                        className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-bold"
                      >
                        <option value="active">Active (Visible in Customer Store)</option>
                        <option value="inactive">Disabled (Hidden from Store)</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Weight / Volume</label>
                      <input
                        type="text"
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                        placeholder="e.g. 500g, 50ml"
                        className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
                      />
                    </div>

                    <div className="sm:col-span-2 flex flex-wrap items-center gap-5 pt-2">
                      <label className="flex items-center gap-2 cursor-pointer font-bold">
                        <input
                          type="checkbox"
                          checked={featured}
                          onChange={(e) => setFeatured(e.target.checked)}
                          className="rounded border-gray-300 text-black focus:ring-black"
                        />
                        <span>Show in Featured Showcase</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer font-bold">
                        <input
                          type="checkbox"
                          checked={newArrival}
                          onChange={(e) => setNewArrival(e.target.checked)}
                          className="rounded border-gray-300 text-black focus:ring-black"
                        />
                        <span>Tag as New Arrival</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer font-bold text-blue-700 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-200">
                        <input
                          type="checkbox"
                          checked={autoPublishFacebook}
                          onChange={(e) => setAutoPublishFacebook(e.target.checked)}
                          className="rounded border-blue-300 text-blue-600 focus:ring-blue-500"
                        />
                        <Share2 className="w-3.5 h-3.5" />
                        <span>ফেসবুক পেজ ও লাইভ ক্যাটালগে সাথে সাথে পাঠান</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="px-4 py-2 bg-gray-100 text-gray-700 rounded-full font-bold hover:bg-gray-200 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-6 py-2 bg-black hover:bg-gray-800 text-white rounded-full font-bold disabled:opacity-50 flex items-center gap-2 shadow-xs transition-transform active:scale-95"
                    >
                      {isSubmitting && <Sparkles className="w-3.5 h-3.5 animate-spin" />}
                      <span>{editingProduct ? 'Save Changes' : 'Publish Product'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Column: AI Product Copilot & Copywriter Panel */}
              <div
                className={`lg:col-span-5 p-5 sm:p-6 bg-gradient-to-b from-purple-50/70 via-pink-50/30 to-white border-t lg:border-t-0 lg:border-l border-purple-100 overflow-y-auto space-y-4 ${
                  modalActiveTab === 'ai' ? 'block' : 'hidden lg:block'
                }`}
              >
                {/* AI Assistant Banner */}
                <div className="bg-white/90 backdrop-blur-xs p-4 rounded-2xl border border-purple-100 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-xl bg-gradient-to-tr from-purple-600 to-pink-600 text-white flex items-center justify-center shadow-xs">
                        <Wand2 className="w-3.5 h-3.5" />
                      </span>
                      <div>
                        <h4 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5">
                          <span>স্মার্ট এআই প্রোডাক্ট কপিরাইটার</span>
                        </h4>
                        <span className="text-[10px] text-gray-500 font-medium">
                          Visual Product Analyzer
                        </span>
                      </div>
                    </div>
                    {images.length > 0 && (
                      <button
                        type="button"
                        onClick={() => generateAiCopy()}
                        disabled={isGeneratingAiCopy}
                        className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg text-[11px] font-bold flex items-center gap-1 border border-purple-200 transition-colors"
                        title="Re-run AI copywriter"
                      >
                        <RefreshCw className={`w-3 h-3 ${isGeneratingAiCopy ? 'animate-spin' : ''}`} />
                        <span>{isGeneratingAiCopy ? 'বিশ্লেষণ হচ্ছে' : 'রি-জেনারেট'}</span>
                      </button>
                    )}
                  </div>

                  {/* Tone selector */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                      রাইটিং টোন (Tone):
                    </span>
                    <div className="flex gap-1 text-[11px]">
                      {(
                        [
                          { key: 'royal', label: '✨ আভিজাত্য (Royal)' },
                          { key: 'modern', label: '🌟 স্মার্ট (Modern)' },
                          { key: 'short', label: '⚡ সংক্ষিপ্ত (Short)' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => {
                            setAiTone(t.key);
                            if (images.length > 0) {
                              generateAiCopy();
                            }
                          }}
                          className={`flex-1 py-1 px-1.5 rounded-lg font-bold border transition-all text-center text-[10px] ${
                            aiTone === t.key
                              ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                              : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-200'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Loading state indicator */}
                {isGeneratingAiCopy && (
                  <div className="p-6 bg-white/95 rounded-2xl border border-purple-200 shadow-md text-center space-y-3 animate-pulse">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-500 to-pink-500 text-white flex items-center justify-center mx-auto shadow-md">
                      <Sparkles className="w-6 h-6 animate-spin" />
                    </div>
                    <div>
                      <h5 className="font-extrabold text-sm text-gray-900">
                        ✨ এআই ছবিটি স্ক্যান করছে...
                      </h5>
                      <p className="text-[11px] text-gray-500 mt-1">
                        পোশাকের ডিজাইন, কালার, ফেব্রিক বিশ্লেষণ করে আকর্ষণীয় টাইটেল ও বিবরণ প্রস্তুত করা হচ্ছে।
                      </p>
                    </div>
                  </div>
                )}

                {/* Error notice if any */}
                {aiCopyError && !isGeneratingAiCopy && (
                  <div className="p-3 bg-red-50 text-red-700 rounded-xl border border-red-200 text-xs flex items-center justify-between">
                    <span>{aiCopyError}</span>
                    <button
                      type="button"
                      onClick={() => generateAiCopy()}
                      className="text-xs font-bold underline shrink-0 ml-2"
                    >
                      আবার চেষ্টা করুন
                    </button>
                  </div>
                )}

                {/* Main AI Generated Content display */}
                {aiCopy && !isGeneratingAiCopy && (
                  <div className="space-y-3.5">
                    {/* Master Action: Apply All */}
                    <div className="bg-gradient-to-r from-gray-950 via-gray-900 to-black p-3.5 rounded-2xl text-white shadow-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-purple-300 font-bold flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5 text-amber-400" />
                          <span>AI Auto-Filler</span>
                        </span>
                        <span className="text-[9px] bg-purple-500/20 text-purple-300 border border-purple-400/30 px-2 py-0.5 rounded-full font-bold">
                          1-Click Autofill
                        </span>
                      </div>
                      <p className="text-xs text-gray-300">
                        টাইটেল, ডেসক্রিপশন, ক্যাটাগরি, সাইজ এবং কালার একসাথে ফর্মে বসাতে চান?
                      </p>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => applyAllAiSuggestions(false)}
                          className="flex-1 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>ফর্মে সব বসিয়ে দিন</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => applyAllAiSuggestions(true)}
                          className="py-2 px-3 bg-gray-800 hover:bg-gray-700 text-purple-200 rounded-xl font-bold text-xs flex items-center justify-center gap-1 border border-gray-700 transition-colors"
                          title="Apply all fields with Bengali title"
                        >
                          <span>বাংলা টাইটেল সহ</span>
                        </button>
                      </div>
                    </div>

                    {/* 1. English Product Title */}
                    <div className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                          Product Title (English)
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(aiCopy.titleEn, 'titleEn')}
                            className="p-1 rounded-md text-gray-500 hover:text-black hover:bg-gray-100 transition-colors"
                            title="Copy English Title"
                          >
                            {copiedField === 'titleEn' ? (
                              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setName(aiCopy.titleEn);
                              showToast('English Title applied to form', 'success');
                            }}
                            className="px-2 py-0.5 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-bold transition-colors"
                          >
                            👉 ফর্মে দিন
                          </button>
                        </div>
                      </div>
                      <p className="font-bold text-gray-900 text-xs sm:text-sm select-all">
                        {aiCopy.titleEn}
                      </p>
                    </div>

                    {/* 2. Bengali Product Title */}
                    <div className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                          পণ্যর বাংলা নাম (Bengali Title)
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(aiCopy.titleBn, 'titleBn')}
                            className="p-1 rounded-md text-gray-500 hover:text-black hover:bg-gray-100 transition-colors"
                            title="Copy Bengali Title"
                          >
                            {copiedField === 'titleBn' ? (
                              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setName(aiCopy.titleBn);
                              showToast('বাংলা নাম ফর্মে যোগ করা হয়েছে', 'success');
                            }}
                            className="px-2 py-0.5 rounded-md bg-pink-50 hover:bg-pink-100 text-pink-700 text-[10px] font-bold transition-colors"
                          >
                            👉 ফর্মে দিন
                          </button>
                        </div>
                      </div>
                      <p className="font-bold text-gray-900 text-xs sm:text-sm select-all">
                        {aiCopy.titleBn}
                      </p>
                    </div>

                    {/* 3. Subtitle / One-Line Hook */}
                    {aiCopy.subtitle && (
                      <div className="bg-purple-50/50 p-3 rounded-2xl border border-purple-100 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider">
                            আকর্ষণীয় ট্যাগলাইন (Subtitle)
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(aiCopy.subtitle!, 'subtitle')}
                            className="text-gray-400 hover:text-purple-700"
                            title="Copy subtitle"
                          >
                            {copiedField === 'subtitle' ? (
                              <CheckCheck className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                        <p className="text-gray-700 text-xs italic select-all">"{aiCopy.subtitle}"</p>
                      </div>
                    )}

                    {/* 4. Full Product Description */}
                    <div className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                          বিস্তারিত বিবরণী (Description)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(aiCopy.description, 'description')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] font-bold transition-colors"
                            title="Copy full description"
                          >
                            {copiedField === 'description' ? (
                              <>
                                <CheckCheck className="w-3 h-3 text-emerald-600" />
                                <span>কপি হয়েছে</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>কপি করুন</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDescription(aiCopy.description);
                              showToast('বিবরণ ফর্মে সফলভাবে বসানো হয়েছে', 'success');
                            }}
                            className="px-2 py-1 rounded-md bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-bold transition-colors"
                          >
                            👉 ফর্মে বসান
                          </button>
                        </div>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-xl max-h-52 overflow-y-auto text-xs text-gray-800 whitespace-pre-line leading-relaxed border border-gray-200/60 select-all font-normal">
                        {aiCopy.description}
                      </div>
                    </div>

                    {/* 5. Detected Category, Colors & Sizes */}
                    <div className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-xs space-y-2.5 text-xs">
                      <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block">
                        শনাক্তকৃত বৈশিষ্ট্যসমূহ (Attributes)
                      </span>

                      {/* Category */}
                      <div className="flex items-center justify-between py-1 border-b border-gray-50">
                        <span className="text-gray-500 text-[11px]">ক্যাটাগরি:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded-md text-[11px]">
                            {aiCopy.category}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const match = categories.find(
                                (c) => c.name.toLowerCase() === aiCopy.category.toLowerCase()
                              );
                              if (match) {
                                setCategory(match.name);
                                showToast(`ক্যাটাগরি '${match.name}' সিলেক্ট করা হয়েছে`, 'success');
                              }
                            }}
                            className="text-[10px] text-purple-700 font-bold hover:underline"
                          >
                            সিলেক্ট
                          </button>
                        </div>
                      </div>

                      {/* Colors */}
                      {aiCopy.suggestedColors && aiCopy.suggestedColors.length > 0 && (
                        <div className="flex items-center justify-between py-1 border-b border-gray-50">
                          <span className="text-gray-500 text-[11px]">কালার:</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-gray-800 text-[11px]">
                              {aiCopy.suggestedColors.join(', ')}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setColorsText(aiCopy.suggestedColors!.join(', '));
                                showToast('কালার ফর্মে বসানো হয়েছে', 'success');
                              }}
                              className="text-[10px] text-purple-700 font-bold hover:underline"
                            >
                              ফর্মে দিন
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Sizes */}
                      {aiCopy.suggestedSizes && aiCopy.suggestedSizes.length > 0 && (
                        <div className="flex items-center justify-between py-1">
                          <span className="text-gray-500 text-[11px]">সাইজ:</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-gray-800 text-[11px]">
                              {aiCopy.suggestedSizes.join(', ')}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setSizesText(aiCopy.suggestedSizes!.join(', '));
                                showToast('সাইজ ফর্মে বসানো হয়েছে', 'success');
                              }}
                              className="text-[10px] text-purple-700 font-bold hover:underline"
                            >
                              ফর্মে দিন
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 6. Key Highlights */}
                    {aiCopy.keyHighlights && aiCopy.keyHighlights.length > 0 && (
                      <div className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                            প্রধান আকর্ষণসমূহ (Key Highlights)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard(aiCopy.keyHighlights!.map((h) => `• ${h}`).join('\n'), 'highlights')
                            }
                            className="text-[10px] text-gray-500 hover:text-black font-bold flex items-center gap-1"
                          >
                            {copiedField === 'highlights' ? (
                              <CheckCheck className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>কপি করুন</span>
                          </button>
                        </div>
                        <ul className="space-y-1 text-[11px] text-gray-700">
                          {aiCopy.keyHighlights.map((hl, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-purple-600 font-bold mt-0.5">•</span>
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Empty State when no copy is generated yet */}
                {!aiCopy && !isGeneratingAiCopy && (
                  <div className="p-6 bg-white/80 rounded-2xl border border-dashed border-purple-200 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <h5 className="font-extrabold text-sm text-gray-900">
                        পণ্যের ছবি যুক্ত করুন
                      </h5>
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                        বাম পাশের ফর্মে ছবি আপলোড দেওয়ার সাথে সাথে এআই অটোমেটিক সেই পণ্যের আকর্ষণীয় টাইটেল ও বিবরণ লিখে এখানে প্রদর্শন করবে।
                      </p>
                    </div>
                    {images.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => generateAiCopy()}
                        className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 mx-auto transition-transform active:scale-95"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>✨ এই ছবি দিয়ে এআই সাজেশন তৈরি করুন</span>
                      </button>
                    ) : (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-4 py-2 bg-black hover:bg-gray-800 text-white rounded-xl text-xs font-bold shadow-xs inline-flex items-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>ডিভাইস থেকে ছবি আপলোড করুন</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add New Category Modal */}
      {showAddCategoryModal && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
          id="modal-add-new-category"
        >
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-sm w-full shadow-2xl space-y-4 border border-gray-100 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-black text-white rounded-lg">
                  <Plus className="w-4 h-4" />
                </span>
                <h3 className="font-black text-base text-gray-900">Add New Category</h3>
              </div>
              <button
                type="button"
                onClick={handleCloseAddCategory}
                className="p-1 rounded-full text-gray-400 hover:text-black hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
              {/* Category Name (English) - required */}
              <div>
                <label className="font-bold text-gray-700 block mb-1">
                  Category Name (English) <span className="text-red-500">*</span>
                </label>
                <input
                  id="new-category-name-english"
                  type="text"
                  required
                  autoFocus
                  value={newCatNameEn}
                  onChange={(e) => setNewCatNameEn(e.target.value)}
                  placeholder="e.g. Baby Dress, Silk Saree"
                  className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-medium text-xs sm:text-sm"
                />
              </div>

              {/* Category Name (Bangla) - optional */}
              <div>
                <label className="font-bold text-gray-700 block mb-1">
                  Category Name (Bangla) <span className="text-gray-400 font-normal">(Optional)</span>
                </label>
                <input
                  id="new-category-name-bangla"
                  type="text"
                  value={newCatNameBn}
                  onChange={(e) => setNewCatNameBn(e.target.value)}
                  placeholder="e.g. বেবি ড্রেস, সিল্ক শাড়ি"
                  className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-bengali text-xs sm:text-sm"
                />
              </div>

              {/* Modal Action Buttons: Cancel and Save Category */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleCloseAddCategory}
                  disabled={isSavingCategory}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-50 rounded-full font-bold text-gray-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="btn-save-category"
                  disabled={isSavingCategory || !newCatNameEn.trim()}
                  className="px-5 py-2 bg-black text-white font-bold rounded-full hover:bg-gray-800 active:scale-95 shadow-md flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSavingCategory ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Category</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Delete Confirmation Modal */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-gray-100 space-y-5 animate-in zoom-in-95 duration-200"
            role="dialog"
            aria-modal="true"
          >
            {/* Header Icon & Title */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 border border-red-100">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-black text-base sm:text-lg text-gray-900 tracking-tight">
                  পণ্য ডিলিট করার নিশ্চিতকরণ
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Confirm Product Deletion
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseDeleteModal}
                disabled={isDeletingProduct}
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Product Snapshot Card */}
            <div className="p-3.5 bg-gray-50 rounded-2xl border border-gray-100 flex items-center gap-3">
              <SafeImage
                src={productToDelete.images?.[0] || (productToDelete as any).image || SAFE_FALLBACK_IMAGE}
                alt={productToDelete.name}
                className="w-14 h-16 rounded-xl object-cover bg-white shrink-0 border border-gray-200/80"
              />
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                  {productToDelete.category}
                </span>
                <h4 className="font-bold text-xs text-gray-900 truncate mt-0.5">
                  {productToDelete.name}
                </h4>
                <div className="flex items-center gap-2 mt-1 text-[11px]">
                  <span className="font-extrabold text-gray-900">
                    {formatBDT(productToDelete.salePrice)}
                  </span>
                  <span className="text-gray-400">|</span>
                  <span className="font-mono text-gray-500 text-[10px]">
                    SKU: {productToDelete.sku}
                  </span>
                </div>
              </div>
            </div>

            {/* Warning Message */}
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 text-amber-800 text-[11px] leading-relaxed flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                আপনি কি নিশ্চিত যে এই পণ্যটি মুছে ফেলতে চান? ডিলিট করলে এটি Firebase Firestore এবং গ্রাহকের লাইভ স্টোর থেকে স্থায়ীভাবে মুছে যাবে।
              </span>
            </div>

            {/* Error Message if Deletion Failed */}
            {deleteError && (
              <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-red-700 text-xs flex items-start gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span className="font-medium">{deleteError}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleCloseDeleteModal}
                disabled={isDeletingProduct}
                className="px-5 py-2.5 rounded-full border border-gray-200 text-gray-700 hover:bg-gray-100 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
              >
                বাতিল (Cancel)
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeletingProduct}
                className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-60 cursor-pointer"
              >
                {isDeletingProduct ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>মুছে ফেলা হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>হ্যাঁ, ডিলিট করুন</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
