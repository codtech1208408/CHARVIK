import React, { useState, useEffect } from 'react';
import {
  Sparkles,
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
  RotateCcw,
  Layers,
  Check,
  X,
  MessageCircle,
  Phone,
  Plane,
  Truck,
  Users,
  Star,
  Wrench,
  Bus,
  ShieldCheck,
  Clock,
  MapPin,
  Package,
  Award,
  Hash,
  Palette,
  Pipette
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../components/common/Toast';
import { BASE_WEBSITE_SERVICES } from '../services/seedData';

interface ServiceItem {
  id: string | number;
  service_slug?: string;
  title: string;
  subtitle?: string;
  tagline?: string;
  desc?: string;
  image?: string;
  icon?: string;
  badge_color?: string;
  features?: string[];
  whatsapp_msg?: string;
  display_order?: number;
  is_active?: number | boolean;
  created_at?: string;
}

const AVAILABLE_ICONS: Record<string, any> = {
  Plane,
  Truck,
  Users,
  Star,
  Wrench,
  Bus,
  ShieldCheck,
  Clock,
  MapPin,
  Package,
  Award,
  Sparkles
};

const PRESET_BADGE_COLORS = [
  { label: 'Sky Blue', value: 'bg-sky-50 text-sky-700 border-sky-200', hex: '#0284c7' },
  { label: 'Deep Blue', value: 'bg-blue-50 text-blue-700 border-blue-200', hex: '#1d4ed8' },
  { label: 'Indigo Purple', value: 'bg-indigo-50 text-indigo-700 border-indigo-200', hex: '#4338ca' },
  { label: 'Amber Gold', value: 'bg-amber-50 text-amber-700 border-amber-200', hex: '#b45309' },
  { label: 'Rose Red', value: 'bg-rose-50 text-rose-700 border-rose-200', hex: '#be123c' },
  { label: 'Emerald Green', value: 'bg-emerald-50 text-emerald-700 border-emerald-200', hex: '#047857' },
  { label: 'Violet', value: 'bg-violet-50 text-violet-700 border-violet-200', hex: '#6d28d9' },
  { label: 'Orange', value: 'bg-orange-50 text-orange-700 border-orange-200', hex: '#c2410c' },
  { label: 'Teal', value: 'bg-teal-50 text-teal-700 border-teal-200', hex: '#0f766e' },
  { label: 'Fuchsia', value: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200', hex: '#a21caf' },
  { label: 'Cyan', value: 'bg-cyan-50 text-cyan-700 border-cyan-200', hex: '#0e7490' },
  { label: 'Crimson', value: 'bg-red-50 text-red-700 border-red-200', hex: '#b91c1c' }
];

export const getBadgeStyle = (badgeColor?: string) => {
  if (!badgeColor) {
    return {
      className: 'bg-blue-50 text-blue-700 border-blue-200',
      style: {} as React.CSSProperties
    };
  }
  if (badgeColor.startsWith('#')) {
    return {
      className: '',
      style: {
        backgroundColor: `${badgeColor}18`,
        color: badgeColor,
        borderColor: `${badgeColor}40`
      } as React.CSSProperties
    };
  }
  return {
    className: badgeColor,
    style: {} as React.CSSProperties
  };
};

export const ServiceManagement: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    service_slug: '',
    subtitle: '',
    tagline: '',
    desc: '',
    image: '',
    icon: 'Plane',
    badge_color: 'bg-blue-50 text-blue-700 border-blue-200',
    features: [] as string[],
    newFeatureInput: '',
    whatsapp_msg: '',
    display_order: 1,
    is_active: true
  });

  // Custom Colors State
  const [customColors, setCustomColors] = useState<{ label: string; value: string; hex: string }[]>(() => {
    try {
      const saved = localStorage.getItem('charvik_custom_badge_colors');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [customHexInput, setCustomHexInput] = useState('#2563EB');

  // Delete Confirmation State
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | number | null>(null);

  // Preview Image Lightbox
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const loadServices = async () => {
    try {
      setLoading(true);
      const res = await api.getServices();
      let list = Array.isArray(res) ? res : [];
      if (list.length === 0) {
        list = [...BASE_WEBSITE_SERVICES];
      }
      list = list.map((s) => ({
        ...s,
        features: Array.isArray(s.features)
          ? s.features
          : (typeof s.features === 'string' ? JSON.parse(s.features || '[]') : [])
      }));
      list.sort((a, b) => (Number(a.display_order) || 0) - (Number(b.display_order) || 0));
      setServices(list);
    } catch (err: any) {
      console.warn('Could not load services:', err);
      setServices([...BASE_WEBSITE_SERVICES]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const openAddModal = () => {
    setEditingService(null);
    setShowColorPicker(false);
    setCustomHexInput('#2563EB');
    setFormData({
      title: '',
      service_slug: '',
      subtitle: '',
      tagline: '',
      desc: '',
      image: '',
      icon: 'Plane',
      badge_color: 'bg-blue-50 text-blue-700 border-blue-200',
      features: [],
      newFeatureInput: '',
      whatsapp_msg: '',
      display_order: services.length + 1,
      is_active: true
    });
    setIsModalOpen(true);
  };

  const openEditModal = (service: ServiceItem) => {
    setEditingService(service);
    const isCustom = service.badge_color?.startsWith('#') || false;
    setShowColorPicker(isCustom);
    if (service.badge_color?.startsWith('#')) {
      setCustomHexInput(service.badge_color);
    }
    setFormData({
      title: service.title || '',
      service_slug: service.service_slug || '',
      subtitle: service.subtitle || '',
      tagline: service.tagline || '',
      desc: service.desc || '',
      image: service.image || '',
      icon: service.icon || 'Plane',
      badge_color: service.badge_color || 'bg-blue-50 text-blue-700 border-blue-200',
      features: Array.isArray(service.features) ? [...service.features] : [],
      newFeatureInput: '',
      whatsapp_msg: service.whatsapp_msg || '',
      display_order: service.display_order !== undefined ? Number(service.display_order) : 1,
      is_active: service.is_active !== undefined ? Boolean(service.is_active) : true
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
        success('Service banner image uploaded successfully!');
      }
    } catch (err: any) {
      toastError(err.message || 'Failed to upload image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const addFeature = () => {
    if (!formData.newFeatureInput.trim()) return;
    setFormData((prev) => ({
      ...prev,
      features: [...prev.features, prev.newFeatureInput.trim()],
      newFeatureInput: ''
    }));
  };

  const removeFeature = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== idx)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toastError('Service title is required.');
      return;
    }

    try {
      setSubmitting(true);
      const slug = formData.service_slug.trim()
        ? formData.service_slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
        : formData.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');

      const payload = {
        title: formData.title.trim(),
        service_slug: slug,
        subtitle: formData.subtitle.trim(),
        tagline: formData.tagline.trim(),
        desc: formData.desc.trim(),
        image: formData.image.trim(),
        icon: formData.icon || 'Plane',
        badge_color: formData.badge_color || 'bg-blue-50 text-blue-700 border-blue-200',
        features: formData.features,
        whatsapp_msg:
          formData.whatsapp_msg.trim() ||
          `Hello Charvik, I would like to inquire about your ${formData.title.trim()} service.`,
        display_order: Number(formData.display_order) || 1,
        is_active: formData.is_active ? 1 : 0
      };

      if (editingService) {
        await api.updateService(editingService.id, payload);
        success('Service updated successfully!');
      } else {
        await api.createService(payload);
        success('New service created successfully!');
      }

      setIsModalOpen(false);
      await loadServices();
      window.dispatchEvent(new Event('charvik_services_updated'));
    } catch (err: any) {
      toastError(err.message || 'Failed to save service.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string | number) => {
    try {
      await api.deleteService(id);
      success('Service deleted successfully!');
      setDeleteConfirmId(null);
      await loadServices();
      window.dispatchEvent(new Event('charvik_services_updated'));
    } catch (err: any) {
      toastError(err.message || 'Failed to delete service.');
    }
  };

  const handleToggleStatus = async (service: ServiceItem) => {
    try {
      const nextStatus = !service.is_active;
      await api.updateService(service.id, { is_active: nextStatus ? 1 : 0 });
      success(`Service ${nextStatus ? 'activated' : 'hidden'}!`);
      await loadServices();
      window.dispatchEvent(new Event('charvik_services_updated'));
    } catch (err: any) {
      toastError(err.message || 'Failed to toggle service status.');
    }
  };

  const handleMoveOrder = async (service: ServiceItem, direction: 'up' | 'down') => {
    const currentIndex = services.findIndex((s) => String(s.id) === String(service.id));
    if (currentIndex === -1) return;
    if (direction === 'up' && currentIndex === 0) return;
    if (direction === 'down' && currentIndex === services.length - 1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    const targetService = services[targetIndex];

    const currentOrder = Number(service.display_order) || currentIndex + 1;
    const targetOrder = Number(targetService.display_order) || targetIndex + 1;

    try {
      await api.updateService(service.id, { display_order: targetOrder });
      await api.updateService(targetService.id, { display_order: currentOrder });
      await loadServices();
      window.dispatchEvent(new Event('charvik_services_updated'));
    } catch (err: any) {
      toastError(err.message || 'Failed to reorder service.');
    }
  };

  const handleResetDefaults = async () => {
    if (!window.confirm('Reset public services back to standard default 5 core offerings?')) return;
    try {
      setLoading(true);
      for (const s of services) {
        await api.deleteService(s.id);
      }
      localStorage.removeItem('charvik_deleted_website_services');
      localStorage.removeItem('charvik_website_services');
      localStorage.setItem('charvik_website_services', JSON.stringify(BASE_WEBSITE_SERVICES));
      await loadServices();
      window.dispatchEvent(new Event('charvik_services_updated'));
      success('Services reset to default offerings!');
    } catch (err: any) {
      toastError(err.message || 'Failed to reset services.');
    } finally {
      setLoading(false);
    }
  };

  const activeCount = services.filter((s) => s.is_active).length;
  const totalFeatures = services.reduce((acc, s) => acc + (s.features?.length || 0), 0);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 p-6 rounded-2xl text-white shadow-xl border border-white/10">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0 shadow-md">
            <Sparkles className="w-7 h-7 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">Public Website Services</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {activeCount} Active Offerings
              </span>
            </div>
            <p className="text-xs sm:text-sm text-blue-200 mt-1">
              Add new service lines, update key offerings and bullet points, reorder displays, or remove services from the public website.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <a
            href="/services"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-sm transition-all"
            title="Open Services Page in new tab"
          >
            <ExternalLink className="w-4 h-4 text-sky-300" />
            <span>View Public Services</span>
          </a>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer ml-auto sm:ml-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Service</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Services</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{services.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Services</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{activeCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Inclusions</p>
            <p className="text-2xl font-black text-indigo-600 mt-1">{totalFeatures}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Check className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Coverage</p>
            <p className="text-2xl font-black text-amber-600 mt-1">Pan-India</p>
          </div>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Reset to default services"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Services List Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              All Public Services ({services.length})
            </h2>
            <p className="text-xs text-slate-500">
              Ordered as they appear on the public website. Use arrows to change appearance sequence.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            Loading service records...
          </div>
        ) : services.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <Sparkles className="w-12 h-12 text-slate-300 mx-auto" />
            <div>
              <p className="text-base font-bold text-slate-700">No Services Found</p>
              <p className="text-xs text-slate-400 mt-1">
                You haven't configured any services yet. Click "Add New Service" to get started.
              </p>
            </div>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Add Your First Service</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {services.map((service, index) => {
              const isActive = Boolean(service.is_active);
              const IconComp = (service.icon && AVAILABLE_ICONS[service.icon]) || Sparkles;

              return (
                <div
                  key={service.id}
                  className={`p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 transition-colors hover:bg-slate-50/80 ${
                    !isActive ? 'opacity-60 bg-slate-50/30' : ''
                  }`}
                >
                  {/* Left: Reorder & Visual */}
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    {/* Position Badge & Reorder */}
                    <div className="flex flex-col items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveOrder(service, 'up')}
                        className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        title="Move service up"
                      >
                        <MoveUp className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center border border-slate-200">
                        {index + 1}
                      </span>
                      <button
                        type="button"
                        disabled={index === services.length - 1}
                        onClick={() => handleMoveOrder(service, 'down')}
                        className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        title="Move service down"
                      >
                        <MoveDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Image Preview Box */}
                    {service.image ? (
                      <div
                        onClick={() => setPreviewImage(service.image || null)}
                        className="relative w-36 sm:w-44 aspect-[16/9] rounded-xl overflow-hidden shrink-0 border border-slate-200 shadow-sm cursor-pointer group bg-slate-950"
                        title="Click to view poster image"
                      >
                        <img
                          src={service.image}
                          alt={service.title}
                          className="w-full h-full object-cover transition-transform group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <Eye className="w-5 h-5 drop-shadow" />
                        </div>
                      </div>
                    ) : (
                      <div className="w-36 sm:w-44 aspect-[16/9] rounded-xl bg-slate-100 border border-slate-200 flex flex-col items-center justify-center text-slate-400 shrink-0">
                        <IconComp className="w-6 h-6 text-slate-400" />
                        <span className="text-[10px] font-semibold mt-1">No Image</span>
                      </div>
                    )}

                    {/* Content Details */}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {(() => {
                          const badgeStyle = getBadgeStyle(service.badge_color);
                          return (
                            <span
                              className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${badgeStyle.className}`}
                              style={badgeStyle.style}
                            >
                              Service #{index + 1}
                            </span>
                          );
                        })()}
                        <h3 className="text-base font-bold text-slate-900 truncate">{service.title}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {isActive ? 'Active on Public Site' : 'Hidden'}
                        </span>
                      </div>

                      {service.subtitle && (
                        <p className="text-xs font-semibold text-blue-600 line-clamp-1">{service.subtitle}</p>
                      )}

                      {service.desc && (
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{service.desc}</p>
                      )}

                      {/* Features Badges */}
                      {service.features && service.features.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                            Offerings ({service.features.length}):
                          </span>
                          {service.features.slice(0, 3).map((feat, fIdx) => (
                            <span
                              key={fIdx}
                              className="text-[10px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200 max-w-[200px] truncate"
                              title={feat}
                            >
                              {feat.split(':')[0] || feat}
                            </span>
                          ))}
                          {service.features.length > 3 && (
                            <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-md">
                              +{service.features.length - 3} more
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500">
                        <span className="font-mono text-[10px] text-slate-500 flex items-center gap-1">
                          <Hash className="w-3 h-3 text-slate-400" />
                          <span>{service.service_slug || 'service-' + service.id}</span>
                        </span>
                        {service.whatsapp_msg && (
                          <span className="text-emerald-700 font-medium flex items-center gap-1 text-[10px] bg-emerald-50 px-2 py-0.5 rounded-md">
                            <MessageCircle className="w-3 h-3" />
                            <span>WhatsApp Ready</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(service)}
                      className={`p-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1 ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                      }`}
                      title={isActive ? 'Deactivate service' : 'Activate service'}
                    >
                      {isActive ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      <span className="hidden sm:inline">{isActive ? 'Active' : 'Hidden'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(service)}
                      className="p-2 rounded-xl text-xs font-bold text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors flex items-center gap-1"
                      title="Edit service details"
                    >
                      <Edit2 className="w-4 h-4" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(service.id)}
                      className="p-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors flex items-center gap-1"
                      title="Delete service permanently"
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

      {/* Add / Edit Service Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-3xl w-full overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-blue-800 to-indigo-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-base font-bold">
                    {editingService ? 'Edit Public Service' : 'Add New Public Service'}
                  </h3>
                  <p className="text-xs text-blue-200">
                    Will appear immediately on the public website Services page and Homepage core offerings.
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
              {/* Service Title & Slug */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Service Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Luxury Tour & Pilgrimage Packages"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    URL Anchor / Slug <span className="text-slate-400 font-normal">(e.g. tour-packages)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Auto-generated if left empty"
                    value={formData.service_slug}
                    onChange={(e) => setFormData({ ...formData, service_slug: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              {/* Subtitle & Tagline */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Subtitle <span className="text-slate-400 font-normal">(Key Promise)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Handcrafted Spiritual & Family Holiday Packages"
                    value={formData.subtitle}
                    onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tagline Highlights <span className="text-slate-400 font-normal">(Bullet Summary)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Best Fares • AC Comfort • 24/7 Support • Pan-India"
                    value={formData.tagline}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
              </div>

              {/* Banner Poster Image */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Service Poster / Banner Image
                  <span className="text-slate-400 font-normal ml-1">
                    (Recommended: 16:9 HD ratio, e.g. 1920x1080)
                  </span>
                </label>

                <div className="space-y-3">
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
                    <span className="text-xs text-slate-400 font-medium">or paste direct image URL</span>
                  </div>

                  <input
                    type="text"
                    placeholder="https://... or /assets/service-name.jpg"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />

                  {formData.image && (
                    <div className="mt-2 p-3 bg-slate-100 rounded-2xl border border-slate-200">
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Live Poster Preview:
                      </p>
                      <div className="w-full aspect-[16/9] max-h-48 rounded-xl overflow-hidden relative border border-slate-300 shadow-inner flex items-center justify-center bg-slate-950">
                        <img
                          src={formData.image}
                          alt="Service preview"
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

              {/* Detailed Description */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Service Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Comprehensive description of the operational scope, capabilities, and benefits delivered by Charvik..."
                  value={formData.desc}
                  onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium leading-relaxed"
                />
              </div>

              {/* Key Features / Operational Offerings List */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Key Offerings & Operational Inclusions ({formData.features.length})
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="e.g., Luxury Coaches: 45 & 53 seater pushback Volvo and Scania buses"
                    value={formData.newFeatureInput}
                    onChange={(e) => setFormData({ ...formData, newFeatureInput: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addFeature();
                      }
                    }}
                    className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                  <button
                    type="button"
                    onClick={addFeature}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-colors shrink-0"
                  >
                    + Add
                  </button>
                </div>

                {formData.features.length > 0 && (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-200">
                    {formData.features.map((feat, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-800"
                      >
                        <span className="font-medium line-clamp-1">{feat}</span>
                        <button
                          type="button"
                          onClick={() => removeFeature(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Icon, Color & Display Order */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Icon Theme</label>
                  <select
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    {Object.keys(AVAILABLE_ICONS).map((iconName) => (
                      <option key={iconName} value={iconName}>
                        {iconName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">Badge Color Theme</label>
                    <button
                      type="button"
                      onClick={() => setShowColorPicker(!showColorPicker)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 transition-colors"
                    >
                      <Palette className="w-3.5 h-3.5" />
                      <span>{showColorPicker ? 'Hide Custom Picker' : '+ Add Custom Color'}</span>
                    </button>
                  </div>

                  <select
                    value={formData.badge_color}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__custom__') {
                        setShowColorPicker(true);
                      } else {
                        setFormData({ ...formData, badge_color: val });
                      }
                    }}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    <optgroup label="Preset Colors">
                      {PRESET_BADGE_COLORS.map((bc) => (
                        <option key={bc.value} value={bc.value}>
                          {bc.label}
                        </option>
                      ))}
                    </optgroup>
                    {customColors.length > 0 && (
                      <optgroup label="Custom Added Colors">
                        {customColors.map((cc) => (
                          <option key={cc.value} value={cc.value}>
                            {cc.label} ({cc.hex})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <option value="__custom__">+ Add / Pick Custom Color...</option>
                  </select>

                  {/* Custom Color Creator / Quick Palette */}
                  <div className="mt-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        Live Badge Preview:
                      </span>
                      {(() => {
                        const badgeStyle = getBadgeStyle(formData.badge_color);
                        return (
                          <span
                            className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${badgeStyle.className}`}
                            style={badgeStyle.style}
                          >
                            Service #{formData.display_order || 1} Preview
                          </span>
                        );
                      })()}
                    </div>

                    {showColorPicker && (
                      <div className="space-y-2 pt-2 border-t border-slate-200 animate-fade-in">
                        <div className="flex items-center gap-2">
                          <label className="relative flex items-center justify-center w-8 h-8 rounded-xl border border-slate-300 shadow-sm overflow-hidden cursor-pointer shrink-0">
                            <input
                              type="color"
                              value={customHexInput.startsWith('#') ? customHexInput : '#2563EB'}
                              onChange={(e) => {
                                setCustomHexInput(e.target.value);
                                setFormData((prev) => ({ ...prev, badge_color: e.target.value }));
                              }}
                              className="absolute inset-0 w-16 h-16 opacity-0 cursor-pointer"
                            />
                            <span
                              className="w-full h-full"
                              style={{ backgroundColor: customHexInput.startsWith('#') ? customHexInput : '#2563EB' }}
                            />
                          </label>
                          <input
                            type="text"
                            placeholder="#3B82F6"
                            value={customHexInput}
                            onChange={(e) => {
                              const val = e.target.value;
                              setCustomHexInput(val);
                              if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                                setFormData((prev) => ({ ...prev, badge_color: val }));
                              }
                            }}
                            className="w-28 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (/^#[0-9A-Fa-f]{6}$/.test(customHexInput)) {
                                setFormData((prev) => ({ ...prev, badge_color: customHexInput }));
                                const newCol = {
                                  label: `Custom Color ${customHexInput}`,
                                  value: customHexInput,
                                  hex: customHexInput
                                };
                                const updated = [newCol, ...customColors.filter((c) => c.value !== customHexInput)];
                                setCustomColors(updated);
                                try {
                                  localStorage.setItem('charvik_custom_badge_colors', JSON.stringify(updated));
                                } catch { }
                                success(`Added ${customHexInput} to color options!`);
                              } else {
                                toastError('Please enter a valid 6-digit hex color code like #10B981');
                              }
                            }}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                          >
                            Save Color
                          </button>
                        </div>

                        {/* Quick Color Swatches Palette */}
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 mb-1">Quick Palette Swatches:</p>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              '#2563EB', '#0D9488', '#059669', '#16A34A', '#CA8A04',
                              '#D97706', '#EA580C', '#DC2626', '#E11D48', '#C026D3',
                              '#7C3AED', '#4F46E5', '#0891B2', '#475569'
                            ].map((hex) => (
                              <button
                                key={hex}
                                type="button"
                                onClick={() => {
                                  setCustomHexInput(hex);
                                  setFormData((prev) => ({ ...prev, badge_color: hex }));
                                  const newCol = {
                                    label: `Custom Color ${hex}`,
                                    value: hex,
                                    hex
                                  };
                                  const updated = [newCol, ...customColors.filter((c) => c.value !== hex)];
                                  setCustomColors(updated);
                                  try {
                                    localStorage.setItem('charvik_custom_badge_colors', JSON.stringify(updated));
                                  } catch { }
                                }}
                                className="w-5 h-5 rounded-md border border-slate-300 shadow-xs hover:scale-115 transition-transform cursor-pointer"
                                style={{ backgroundColor: hex }}
                                title={hex}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Display Order</label>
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

              {/* WhatsApp Message */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  WhatsApp Direct Inquiry Prompt
                </label>
                <input
                  type="text"
                  placeholder="e.g., Hello Charvik, I would like to inquire about your Luxury Tour Packages."
                  value={formData.whatsapp_msg}
                  onChange={(e) => setFormData({ ...formData, whatsapp_msg: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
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
                  {formData.is_active ? 'Active (Published on Public Site)' : 'Inactive (Hidden Draft)'}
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
                  <span>{submitting ? 'Saving...' : editingService ? 'Update Service' : 'Create Service'}</span>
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
              <h3 className="text-base font-bold text-slate-900">Delete Service?</h3>
              <p className="text-xs text-slate-500 mt-1">
                This service will be immediately removed from the public website Services page and Home page. This action cannot be undone.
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

      {/* Fullscreen Poster Preview */}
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
