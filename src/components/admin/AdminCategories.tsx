import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { CategoryItem } from '../../types';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Check,
  X,
  Sparkles,
  Layers,
  RefreshCw,
  FolderTree,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
  Power,
  Eye,
  EyeOff,
} from 'lucide-react';

export const AdminCategories: React.FC = () => {
  const {
    categories,
    products,
    addCategory,
    updateCategory,
    deleteCategory,
    toggleCategoryActive,
    seedCategories,
    categoriesLoading,
    categoriesError,
    refetchCategories,
    showToast,
  } = useStore();

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryItem | null>(null);
  const [showSeedModal, setShowSeedModal] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [slug, setSlug] = useState('');
  const [image, setImage] = useState('');
  const [active, setActive] = useState(true);

  // Suggested category imagery for convenience
  const PRESET_IMAGES = [
    { label: 'Saree & Dress', url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80' },
    { label: 'Makeup', url: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80' },
    { label: 'Cosmetics', url: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=600&q=80' },
    { label: 'Handbags', url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=600&q=80' },
    { label: 'Footwear', url: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=600&q=80' },
    { label: 'Jewellery', url: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=600&q=80' },
    { label: 'Baby Dress', url: 'https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=600&q=80' },
  ];

  const handleOpenAddModal = () => {
    setEditingCategory(null);
    setName('');
    setNameBn('');
    setSlug('');
    setImage(PRESET_IMAGES[0].url);
    setActive(true);
    setShowModal(true);
  };

  const handleOpenEditModal = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setName(cat.name);
    setNameBn(cat.nameBn || '');
    setSlug(cat.slug || '');
    setImage(cat.image || '');
    setActive(cat.active !== undefined ? cat.active : (cat.isActive !== undefined ? cat.isActive : true));
    setShowModal(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingCategory) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Category English Name is required', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const cleanSlug = (slug || name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      if (editingCategory) {
        await updateCategory(editingCategory.id, {
          name: name.trim(),
          nameBn: nameBn.trim(),
          slug: cleanSlug,
          image: image.trim() || SAFE_FALLBACK_IMAGE,
          active,
          isActive: active,
        });
        showToast(`Category "${name}" updated successfully in Firebase Firestore!`, 'success');
      } else {
        await addCategory({
          name: name.trim(),
          nameBn: nameBn.trim(),
          slug: cleanSlug,
          image: image.trim() || SAFE_FALLBACK_IMAGE,
          active,
          isActive: active,
        });
        showToast(`New category "${name}" published to Firebase Firestore!`, 'success');
      }
      setShowModal(false);
    } catch (err: any) {
      showToast(err.message || 'Failed to save category in Firestore', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (cat: CategoryItem) => {
    try {
      const currentActive = cat.active !== undefined ? cat.active : (cat.isActive !== undefined ? cat.isActive : true);
      const nextActive = !currentActive;
      await toggleCategoryActive(cat.id, nextActive);
    } catch (err: any) {
      showToast(err.message || 'Failed to update category status', 'error');
    }
  };

  const handleDeleteClick = (cat: CategoryItem) => {
    const assignedCount = products.filter((p) => {
      const prodCat = (p.category || '').toLowerCase().trim();
      return (
        prodCat === cat.name.toLowerCase().trim() ||
        prodCat === cat.slug?.toLowerCase().trim() ||
        prodCat === cat.id.toLowerCase().trim()
      );
    }).length;

    if (assignedCount > 0) {
      showToast(
        `সতর্কবার্তা: "${cat.name}" ক্যাটাগরির সাথে ${assignedCount}টি পণ্য যুক্ত রয়েছে। আগে পণ্যগুলোর ক্যাটাগরি পরিবর্তন করুন।`,
        'warning'
      );
      return;
    }

    setCategoryToDelete(cat);
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    setIsDeleting(true);
    try {
      await deleteCategory(categoryToDelete.id);
      setCategoryToDelete(null);
    } catch (err: any) {
      // Toast already shown in context
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmSeed = async () => {
    setIsSeeding(true);
    try {
      await seedCategories();
      setShowSeedModal(false);
    } catch (err: any) {
      // Toast already shown in context
    } finally {
      setIsSeeding(false);
    }
  };

  // Helper to check if category is active
  const isCatActive = (cat: CategoryItem): boolean => {
    if (typeof cat.active === 'boolean') return cat.active;
    if (typeof cat.isActive === 'boolean') return cat.isActive;
    return true;
  };

  // Filtered categories
  const filteredCategories = categories.filter((cat) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      cat.name.toLowerCase().includes(q) ||
      (cat.nameBn && cat.nameBn.toLowerCase().includes(q)) ||
      (cat.slug && cat.slug.toLowerCase().includes(q));

    if (!matchesSearch) return false;

    if (filterStatus === 'active') return isCatActive(cat);
    if (filterStatus === 'inactive') return !isCatActive(cat);
    return true;
  });

  const totalCount = categories.length;
  const activeCount = categories.filter(isCatActive).length;
  const inactiveCount = totalCount - activeCount;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-pink-50 text-pink-700 rounded-xl">
              <Layers className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
              Category Management
            </h1>
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Firestore Live Sync</span>
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1 font-bengali">
            এখানে ক্যাটাগরি তৈরি, সম্পাদনা, সক্রিয়/নিষ্ক্রিয় বা মুছে ফেললে কাস্টমার স্টোরফ্রন্টে রিয়েল-টাইমে সঙ্গে সঙ্গে কার্যকর হয়।
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={refetchCategories}
            disabled={categoriesLoading}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors disabled:opacity-50"
            title="Refresh from Firestore"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${categoriesLoading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>

          <button
            onClick={() => setShowSeedModal(true)}
            disabled={isSeeding}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors border border-purple-200 disabled:opacity-50"
            title="Seed default collection if empty"
          >
            <FolderTree className="w-3.5 h-3.5" />
            <span>Seed Defaults</span>
          </button>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-black hover:bg-gray-800 rounded-xl shadow-xs transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs">
          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
            Total Categories
          </span>
          <div className="text-2xl font-black text-gray-900 mt-1">{totalCount}</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs">
          <span className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>Active in Store</span>
          </span>
          <div className="text-2xl font-black text-emerald-700 mt-1">{activeCount}</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs">
          <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1">
            <EyeOff className="w-3 h-3" />
            <span>Inactive (Hidden)</span>
          </span>
          <div className="text-2xl font-black text-gray-700 mt-1">{inactiveCount}</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs">
          <span className="text-[11px] font-semibold text-purple-600 uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            <span>Total Catalog Products</span>
          </span>
          <div className="text-2xl font-black text-purple-700 mt-1">{products.length}</div>
        </div>
      </div>

      {/* Error alert if any */}
      {categoriesError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-center justify-between text-xs font-medium">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>Database Synchronization Issue: {categoriesError}</span>
          </div>
          <button
            onClick={refetchCategories}
            className="px-2.5 py-1 bg-red-600 text-white rounded-lg text-[10px] font-bold hover:bg-red-700"
          >
            Retry Sync
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-gray-100 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by category name, bangla, slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-gray-50 hover:bg-gray-100 focus:bg-white text-gray-900 text-xs rounded-xl pl-9 pr-4 py-2 border border-gray-200 focus:border-black focus:outline-none transition-all"
          />
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterStatus === 'all'
                ? 'bg-black text-white shadow-xs'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All ({totalCount})
          </button>
          <button
            onClick={() => setFilterStatus('active')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterStatus === 'active'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            Active ({activeCount})
          </button>
          <button
            onClick={() => setFilterStatus('inactive')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterStatus === 'inactive'
                ? 'bg-gray-700 text-white shadow-xs'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Inactive ({inactiveCount})
          </button>
        </div>
      </div>

      {/* Categories Grid List */}
      {categoriesLoading && categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-rose-600 animate-spin" />
          <p className="text-sm font-bold text-gray-800 font-bengali">
            ফায়ারবেস ফায়ারস্টোর থেকে ক্যাটাগরি লোড হচ্ছে...
          </p>
          <p className="text-xs text-gray-400">Loading categories from Firestore collection...</p>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 p-8 space-y-3">
          <Layers className="w-10 h-10 text-gray-300 mx-auto" />
          <h3 className="text-sm font-bold text-gray-700 font-bengali">কোন ক্যাটাগরি পাওয়া যায়নি</h3>
          <p className="text-xs text-gray-400 max-w-sm mx-auto">
            {search
              ? `"${search}" এর সাথে মিলে এমন কোনো ক্যাটাগরি নেই। সার্চ ফিল্টার ক্লিয়ার করুন।`
              : 'বর্তমানে কোনো ক্যাটাগরি তৈরি করা নেই। উপরে থাকা "+ Add Category" বোতামে ক্লিক করে নতুন ক্যাটাগরি যোগ করুন।'}
          </p>
          {search ? (
            <button
              onClick={() => setSearch('')}
              className="px-4 py-2 bg-gray-900 text-white text-xs font-bold rounded-xl"
            >
              Clear Search
            </button>
          ) : (
            <button
              onClick={handleOpenAddModal}
              className="px-4 py-2 bg-black text-white text-xs font-bold rounded-xl"
            >
              Add First Category
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCategories.map((cat) => {
            const isActive = isCatActive(cat);
            const count = products.filter((p) => {
              const prodCat = (p.category || '').toLowerCase().trim();
              return (
                prodCat === cat.name.toLowerCase().trim() ||
                prodCat === cat.slug?.toLowerCase().trim() ||
                prodCat === cat.id.toLowerCase().trim()
              );
            }).length;

            return (
              <div
                key={cat.id}
                className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden flex flex-col justify-between shadow-2xs hover:shadow-md ${
                  isActive ? 'border-gray-200' : 'border-gray-200 bg-gray-50/50 opacity-80'
                }`}
              >
                {/* Header Image & Badges */}
                <div className="relative h-40 bg-stone-100 overflow-hidden group">
                  <SafeImage
                    src={cat.image || SAFE_FALLBACK_IMAGE}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                  {/* Status badge */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 ${
                        isActive
                          ? 'bg-emerald-500 text-white shadow-2xs'
                          : 'bg-gray-800 text-gray-200'
                      }`}
                    >
                      {isActive ? (
                        <>
                          <Eye className="w-3 h-3" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>Hidden</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Product count pill */}
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-xs text-gray-900 text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-xs">
                    {count} {count === 1 ? 'Product' : 'Products'}
                  </div>

                  {/* Title overlay */}
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    {cat.nameBn && (
                      <span className="text-[11px] font-semibold text-rose-300 block font-bengali">
                        {cat.nameBn}
                      </span>
                    )}
                    <h3 className="text-base font-bold tracking-tight text-white">{cat.name}</h3>
                  </div>
                </div>

                {/* Details Body */}
                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-gray-500 font-mono">
                      <span>Slug:</span>
                      <span className="text-gray-900 bg-gray-100 px-2 py-0.5 rounded font-semibold truncate max-w-[180px]">
                        {cat.slug || cat.id}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>Firestore ID:</span>
                      <span className="text-gray-400 font-mono text-[10px] truncate max-w-[160px]" title={cat.id}>
                        {cat.id}
                      </span>
                    </div>
                  </div>

                  {/* Bottom Actions */}
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                    {/* Active/Inactive Toggle Button */}
                    <button
                      type="button"
                      onClick={() => handleToggleActive(cat)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                      title={isActive ? 'Click to make Inactive' : 'Click to make Active'}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{isActive ? 'Active' : 'Activate'}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditModal(cat)}
                        className="p-1.5 text-gray-600 hover:text-black hover:bg-gray-100 rounded-lg transition-colors"
                        title="Edit Category"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDeleteClick(cat)}
                        className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto border border-gray-100">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-pink-50 text-pink-700 rounded-xl">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-gray-900 tracking-tight">
                    {editingCategory ? 'Edit Category' : 'Add New Category'}
                  </h2>
                  <p className="text-[11px] text-gray-500 font-bengali">
                    Firebase Firestore-এ সংরক্ষিত হবে এবং তাৎক্ষণিকভাবে গ্রাহকদের অ্যাপে প্রদর্শিত হবে
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Category Name English */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Category Name (English) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Saree, Jewellery, Jamdani Dress"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 focus:bg-white focus:border-black focus:outline-none"
                />
              </div>

              {/* Category Name Bengali */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Category Name (বাংলা)
                </label>
                <input
                  type="text"
                  placeholder="যেমন: শাড়ি, গহনা, জামদানি ড্রেস"
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 focus:bg-white focus:border-black focus:outline-none font-bengali"
                />
              </div>

              {/* Slug */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  URL Slug (স্মললেটার ও হাইফেন)
                </label>
                <input
                  type="text"
                  placeholder="e.g. saree, jamdani-dress"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 focus:bg-white focus:border-black focus:outline-none font-mono"
                />
              </div>

              {/* Image URL & Preset Selection */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Category Banner Image URL
                </label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 focus:bg-white focus:border-black focus:outline-none"
                />

                {/* Preset Chips */}
                <div className="mt-2">
                  <span className="text-[10px] font-semibold text-gray-400 block mb-1">
                    Quick Preset Images:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_IMAGES.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setImage(preset.url)}
                        className={`text-[10px] px-2.5 py-1 rounded-lg border transition-all ${
                          image === preset.url
                            ? 'bg-black text-white border-black font-bold'
                            : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Image Live Preview */}
                {image && (
                  <div className="mt-3 relative h-28 w-full rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
                    <SafeImage src={image} alt="Preview" className="w-full h-full object-cover" />
                    <span className="absolute bottom-1 right-2 bg-black/60 text-white text-[9px] px-2 py-0.5 rounded font-mono">
                      Preview
                    </span>
                  </div>
                )}
              </div>

              {/* Active Toggle Switch */}
              <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                <div>
                  <span className="text-xs font-bold text-gray-900 block">
                    Active Status (স্টোরফ্রন্টে প্রদর্শন)
                  </span>
                  <span className="text-[10px] text-gray-500 font-bengali">
                    Active রাখলে কাস্টমাররা ব্রাউজ করতে পারবে; Inactive রাখলে লুকিয়ে থাকবে
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActive(!active)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    active ? 'bg-emerald-600' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      active ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Submit / Cancel Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-6 py-2.5 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-xl shadow-xs transition-all disabled:opacity-50"
                >
                  {isSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingCategory ? 'Update in Firestore' : 'Save to Firestore'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-gray-100">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-gray-900">ক্যাটাগরি মুছে ফেলবেন?</h3>
              <p className="text-xs text-gray-500">
                Are you sure you want to delete <span className="font-bold text-gray-800">"{categoryToDelete.name}"</span>?
                This category will be permanently removed from Firebase Firestore.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                disabled={isDeleting}
                className="flex-1 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5"
              >
                {isDeleting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Seed Default Categories Confirmation Modal */}
      {showSeedModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-gray-100">
            <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
              <FolderTree className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-gray-900">ডিফল্ট ক্যাটাগরি সিঙ্ক করবেন?</h3>
              <p className="text-xs text-gray-500">
                This will write all predefined boutique categories into your Firebase Firestore collection so they can be managed and edited dynamically.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSeedModal(false)}
                disabled={isSeeding}
                className="flex-1 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSeed}
                disabled={isSeeding}
                className="flex-1 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5"
              >
                {isSeeding && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Sync Defaults</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
