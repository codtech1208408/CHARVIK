import React, { useState, useEffect } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  Eye,
  CheckCircle,
  XCircle,
  MoveUp,
  MoveDown,
  Upload,
  Link as LinkIcon,
  RotateCcw,
  Sparkles,
  Layers,
  Check,
  X
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../components/common/Toast';
import { BASE_WEBSITE_BANNERS } from '../services/seedData';

interface BannerItem {
  id: string | number;
  title: string;
  subtitle?: string;
  image: string;
  link: string;
  bgColor?: string;
  display_order?: number;
  is_active?: number | boolean;
  created_at?: string;
}

const PRESET_BG_COLORS = [
  { label: 'Deep Blue', value: 'bg-[#0a4275]' },
  { label: 'Navy Blue', value: 'bg-[#052b52]' },
  { label: 'Royal Blue', value: 'bg-[#093566]' },
  { label: 'Dark Navy', value: 'bg-[#042142]' },
  { label: 'Midnight Blue', value: 'bg-[#021731]' },
  { label: 'Ocean Blue', value: 'bg-[#03152F]' },
  { label: 'Slate Dark', value: 'bg-slate-950' },
  { label: 'Indigo Night', value: 'bg-[#1e1b4b]' }
];

const PRESET_LINKS = [
  { label: 'Services - Travel Services', value: '/services#travel-services' },
  { label: 'Services - Cargo & Transport', value: '/services#cargo-services' },
  { label: 'Services - Manpower Supply', value: '/services#manpower-supply' },
  { label: 'Services - Bus 5-Star Rating', value: '/services#bus-rating' },
  { label: 'Services - Breakdown Support', value: '/services#breakdown-support' },
  { label: 'Public Donations & Welfare', value: '/donations' },
  { label: 'Contact Us', value: '/contact' },
  { label: 'About Company', value: '/about' },
  { label: 'All Services', value: '/services' }
];

