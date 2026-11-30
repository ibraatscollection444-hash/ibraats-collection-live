import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Banner } from '../../types';
import { Plus, Image as ImageIcon, Trash2, Edit2, X, Eye } from 'lucide-react';
import { SafeImage, SAFE_FALLBACK_IMAGE } from '../common/SafeImage';

export const AdminBanners: React.FC = () => {
  const { banners, addBanner, updateBanner, deleteBanner, showToast } = useStore();

  const [showModal, setShowModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [image, setImage] = useState('');
  const [categoryLink, setCategoryLink] = useState('Dress');
  const [ctaText, setCtaText] = useState('Shop Now');
  const [badge, setBadge] = useState('NEW COLLECTION');
  const [active, setActive] = useState(true);

  const openAddModal = () => {
    setEditingBanner(null);
    setTitle('');
    setSubtitle('');
    setImage('https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1400&q=80');
    setCategoryLink('Dress');
    setCtaText('Shop Now');
    setBadge('NEW SEASON 2025');
    setActive(true);
    setShowModal(true);
  };

  const openEditModal = (b: Banner) => {
    setEditingBanner(b);
    setTitle(b.title);
    setSubtitle(b.subtitle || '');
    setImage(b.image);
    setCategoryLink(b.categoryLink);
    setCtaText(b.ctaText || 'Shop Now');
    setBadge(b.badge || '');
    setActive(b.active);
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !image.trim()) {
      showToast('Title and Image URL are required', 'warning');
      return;
    }

    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim(),
      image: image.trim(),
      categoryLink: categoryLink.trim(),
      ctaText: ctaText.trim() || 'Shop Now',
      badge: badge.trim() || undefined,
      active,
    };

    if (editingBanner) {
      updateBanner(editingBanner.id, payload);
      showToast('Banner updated', 'success');
    } else {
      addBanner(payload);
      showToast('New promotional banner published', 'success');
    }

    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
            Homepage Hero Banners ({banners.length})
          </h1>
          <p className="text-xs text-gray-500">
            Control the sliding promotional banners displayed on the customer app
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 px-4 py-2 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-full shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Banner</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {banners.map(banner => (
          <div
            key={banner.id}
            className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-xs flex flex-col justify-between"
          >
            <div className="h-44 w-full bg-gray-100 relative">
              <SafeImage src={banner.image || SAFE_FALLBACK_IMAGE} alt={banner.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex flex-col justify-end p-4 text-white">
                <p className="text-[10px] text-pink-300 font-bold uppercase tracking-wider">
                  {banner.subtitle}
                </p>
                <h3 className="font-extrabold text-sm sm:text-base leading-tight">
                  {banner.title}
                </h3>
              </div>
              <span
                className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                  banner.active ? 'bg-emerald-500 text-white' : 'bg-gray-800 text-gray-300'
                }`}
              >
                {banner.active ? 'ACTIVE' : 'HIDDEN'}
              </span>
            </div>

            <div className="p-4 flex items-center justify-between text-xs">
              <span className="text-gray-400 font-mono text-[10px]">
                Target: {banner.categoryLink}
              </span>

              <div className="flex gap-1">
                <button
                  onClick={() => openEditModal(banner)}
                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600"
                  title="Edit"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Delete banner "${banner.title}"?`)) {
                      deleteBanner(banner.id);
                      showToast('Banner deleted', 'info');
                    }
                  }}
                  className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Banner Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-sm text-gray-900">
                {editingBanner ? 'Edit Banner' : 'Create Hero Banner'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded-full text-gray-400 hover:text-black"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-gray-700 block mb-1">Headline Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Traditional Jamdani Handlooms"
                  className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Subtitle / Tagline</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={e => setSubtitle(e.target.value)}
                  placeholder="e.g. Exclusive Eid Collection 2025"
                  className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Image URL *</label>
                <input
                  type="url"
                  required
                  value={image}
                  onChange={e => setImage(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Category Target</label>
                <input
                  type="text"
                  value={categoryLink}
                  onChange={e => setCategoryLink(e.target.value)}
                  placeholder="e.g. Dress, Makeup, Jewellery"
                  className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Badge Tag</label>
                <input
                  type="text"
                  value={badge}
                  onChange={e => setBadge(e.target.value)}
                  placeholder="e.g. UP TO 25% OFF"
                  className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={e => setActive(e.target.checked)}
                    className="accent-black"
                  />
                  <span>Active & visible in customer carousel</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-200 rounded-full font-bold text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-black text-white font-bold rounded-full hover:bg-gray-800"
                >
                  Save Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