export const BannerManagement: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<BannerItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    image: '',
    link: '/services',
    bgColor: 'bg-[#0a4275]',
    display_order: 1,
    is_active: true
  });

  // Delete Confirmation State
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | number | null>(null);

  // Preview Modal
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const loadBanners = async () => {
    try {
      setLoading(true);
      const res = await api.getBanners();
      let list = Array.isArray(res) ? res : [];
      if (list.length === 0) {
        list = [...BASE_WEBSITE_BANNERS];
      }
      list.sort((a, b) => (Number(a.display_order) || 0) - (Number(b.display_order) || 0));
      setBanners(list);
    } catch (err: any) {
      console.warn('Could not load banners:', err);
      setBanners([...BASE_WEBSITE_BANNERS]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBanners();
  }, []);

  const openAddModal = () => {
    setEditingBanner(null);
    setFormData({
      title: '',
      subtitle: '',
      image: '',
      link: '/services',
      bgColor: 'bg-[#0a4275]',
      display_order: banners.length + 1,
      is_active: true
    });
    setIsModalOpen(true);
  };

  const openEditModal = (banner: BannerItem) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title || '',
      subtitle: banner.subtitle || '',
      image: banner.image || '',
      link: banner.link || '/services',
      bgColor: banner.bgColor || 'bg-[#0a4275]',
      display_order: banner.display_order !== undefined ? Number(banner.display_order) : 1,
      is_active: banner.is_active !== undefined ? Boolean(banner.is_active) : true
    });
    setIsModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toastError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }

    try {
      setUploadingImage(true);
      const res = await api.uploadFile(file);
      if (res && res.fileUrl) {
        setFormData((prev) => ({ ...prev, image: res.fileUrl }));
        success('Banner image uploaded successfully!');
      }
    } catch (err: any) {
      toastError(err.message || 'Failed to upload banner image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toastError('Banner title is required.');
      return;
    }
    if (!formData.image.trim()) {
      toastError('Please provide or upload a banner image.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        title: formData.title.trim(),
        subtitle: formData.subtitle.trim(),
        image: formData.image.trim(),
        link: formData.link.trim() || '/services',
        bgColor: formData.bgColor || 'bg-slate-950',
        display_order: Number(formData.display_order) || 1,
        is_active: formData.is_active ? 1 : 0
      };

      if (editingBanner) {
        await api.updateBanner(editingBanner.id, payload);
        success('Banner updated successfully!');
      } else {
        await api.createBanner(payload);
        success('New banner added successfully!');
      }

      setIsModalOpen(false);
      await loadBanners();
      window.dispatchEvent(new Event('charvik_banners_updated'));
    } catch (err: any) {
      toastError(err.message || 'Failed to save banner.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string | number) => {
    try {
      await api.deleteBanner(id);
      success('Banner deleted successfully!');
      setDeleteConfirmId(null);
      await loadBanners();
      window.dispatchEvent(new Event('charvik_banners_updated'));
    } catch (err: any) {
      toastError(err.message || 'Failed to delete banner.');
    }
  };

  const handleToggleStatus = async (banner: BannerItem) => {
    try {
      const nextStatus = !banner.is_active;
      await api.updateBanner(banner.id, { is_active: nextStatus ? 1 : 0 });
      success(`Banner ${nextStatus ? 'activated' : 'deactivated'}!`);
      await loadBanners();
      window.dispatchEvent(new Event('charvik_banners_updated'));
    } catch (err: any) {
      toastError(err.message || 'Failed to toggle status.');
    }
  };

  const handleMoveOrder = async (banner: BannerItem, direction: 'up' | 'down') => {
    const currentIndex = banners.findIndex((b) => String(b.id) === String(banner.id));
    if (currentIndex === -1) return;
    if (direction === 'up' && currentIndex === 0) return;
    if (direction === 'down' && currentIndex === banners.length - 1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    const targetBanner = banners[targetIndex];

    const currentOrder = Number(banner.display_order) || currentIndex + 1;
    const targetOrder = Number(targetBanner.display_order) || targetIndex + 1;

    try {
      await api.updateBanner(banner.id, { display_order: targetOrder });
      await api.updateBanner(targetBanner.id, { display_order: currentOrder });
      await loadBanners();
      window.dispatchEvent(new Event('charvik_banners_updated'));
    } catch (err: any) {
      toastError(err.message || 'Failed to reorder banner.');
    }
  };

  const handleResetDefaults = async () => {
    if (!window.confirm('Reset public banners back to the 6 default promotional banners?')) return;
    try {
      setLoading(true);
      // Remove custom banners and re-seed
      for (const b of banners) {
        await api.deleteBanner(b.id);
      }
      localStorage.removeItem('charvik_deleted_banners');
      localStorage.removeItem('charvik_banners');
      localStorage.setItem('charvik_banners', JSON.stringify(BASE_WEBSITE_BANNERS));
      await loadBanners();
      window.dispatchEvent(new Event('charvik_banners_updated'));
      success('Banners reset to standard defaults!');
    } catch (err: any) {
      toastError(err.message || 'Failed to reset banners.');
    } finally {
      setLoading(false);
    }
  };

  const activeCount = banners.filter((b) => b.is_active).length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 p-6 rounded-2xl text-white shadow-xl border border-white/10">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0 shadow-md">
            <ImageIcon className="w-7 h-7 text-sky-300" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">Public Website Banners</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {activeCount} Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-blue-200 mt-1">
              Add new promotional banners, modify redirect links, reorder slides, or remove banners from the public homepage slider.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-sm transition-all"
            title="Open Homepage in new tab"
          >
            <ExternalLink className="w-4 h-4 text-sky-300" />
            <span>View Public Site</span>
          </a>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer ml-auto sm:ml-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Banner</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Banners</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{banners.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Slides</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{activeCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Slider Speed</p>
            <p className="text-2xl font-black text-indigo-600 mt-1">3.5s</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Display Ratio</p>
            <p className="text-2xl font-black text-amber-600 mt-1">16:9 HD</p>
          </div>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Reset to default banners"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Banner Cards List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Configured Promotional Banners ({banners.length})
            </h2>
            <p className="text-xs text-slate-500">
              Ordered as they rotate on the public home page. Use arrows to change appearance sequence.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            Loading banner records...
          </div>
        ) : banners.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <ImageIcon className="w-12 h-12 text-slate-300 mx-auto" />
            <div>
              <p className="text-base font-bold text-slate-700">No Banners Found</p>
              <p className="text-xs text-slate-400 mt-1">
                You haven't configured any banners yet. Click "Add New Banner" to get started.
              </p>
            </div>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Add Your First Banner</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {banners.map((banner, index) => {
              const isActive = Boolean(banner.is_active);
              return (
                <div
                  key={banner.id}
                  className={`p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-colors hover:bg-slate-50/80 ${
                    !isActive ? 'opacity-60 bg-slate-50/30' : ''
                  }`}
                >
                  {/* Left: Thumbnail & Details */}
                  <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                    {/* Position Badge & Reorder */}
                    <div className="flex flex-col items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveOrder(banner, 'up')}
                        className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        title="Move slide up"
                      >
                        <MoveUp className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center border border-slate-200">
                        {index + 1}
                      </span>
                      <button
                        type="button"
                        disabled={index === banners.length - 1}
                        onClick={() => handleMoveOrder(banner, 'down')}
                        className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        title="Move slide down"
                      >
                        <MoveDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Image Preview Box */}
                    <div
                      onClick={() => setPreviewImage(banner.image)}
                      className={`relative w-36 sm:w-44 aspect-[16/9] rounded-xl overflow-hidden shrink-0 border border-slate-200 shadow-sm cursor-pointer group ${
                        banner.bgColor || 'bg-slate-900'
                      }`}
                      title="Click to view full image"
                    >
                      <img
                        src={banner.image}
                        alt={banner.title}
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <Eye className="w-5 h-5 drop-shadow" />
                      </div>
                    </div>

                    {/* Text Details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 truncate">{banner.title}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {isActive ? 'Active Slide' : 'Inactive / Hidden'}
                        </span>
                      </div>

                      {banner.subtitle && (
                        <p className="text-xs text-slate-500 mt-1 line-clamp-1">{banner.subtitle}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1 font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                          <LinkIcon className="w-3 h-3" />
                          <span className="truncate max-w-[200px]">{banner.link || '/services'}</span>
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500 font-mono text-[10px]">
                          Theme: {banner.bgColor || 'bg-slate-950'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(banner)}
                      className={`p-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1 ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                      }`}
                      title={isActive ? 'Deactivate banner' : 'Activate banner'}
                    >
                      {isActive ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      <span className="hidden sm:inline">{isActive ? 'Active' : 'Hidden'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(banner)}
                      className="p-2 rounded-xl text-xs font-bold text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors flex items-center gap-1"
                      title="Edit banner"
                    >
                      <Edit2 className="w-4 h-4" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(banner.id)}
                      className="p-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors flex items-center gap-1"
                      title="Delete banner"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Banner Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-blue-700 to-indigo-800 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                  <ImageIcon className="w-5 h-5 text-sky-300" />
                </div>
                <div>
                  <h3 className="text-base font-bold">
                    {editingBanner ? 'Edit Promotional Banner' : 'Add New Promotional Banner'}
                  </h3>
                  <p className="text-xs text-blue-200">
                    Will be displayed in the full-width rotating hero section of the public site.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
              {/* Banner Title */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Banner Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Luxury AC Sleeper Bus Rentals Pan-India"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              {/* Subtitle */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subtitle / Promo Text <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., Special Corporate & Wedding Event Packages Available"
                  value={formData.subtitle}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              {/* Banner Image (File upload or URL) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Banner Image <span className="text-rose-500">*</span>
                  <span className="text-slate-400 font-normal ml-1">
                    (Recommended aspect ratio: 16:9, e.g. 1920x1080 or 1280x720)
                  </span>
                </label>

                <div className="space-y-3">
                  {/* File Upload Button */}
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold cursor-pointer transition-colors">
                      <Upload className="w-4 h-4" />
                      <span>{uploadingImage ? 'Uploading & Compressing...' : 'Upload Image File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                    <span className="text-xs text-slate-400 font-medium">or paste direct image URL below</span>
                  </div>

                  {/* URL Input */}
                  <input
                    type="text"
                    required
                    placeholder="https://... or /assets/banner-name.jpg"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />

                  {/* Live Image Preview */}
                  {formData.image && (
                    <div className="mt-2 p-3 bg-slate-100 rounded-2xl border border-slate-200">
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Live 16:9 Banner Preview:
                      </p>
                      <div
                        className={`w-full aspect-[16/9] rounded-xl overflow-hidden relative border border-slate-300 shadow-inner flex items-center justify-center ${formData.bgColor}`}
                      >
                        <img
                          src={formData.image}
                          alt="Banner preview"
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Target Link */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Target Redirect Link <span className="text-rose-500">*</span>
                </label>
                <div className="space-y-2">
                  <select
                    value={formData.link}
                    onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    <option value="">-- Choose Preset Destination --</option>
                    {PRESET_LINKS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label} ({preset.value})
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    placeholder="Or type custom URL (e.g. /services#bus-rental or https://...)"
                    value={formData.link}
                    onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              {/* Background Color & Display Order */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Slide Background Theme
                  </label>
                  <select
                    value={formData.bgColor}
                    onChange={(e) => setFormData({ ...formData, bgColor: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    {PRESET_BG_COLORS.map((bg) => (
                      <option key={bg.value} value={bg.value}>
                        {bg.label} ({bg.value})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Display Order <span className="text-slate-400 font-normal">(Position)</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: Number(e.target.value) || 1 })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
              </div>

              {/* Active Toggle */}
              <div className="pt-2 flex items-center gap-3">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
                <span className="text-xs font-bold text-slate-800">
                  {formData.is_active ? 'Active (Visible on Homepage)' : 'Inactive (Hidden Draft)'}
                </span>
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingImage}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl text-xs font-black bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:opacity-50 transition-all cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{submitting ? 'Saving...' : editingBanner ? 'Update Banner' : 'Create Banner'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-sm w-full p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Delete Banner?</h3>
              <p className="text-xs text-slate-500 mt-1">
                This banner will be immediately removed from the public homepage slider. This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-5 py-2 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white shadow-md transition-colors"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox Preview */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md cursor-pointer animate-fade-in"
        >
          <div className="relative max-w-4xl w-full max-h-[85vh] flex items-center justify-center">
            <img
              src={previewImage}
              alt="Full preview"
              className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl"
            />
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
