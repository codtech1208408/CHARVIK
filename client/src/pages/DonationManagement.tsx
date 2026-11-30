import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  HeartHandshake,
  Plus,
  Search,
  Calendar,
  IndianRupee,
  User,
  Users,
  Phone,
  Image as ImageIcon,
  Trash2,
  Edit2,
  Eye,
  Printer,
  FileSpreadsheet,
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  Download,
  Filter,
  FileText,
  BadgeCheck,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  BarChart3,
  PieChart,
  Zap,
  UserCheck,
  Sprout,
  QrCode,
  RefreshCw
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../components/common/Toast';
import { printSheet } from '../utils/printSheet';
import { exportTableToExcel } from '../utils/exportToExcel';
import { DEFAULT_DONATION_QR_CONFIG, type DonationQrConfig } from '../services/seedData';

export interface DonationRecord {
  id: string | number;
  donor_name: string;
  donor_phone?: string;
  amount: number;
  donation_date: string;
  received_by_employee_id?: number | string | null;
  received_by_employee_name: string;
  received_by_employee_code?: string;
  received_by_employee_role?: string;
  payment_mode?: 'Cash' | 'Online / Bank Transfer' | 'UPI';
  notes?: string;
  proof_images?: string[];
  created_at?: string;
}

export const DonationManagement: React.FC = () => {
  const { success, error: toastError } = useToast();

  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [dateRangeFilter, setDateRangeFilter] = useState('All');
  const [trendPeriod, setTrendPeriod] = useState('6m');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | number | null>(null);

  // Separate Staff Handover Modal State ("Which employee took amount from whom")
  const [isStaffHandoverModalOpen, setIsStaffHandoverModalOpen] = useState(false);
  const [handoverData, setHandoverData] = useState({
    donation_id: '',
    received_by_employee_id: '',
    received_by_employee_name: '',
    received_by_employee_code: '',
    received_by_employee_role: '',
    handover_date: new Date().toISOString().split('T')[0],
    remarks: ''
  });

  // Form State
  const [formData, setFormData] = useState({
    donor_name: '',
    donor_phone: '',
    amount: '',
    donation_date: new Date().toISOString().split('T')[0],
    received_by_employee_id: '',
    received_by_employee_name: '',
    received_by_employee_code: '',
    received_by_employee_role: '',
    payment_mode: 'Cash' as 'Cash' | 'Online / Bank Transfer' | 'UPI',
    notes: '',
    proof_images: [] as string[]
  });

  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | number | null>(null);

  // Image Lightbox Modal State
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Details Modal State
  const [viewingDonation, setViewingDonation] = useState<DonationRecord | null>(null);

  // Public Website Donation QR Code & Banking Configuration State
  const [qrConfig, setQrConfig] = useState<DonationQrConfig>(() => {
    try {
      const saved = localStorage.getItem('charvik_donation_qr_config');
      if (saved) return { ...DEFAULT_DONATION_QR_CONFIG, ...JSON.parse(saved) };
    } catch (e) {}
    return DEFAULT_DONATION_QR_CONFIG;
  });
  const [isQrConfigModalOpen, setIsQrConfigModalOpen] = useState(false);
  const [qrFormData, setQrFormData] = useState<DonationQrConfig>(DEFAULT_DONATION_QR_CONFIG);
  const [uploadingQrFile, setUploadingQrFile] = useState(false);
  const [savingQr, setSavingQr] = useState(false);

  // Fetch initial data
  const loadData = async () => {
    try {
      setLoading(true);
      const [donationsRes, empRes, settingsRes] = await Promise.all([
        api.getDonations(),
        api.getEmployees(),
        api.getSettings().catch(() => ({}))
      ]);

      const formattedDonations = (donationsRes || []).filter((d: any) =>
        d && d.donor_name !== 'Dr. K. S. Murthy' &&
        d.donor_name !== 'Venkateswara Logistics Trust' &&
        d.donor_name !== 'Ramesh Babu & Family'
      ).map((d: any) => ({
        ...d,
        amount: Number(d.amount) || 0,
        proof_images: Array.isArray(d.proof_images)
          ? d.proof_images
          : (typeof d.proof_images === 'string' ? JSON.parse(d.proof_images || '[]') : [])
      }));

      setDonations(formattedDonations);
      setEmployees(empRes || []);

      if (settingsRes && settingsRes.charvik_donation_qr_config) {
        try {
          const parsed = typeof settingsRes.charvik_donation_qr_config === 'string'
            ? JSON.parse(settingsRes.charvik_donation_qr_config)
            : settingsRes.charvik_donation_qr_config;
          const merged = { ...DEFAULT_DONATION_QR_CONFIG, ...parsed };
          setQrConfig(merged);
          localStorage.setItem('charvik_donation_qr_config', JSON.stringify(merged));
        } catch (e) {}
      }
    } catch (err: any) {
      toastError(err.message || 'Failed to load donations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered donations
  const filteredDonations = useMemo(() => {
    return donations.filter((item) => {
      const matchesSearch =
        item.donor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.donor_phone && item.donor_phone.toLowerCase().includes(searchTerm.toLowerCase())) ||
        item.received_by_employee_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.received_by_employee_code && item.received_by_employee_code.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.notes && item.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
        `#DON-${String(item.id).padStart(5, '0')}`.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesPayment =
        paymentFilter === 'All' || item.payment_mode === paymentFilter;

      let matchesDate = true;
      if (dateRangeFilter === 'Month') {
        const itemDate = new Date(item.donation_date);
        const now = new Date();
        matchesDate =
          itemDate.getMonth() === now.getMonth() &&
          itemDate.getFullYear() === now.getFullYear();
      } else if (dateRangeFilter === 'Year') {
        const itemDate = new Date(item.donation_date);
        const now = new Date();
        matchesDate = itemDate.getFullYear() === now.getFullYear();
      }

      return matchesSearch && matchesPayment && matchesDate;
    });
  }, [donations, searchTerm, paymentFilter, dateRangeFilter]);

  // Statistics
  const stats = useMemo(() => {
    const totalAmount = donations.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const totalCount = donations.length;
    const now = new Date();
    const thisMonthAmount = donations
      .filter((item) => {
        const d = new Date(item.donation_date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    const verifiedStaffCount = donations.filter((item) => item.received_by_employee_id || item.received_by_employee_name).length;

    return {
      totalAmount,
      totalCount,
      thisMonthAmount,
      verifiedStaffCount
    };
  }, [donations]);

  // Dynamic trend data calculated from actual donations
  const trendMonths = useMemo(() => {
    const months: { label: string; amount: number; pct: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      months.push({ label, amount: 0, pct: 0 });
    }

    donations.forEach((d) => {
      const amt = Number(d.amount) || 0;
      if (amt <= 0 || !d.donation_date) return;
      const dDate = new Date(d.donation_date);
      const dLabel = dDate.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      const found = months.find((m) => m.label === dLabel);
      if (found) {
        found.amount += amt;
      }
    });

    const maxAmt = Math.max(...months.map((m) => m.amount), 1);
    return months.map((m) => ({
      ...m,
      pct: m.amount > 0 ? Math.round((m.amount / maxAmt) * 100) : 0
    }));
  }, [donations]);

  // Donut chart payment mode breakdown
  const donutBreakdown = useMemo(() => {
    let upi = 0;
    let bank = 0;
    let cash = 0;

    donations.forEach((d) => {
      const amt = Number(d.amount) || 0;
      if (d.payment_mode === 'UPI') upi += amt;
      else if (d.payment_mode === 'Online / Bank Transfer') bank += amt;
      else if (d.payment_mode === 'Cash') cash += amt;
    });

    const total = upi + bank + cash;
    if (total === 0) {
      return {
        total: 0,
        upiAmount: 0,
        upiPct: 0,
        bankAmount: 0,
        bankPct: 0,
        cashAmount: 0,
        cashPct: 0
      };
    }

    const upiPct = Math.round((upi / total) * 100);
    const bankPct = Math.round((bank / total) * 100);
    const cashPct = Math.max(0, 100 - upiPct - bankPct);

    return {
      total,
      upiAmount: upi,
      upiPct,
      bankAmount: bank,
      bankPct,
      cashAmount: cash,
      cashPct
    };
  }, [donations]);

  // Handle employee selection
  const handleEmployeeChange = (employeeIdStr: string) => {
    if (!employeeIdStr) {
      setFormData((prev) => ({
        ...prev,
        received_by_employee_id: '',
        received_by_employee_name: '',
        received_by_employee_code: '',
        received_by_employee_role: ''
      }));
      return;
    }

    const selected = employees.find((emp) => String(emp.id) === String(employeeIdStr));
    if (selected) {
      setFormData((prev) => ({
        ...prev,
        received_by_employee_id: String(selected.id),
        received_by_employee_name: selected.full_name,
        received_by_employee_code: selected.employee_code || '',
        received_by_employee_role: selected.role || 'Staff'
      }));
    }
  };

  // Handle uploading proof images
  const handleProofImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (formData.proof_images.length + files.length > 4) {
      toastError('You can upload a maximum of 4 proof images.');
      return;
    }

    setUploadingFiles(true);
    try {
      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const res = await api.uploadFile(file);
        if (res && res.fileUrl) {
          uploadedUrls.push(res.fileUrl);
        }
      }

      setFormData((prev) => ({
        ...prev,
        proof_images: [...prev.proof_images, ...uploadedUrls].slice(0, 4)
      }));
      success(`${uploadedUrls.length} proof image(s) uploaded successfully!`);
    } catch (err: any) {
      toastError(err.message || 'Failed to upload proof images');
    } finally {
      setUploadingFiles(false);
      e.target.value = '';
    }
  };

  const removeProofImage = (indexToRemove: number) => {
    setFormData((prev) => ({
      ...prev,
      proof_images: prev.proof_images.filter((_, idx) => idx !== indexToRemove)
    }));
  };

  // Open modal for new donation (Focuses on Donator Details)
  const handleOpenAddModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormData({
      donor_name: '',
      donor_phone: '',
      amount: '',
      donation_date: new Date().toISOString().split('T')[0],
      received_by_employee_id: '',
      received_by_employee_name: 'Charvik Central Office',
      received_by_employee_code: 'HQ',
      received_by_employee_role: 'Office Staff',
      payment_mode: 'Cash',
      notes: '',
      proof_images: []
    });
    setIsModalOpen(true);
  };

  // Open separate modal for "Which employee took amount from whom"
  const handleOpenStaffHandoverModal = (preselectedDonationId?: string | number) => {
    const targetDonation = preselectedDonationId
      ? donations.find((d) => String(d.id) === String(preselectedDonationId))
      : (donations.length > 0 ? donations[0] : null);

    const initialEmp = targetDonation?.received_by_employee_id
      ? employees.find((e) => String(e.id) === String(targetDonation.received_by_employee_id))
      : (employees.length > 0 ? employees[0] : null);

    setHandoverData({
      donation_id: targetDonation ? String(targetDonation.id) : (donations.length > 0 ? String(donations[0].id) : ''),
      received_by_employee_id: initialEmp ? String(initialEmp.id) : (employees.length > 0 ? String(employees[0].id) : ''),
      received_by_employee_name: initialEmp ? initialEmp.full_name : (employees.length > 0 ? employees[0].full_name : ''),
      received_by_employee_code: initialEmp ? (initialEmp.employee_code || '') : (employees.length > 0 ? (employees[0].employee_code || '') : ''),
      received_by_employee_role: initialEmp ? (initialEmp.role || 'Staff') : (employees.length > 0 ? (employees[0].role || 'Staff') : ''),
      handover_date: targetDonation ? targetDonation.donation_date : new Date().toISOString().split('T')[0],
      remarks: targetDonation?.notes || ''
    });
    setIsStaffHandoverModalOpen(true);
  };

  const handleHandoverEmployeeChange = (employeeIdStr: string) => {
    if (!employeeIdStr) {
      setHandoverData((prev) => ({
        ...prev,
        received_by_employee_id: '',
        received_by_employee_name: '',
        received_by_employee_code: '',
        received_by_employee_role: ''
      }));
      return;
    }
    const selected = employees.find((emp) => String(emp.id) === String(employeeIdStr));
    if (selected) {
      setHandoverData((prev) => ({
        ...prev,
        received_by_employee_id: String(selected.id),
        received_by_employee_name: selected.full_name,
        received_by_employee_code: selected.employee_code || '',
        received_by_employee_role: selected.role || 'Staff'
      }));
    }
  };

  const handleSaveStaffHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoverData.donation_id) {
      toastError('Please select which donator contribution to assign.');
      return;
    }
    if (!handoverData.received_by_employee_name) {
      toastError('Please select which employee took the donated amount.');
      return;
    }

    try {
      await api.updateDonation(handoverData.donation_id, {
        received_by_employee_id: handoverData.received_by_employee_id ? Number(handoverData.received_by_employee_id) : null,
        received_by_employee_name: handoverData.received_by_employee_name.trim(),
        received_by_employee_code: handoverData.received_by_employee_code.trim(),
        received_by_employee_role: handoverData.received_by_employee_role.trim(),
        notes: handoverData.remarks ? handoverData.remarks.trim() : undefined
      });
      success(`Successfully recorded: ${handoverData.received_by_employee_name} received this donation!`);
      setIsStaffHandoverModalOpen(false);
      await loadData();
    } catch (err: any) {
      toastError(err.message || 'Failed to update employee handover details');
    }
  };

  // Open modal for editing
  const handleOpenEditModal = (donation: DonationRecord) => {
    setIsEditing(true);
    setEditingId(donation.id);
    setFormData({
      donor_name: donation.donor_name,
      donor_phone: donation.donor_phone || '',
      amount: String(donation.amount),
      donation_date: donation.donation_date,
      received_by_employee_id: donation.received_by_employee_id ? String(donation.received_by_employee_id) : '',
      received_by_employee_name: donation.received_by_employee_name,
      received_by_employee_code: donation.received_by_employee_code || '',
      received_by_employee_role: donation.received_by_employee_role || '',
      payment_mode: donation.payment_mode || 'Cash',
      notes: donation.notes || '',
      proof_images: donation.proof_images || []
    });
    setIsModalOpen(true);
  };

  // Save donation
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.donor_name.trim()) {
      toastError('Please enter the donator name.');
      return;
    }
    const numAmount = parseFloat(formData.amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toastError('Please enter a valid donation amount.');
      return;
    }

    const payload = {
      donor_name: formData.donor_name.trim(),
      donor_phone: formData.donor_phone.trim(),
      amount: numAmount,
      donation_date: formData.donation_date,
      received_by_employee_id: formData.received_by_employee_id ? Number(formData.received_by_employee_id) : null,
      received_by_employee_name: (formData.received_by_employee_name || 'Charvik Central Office').trim(),
      received_by_employee_code: (formData.received_by_employee_code || 'HQ').trim(),
      received_by_employee_role: (formData.received_by_employee_role || 'Staff').trim(),
      payment_mode: formData.payment_mode,
      notes: formData.notes.trim(),
      proof_images: formData.proof_images
    };

    try {
      if (isEditing && editingId) {
        await api.updateDonation(editingId, payload);
        success('Donation record updated successfully!');
      } else {
        await api.createDonation(payload);
        success('New donation recorded successfully!');
      }

      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      toastError(err.message || 'Failed to save donation record');
    }
  };

  // Delete donation
  const handleDelete = async (id: string | number) => {
    try {
      await api.deleteDonation(id);
      success('Donation record archived successfully.');
      setDeleteConfirmId(null);
      await loadData();
    } catch (err: any) {
      toastError(err.message || 'Failed to delete donation');
    }
  };

  // Open Lightbox
  const openLightbox = (images: string[], index = 0) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setIsLightboxOpen(true);
  };

  // Open QR Code Management Modal
  const handleOpenQrModal = () => {
    setQrFormData({ ...qrConfig });
    setIsQrConfigModalOpen(true);
  };

  // Upload or read new QR Code image
  const handleQrFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toastError('Please select a valid image file (PNG, JPG, WebP)');
      return;
    }

    setUploadingQrFile(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result as string;
        try {
          const res = await api.uploadFile(file);
          const finalUrl = res?.url || base64Data;
          setQrFormData((prev) => ({
            ...prev,
            qr_image: finalUrl,
            is_qr_enabled: true
          }));
          success('QR Code image uploaded successfully!');
        } catch {
          setQrFormData((prev) => ({
            ...prev,
            qr_image: base64Data,
            is_qr_enabled: true
          }));
          success('QR Code image attached!');
        } finally {
          setUploadingQrFile(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      toastError(err.message || 'Failed to process QR image');
      setUploadingQrFile(false);
    }
  };

  // Delete QR Code (Removes image and pauses QR)
  const handleDeleteQrCode = () => {
    setQrFormData((prev) => ({
      ...prev,
      qr_image: '',
      is_qr_enabled: false
    }));
    success('QR Code deleted! Payment paused until a new QR is saved.');
  };

  // Reset to default QR Code
  const handleResetDefaultQr = () => {
    setQrFormData({ ...DEFAULT_DONATION_QR_CONFIG });
    success('Restored default Charvik QR Code and bank details.');
  };

  // Save QR Code & Banking Configuration
  const handleSaveQrConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingQr(true);
    try {
      const payloadString = JSON.stringify(qrFormData);
      await api.saveSettings({
        charvik_donation_qr_config: payloadString
      }).catch((err) => {
        console.warn('API saveSettings notice:', err);
      });

      localStorage.setItem('charvik_donation_qr_config', payloadString);
      window.dispatchEvent(new Event('charvik_donation_qr_updated'));
      setQrConfig({ ...qrFormData });
      setIsQrConfigModalOpen(false);
      success('Public Donation QR Code and banking details updated successfully!');
    } catch (err: any) {
      toastError(err.message || 'Failed to save QR configuration');
    } finally {
      setSavingQr(false);
    }
  };

  // Print official donation receipt slip
  const handlePrintSlip = (donation: DonationRecord) => {
    const formattedDate = new Date(donation.donation_date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const slipHtml = `
      <div style="font-family: sans-serif; padding: 20px; max-width: 680px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff;">
        <div style="text-align: center; border-bottom: 2px solid #072346; padding-bottom: 14px; margin-bottom: 18px;">
          <h2 style="margin: 0; color: #072346; font-size: 22px; font-weight: 900; letter-spacing: 0.5px; text-transform: uppercase;">PAYMENT SLIP</h2>
          <p style="margin: 4px 0 0; color: #64748b; font-size: 12px; font-weight: 600;">Official Benefactor Donation & Staff Welfare Remittance Record</p>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px;">
          <tbody>
            <tr>
              <td style="padding: 8px 0; color: #64748b; width: 40%;">Receipt Number:</td>
              <td style="padding: 8px 0; font-weight: bold; font-family: monospace; text-align: right; color: #0f172a;">#DON-${String(donation.id).padStart(5, '0')}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b;">Donation Date:</td>
              <td style="padding: 8px 0; font-weight: bold; text-align: right; color: #0f172a;">${formattedDate}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b;">Donator Name:</td>
              <td style="padding: 8px 0; font-weight: bold; text-align: right; font-size: 14px; color: #072346;">${donation.donor_name}</td>
            </tr>
            ${donation.donor_phone ? `
            <tr>
              <td style="padding: 8px 0; color: #64748b;">Donator Contact:</td>
              <td style="padding: 8px 0; font-weight: bold; text-align: right; color: #0f172a;">${donation.donor_phone}</td>
            </tr>` : ''}
            <tr>
              <td style="padding: 8px 0; color: #64748b;">Received By Staff:</td>
              <td style="padding: 8px 0; font-weight: bold; text-align: right; color: #0f172a;">
                ${donation.received_by_employee_name} 
                ${donation.received_by_employee_code ? `(${donation.received_by_employee_code})` : ''} 
                ${donation.received_by_employee_role ? `• ${donation.received_by_employee_role}` : ''}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b;">Payment Mode:</td>
              <td style="padding: 8px 0; font-weight: bold; text-align: right; color: #0f172a;">${donation.payment_mode || 'Cash'}</td>
            </tr>
            ${donation.notes ? `
            <tr>
              <td style="padding: 8px 0; color: #64748b;">Purpose / Notes:</td>
              <td style="padding: 8px 0; font-weight: 600; text-align: right; color: #334155;">${donation.notes}</td>
            </tr>` : ''}
            <tr style="border-top: 2px dashed #cbd5e1; border-bottom: 2px dashed #cbd5e1;">
              <td style="padding: 14px 0; font-size: 15px; font-weight: bold; color: #142B4A;">Donated Amount:</td>
              <td style="padding: 14px 0; font-size: 20px; font-weight: 900; color: #047857; text-align: right;">₹${Number(donation.amount).toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>
        
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 14px; margin-bottom: 24px; font-size: 11px; color: #64748b;">
          <strong>Acknowledgment:</strong> We gratefully acknowledge receipt of the contribution mentioned above. Recorded on Charvik Staffing Consultancy central ledger.
        </div>

        <div style="display: flex; justify-content: space-between; margin-top: 40px; font-size: 12px; color: #64748b;">
          <div style="text-align: center;">
            <p style="margin: 0; border-top: 1px solid #cbd5e1; padding-top: 6px; width: 180px; font-weight: bold; color: #334155;">Receiving Staff Signature</p>
            <p style="margin: 2px 0 0; font-size: 10px; color: #64748b;">${donation.received_by_employee_name}</p>
          </div>
          <div style="text-align: center;">
            <p style="margin: 0; border-top: 1px solid #cbd5e1; padding-top: 6px; width: 180px; font-weight: bold; color: #072346;">Authorized Signatory</p>
            <p style="margin: 2px 0 0; font-size: 10px; color: #64748b;">Charvik Staffing Consultancy</p>
          </div>
        </div>
      </div>
    `;

    printSheet({
      title: 'PAYMENT SLIP',
      subtitle: `Donation Receipt: #DON-${String(donation.id).padStart(5, '0')} | Donor: ${donation.donor_name}`,
      orientation: 'portrait',
      hideMetaBar: true,
      htmlContent: slipHtml
    });
  };

  // Quick Action: Generate Receipt
  const handleGenerateReceiptQuick = () => {
    if (donations.length > 0) {
      handlePrintSlip(donations[0]);
    } else {
      handleOpenAddModal();
    }
  };

  // Quick Action: Print Comprehensive Donor Report
  const handlePrintDonorReport = () => {
    const totalAmount = donations.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const rowsHtml = donations.map((d) => `
      <tr style="border-bottom: 1px solid #e2e8f0; font-size: 11px;">
        <td style="padding: 10px; font-family: monospace; font-weight: bold; color: #1e293b;">#DON-${String(d.id).padStart(5, '0')}</td>
        <td style="padding: 10px; font-weight: bold; color: #0f172a;">
          ${d.donor_name}
          ${d.donor_phone ? `<div style="font-size: 10px; color: #059669; font-weight: normal; margin-top: 2px;">📞 ${d.donor_phone}</div>` : ''}
        </td>
        <td style="padding: 10px; color: #475569;">${d.notes || '—'}</td>
        <td style="padding: 10px; font-weight: 900; color: #047857; text-align: right;">₹${Number(d.amount).toLocaleString('en-IN')}</td>
        <td style="padding: 10px; color: #64748b;">${new Date(d.donation_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
        <td style="padding: 10px; color: #0f172a;">${d.received_by_employee_name} ${d.received_by_employee_code ? `(${d.received_by_employee_code})` : ''}</td>
        <td style="padding: 10px; text-align: center;"><span style="background: #f1f5f9; padding: 3px 8px; border-radius: 9999px; font-size: 10px; font-weight: bold;">${d.payment_mode || 'Cash'}</span></td>
      </tr>
    `).join('');

    const reportHtml = `
      <div style="font-family: sans-serif; padding: 20px;">
        <div style="text-align: center; border-bottom: 2px solid #0B2545; padding-bottom: 14px; margin-bottom: 20px;">
          <h2 style="margin: 0; color: #0B2545; font-size: 20px; font-weight: 900; text-transform: uppercase;">DONATION & BENEFACTOR CONSOLIDATED REPORT</h2>
          <p style="margin: 4px 0 0; color: #64748b; font-size: 12px;">Official Staff Welfare & Public Charitable Contributions Registry</p>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          <thead>
            <tr style="background: #0B2545; color: #ffffff; text-align: left; font-size: 11px;">
              <th style="padding: 10px;">RECEIPT ID</th>
              <th style="padding: 10px;">DONOR NAME</th>
              <th style="padding: 10px;">PURPOSE</th>
              <th style="padding: 10px; text-align: right;">AMOUNT</th>
              <th style="padding: 10px;">DATE</th>
              <th style="padding: 10px;">RECEIVED BY STAFF</th>
              <th style="padding: 10px; text-align: center;">PAYMENT MODE</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr style="background: #f8fafc; font-weight: bold; border-top: 2px solid #0B2545; font-size: 12px;">
              <td colspan="3" style="padding: 12px; text-align: right;">TOTAL FUNDS RECORDED:</td>
              <td style="padding: 12px; font-size: 14px; color: #047857; font-weight: 900; text-align: right;">₹${totalAmount.toLocaleString('en-IN')}</td>
              <td colspan="3" style="padding: 12px; color: #64748b; text-align: center;">${donations.length} Active Records</td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;

    printSheet({
      title: 'DONATION & BENEFACTOR REPORT',
      subtitle: `Consolidated Charity Registry - ${donations.length} records totaling ₹${totalAmount.toLocaleString('en-IN')}`,
      orientation: 'landscape',
      hideMetaBar: true,
      htmlContent: reportHtml
    });
  };

  // Quick Action: Download Excel Summary
  const handleExportCSV = () => {
    const listToExport = filteredDonations && filteredDonations.length > 0 ? filteredDonations : donations;
    if (listToExport.length === 0) {
      error('No donation records found to export');
      return;
    }

    const calculatedTotal = listToExport.reduce((sum, item) => sum + (Number(item.amount) || 0), 0) || stats.totalAmount || 0;

    const headers = [
      'S.No',
      'Receipt ID',
      'Donor Name',
      'Donator Number',
      'Amount (Rs)',
      'Date',
      'Received By Staff',
      'Staff Code',
      'Staff Role',
      'Payment Mode',
      'Notes / Purpose'
    ];

    const rows = listToExport.map((d, idx) => [
      idx + 1,
      `#DON-${String(d.id).padStart(5, '0')}`,
      d.donor_name || '—',
      d.donor_phone || '—',
      Number(d.amount) || 0,
      d.donation_date || '—',
      d.received_by_employee_name || '—',
      d.received_by_employee_code || '—',
      d.received_by_employee_role || 'Staff',
      d.payment_mode || 'Cash',
      d.notes || '—'
    ]);

    exportTableToExcel({
      title: 'Charvik Charity & Donations Registry',
      subtitle: `Total Donations: ${listToExport.length} | Cumulative Value: ₹ ${calculatedTotal.toLocaleString('en-IN')}`,
      headers,
      rows
    });
    success('Donations summary exported to Excel successfully!');
  };

  const handleExportSingleDonationExcel = (donation: DonationRecord) => {
    const headers = ['Field', 'Details'];
    const rows = [
      ['Receipt Number', `#DON-${String(donation.id).padStart(5, '0')}`],
      ['Date', donation.donation_date],
      ['Donor Name', donation.donor_name],
      ['Donator Number', donation.donor_phone || '—'],
      ['Amount (Rs)', `₹ ${Number(donation.amount).toLocaleString('en-IN')}`],
      ['Payment Mode', donation.payment_mode || 'Cash'],
      ['Received By Staff', `${donation.received_by_employee_name || '—'} (${donation.received_by_employee_code || '—'})`],
      ['Staff Designation', donation.received_by_employee_role || 'Staff'],
      ['Purpose / Cause', donation.notes || 'Charitable Welfare Contribution']
    ];

    exportTableToExcel({
      title: `Official Donation Receipt - DON-${String(donation.id).padStart(5, '0')}`,
      subtitle: `Benefactor: ${donation.donor_name} • Date: ${donation.donation_date} • Amount: ₹ ${Number(donation.amount).toLocaleString('en-IN')}`,
      headers,
      rows
    });
    success(`Donation receipt #${donation.id} exported to Excel!`);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Top Header Banner with Hands Holding Heart in Center */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 overflow-hidden relative">
        {/* Left: Red/rose icon + Title & Subtitle */}
        <div className="flex items-center gap-3.5 shrink-0">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-rose-500 to-red-600 flex items-center justify-center text-white shadow-md shadow-rose-200 shrink-0">
            <HeartHandshake className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              Donation Management
            </h1>
            <p className="text-xs text-slate-500 max-w-sm sm:max-w-md mt-0.5 leading-relaxed">
              Record and manage donations received by staff members with photo proofs. Publicly mirrored on the public website.
            </p>
          </div>
        </div>

        {/* Center: Hands Holding Red Heart Banner Image */}
        <div className="hidden lg:flex items-center justify-center flex-1 max-w-sm h-16 overflow-hidden rounded-xl border border-rose-100/60 shadow-2xs mx-2">
          <img
            src="/assets/donation-hero-banner.jpg"
            alt="Donation Care Hands"
            className="w-full h-full object-cover object-center"
          />
        </div>

        {/* Right: Action Buttons */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Link
            to="/donations"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition-colors shadow-2xs"
            title="Open the Public Donations view"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
            <span>Public Website View</span>
          </Link>

          {/* Public QR Code Management Option */}
          <button
            type="button"
            onClick={handleOpenQrModal}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs font-black shadow-md hover:shadow-lg transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
            title="Edit or Delete Public Website Donation QR Code & Bank Details"
          >
            <QrCode className="w-4 h-4 stroke-[2.5]" />
            <span>Edit / Delete QR Code</span>
          </button>

          {/* SEPARATE OPTION: Add which employee took amount from whom */}
          <button
            type="button"
            onClick={() => handleOpenStaffHandoverModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black shadow-md hover:shadow-lg transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
            title="Record which registered employee received or collected donation money from a donator"
          >
            <UserCheck className="w-4 h-4 stroke-[2.5]" />
            <span>+ Record Staff Received</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white text-xs font-black shadow-md hover:shadow-lg transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>+ Add Donation</span>
          </button>
        </div>
      </div>

      {/* 2. Top 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* TOTAL DONATED FUNDS */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-emerald-500 to-green-600 flex items-center justify-center text-white shadow-sm shadow-emerald-200">
              <IndianRupee className="w-6 h-6 stroke-[2.5]" />
            </div>
            <TrendingUp className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="mt-3">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              TOTAL DONATED FUNDS
            </span>
            <div className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              ₹{stats.totalAmount.toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] font-semibold text-emerald-700 mt-1.5 flex items-center gap-1">
              <Sprout className="w-3.5 h-3.5" /> All time recorded funds
            </p>
          </div>
        </div>

        {/* TOTAL BENEFACTORS */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-sm shadow-blue-200">
              <Users className="w-6 h-6 stroke-[2.5]" />
            </div>
            <Users className="w-5 h-5 text-blue-500" />
          </div>
          <div className="mt-3">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              TOTAL BENEFACTORS
            </span>
            <div className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              {stats.totalCount} Donors
            </div>
            <p className="text-[11px] font-semibold text-blue-700 mt-1.5 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Verified donor contributions
            </p>
          </div>
        </div>

        {/* THIS MONTH */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-purple-500 to-fuchsia-600 flex items-center justify-center text-white shadow-sm shadow-purple-200">
              <Calendar className="w-6 h-6 stroke-[2.5]" />
            </div>
            <BarChart3 className="w-5 h-5 text-purple-500" />
          </div>
          <div className="mt-3">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              THIS MONTH
            </span>
            <div className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              ₹{stats.thisMonthAmount.toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] font-semibold text-purple-700 mt-1.5">
              Active calendar month intake
            </p>
          </div>
        </div>

        {/* STAFF ACCOUNTABILITY */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-sm shadow-amber-200">
              <ShieldCheck className="w-6 h-6 stroke-[2.5]" />
            </div>
            <UserCheck className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-3">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              STAFF ACCOUNTABILITY
            </span>
            <div className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              {stats.verifiedStaffCount} Assigned
            </div>
            <p className="text-[11px] font-semibold text-amber-700 mt-1.5 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Matched with registered crew
            </p>
          </div>
        </div>
      </div>

      {/* 2.5 Public Website Donation Gateway & QR Code Overview */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-4 sm:p-5 rounded-2xl text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-4 border border-indigo-900/50">
        <div className="flex items-center gap-4 w-full md:w-auto">
          {/* QR thumbnail or paused icon */}
          <div className="w-16 h-16 rounded-xl bg-white p-1 shrink-0 flex items-center justify-center shadow-xs overflow-hidden">
            {qrConfig.is_qr_enabled && qrConfig.qr_image ? (
              <img
                src={qrConfig.qr_image}
                alt="Active QR"
                className="w-full h-full object-contain rounded-lg"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 text-center">
                <QrCode className="w-6 h-6 stroke-[1.5]" />
                <span className="text-[8px] font-bold mt-0.5 text-slate-500">PAUSED</span>
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black tracking-wide uppercase text-indigo-300">
                Public Website QR & Bank Gateway
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                qrConfig.is_qr_enabled && qrConfig.qr_image
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              }`}>
                {qrConfig.is_qr_enabled && qrConfig.qr_image ? '● LIVE ON WEBSITE' : '○ QR PAUSED / DELETED'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 mt-1">
              <span>UPI: <strong className="text-white font-mono">{qrConfig.upi_id}</strong></span>
              <span>A/C: <strong className="text-white font-mono">{qrConfig.account_number}</strong></span>
              <span>Bank: <strong className="text-white">{qrConfig.bank_name} ({qrConfig.ifsc_code})</strong></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 w-full md:w-auto justify-end">
          {qrConfig.qr_image && (
            <button
              type="button"
              onClick={async () => {
                if (window.confirm('Are you sure you want to delete / remove the public QR Code? Public website visitors will be shown a notice to use direct bank transfer.')) {
                  handleDeleteQrCode();
                  const updated = { ...qrConfig, qr_image: '', is_qr_enabled: false };
                  const payloadString = JSON.stringify(updated);
                  await api.saveSettings({ charvik_donation_qr_config: payloadString }).catch(() => {});
                  localStorage.setItem('charvik_donation_qr_config', payloadString);
                  window.dispatchEvent(new Event('charvik_donation_qr_updated'));
                  setQrConfig(updated);
                  success('QR Code removed from public website!');
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete QR</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenQrModal}
            className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-black transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit QR & Bank Details</span>
          </button>
        </div>
      </div>

      {/* 3. Middle Section: Analytics & Quick Actions (3 Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Column 1: Donation Trend (~5 cols) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-black text-slate-800 tracking-tight">Donation Trend</h3>
            </div>
            <select
              value={trendPeriod}
              onChange={(e) => setTrendPeriod(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-600 font-semibold cursor-pointer focus:outline-none"
            >
              <option value="6m">Last 6 Months</option>
              <option value="1y">This Year</option>
            </select>
          </div>

          {/* SVG/HTML Bar Chart */}
          <div className="relative pt-6 pb-2">
            {/* Grid Lines with Y-Axis Values */}
            <div className="flex flex-col justify-between h-40 text-[10px] text-slate-400 font-mono">
              <div className="flex items-center w-full border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-14 shrink-0 text-right pr-2">₹1,00,000</span>
                <div className="flex-1 h-px bg-slate-100"></div>
              </div>
              <div className="flex items-center w-full border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-14 shrink-0 text-right pr-2">₹80,000</span>
                <div className="flex-1 h-px bg-slate-100"></div>
              </div>
              <div className="flex items-center w-full border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-14 shrink-0 text-right pr-2">₹60,000</span>
                <div className="flex-1 h-px bg-slate-100"></div>
              </div>
              <div className="flex items-center w-full border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-14 shrink-0 text-right pr-2">₹40,000</span>
                <div className="flex-1 h-px bg-slate-100"></div>
              </div>
              <div className="flex items-center w-full border-b border-dashed border-slate-100 pb-0.5">
                <span className="w-14 shrink-0 text-right pr-2">₹20,000</span>
                <div className="flex-1 h-px bg-slate-100"></div>
              </div>
              <div className="flex items-center w-full border-b border-slate-200 pb-0.5">
                <span className="w-14 shrink-0 text-right pr-2">₹0</span>
                <div className="flex-1 h-px bg-slate-200"></div>
              </div>
            </div>

            {/* Vertical Bars */}
            <div className="absolute inset-x-0 bottom-2 pl-14 pr-2 flex items-end justify-between h-40 gap-2">
              {trendMonths.map((m, idx) => {
                const isLatest = idx === trendMonths.length - 1;
                return (
                  <div key={m.label} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                    {isLatest && (
                      <div className="mb-1.5 flex flex-col items-center">
                        <span className="bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded shadow-sm">
                          ₹{m.amount.toLocaleString('en-IN')}
                        </span>
                        <div className="w-1.5 h-1.5 bg-emerald-600 rotate-45 -mt-0.5"></div>
                      </div>
                    )}
                    <div
                      style={{ height: `${m.pct}%` }}
                      className={`w-full max-w-[34px] rounded-t-lg transition-all duration-500 ${isLatest
                        ? 'bg-blue-600 hover:bg-blue-700 shadow-sm'
                        : 'bg-blue-300/80 hover:bg-blue-400'
                        }`}
                      title={`${m.label}: ₹${m.amount.toLocaleString('en-IN')}`}
                    ></div>
                    <span className={`text-[10px] mt-2 whitespace-nowrap ${isLatest ? 'font-bold text-slate-800' : 'text-slate-500'}`}>
                      {m.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Column 2: Donation by Payment Mode (~4 cols) */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-2">
            <PieChart className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-black text-slate-800 tracking-tight">Donation by Payment Mode</h3>
          </div>

          <div className="flex items-center justify-between gap-3 py-2 flex-1">
            {/* SVG Donut */}
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full transform -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="transparent"
                  stroke="#f1f5f9"
                  strokeWidth="18"
                />
                {/* UPI (Purple) */}
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="transparent"
                  stroke="#8B5CF6"
                  strokeWidth="18"
                  strokeDasharray={`${(donutBreakdown.upiPct / 100) * 276.46} 276.46`}
                  strokeDashoffset="0"
                />
                {/* Online / Bank (Blue) */}
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="transparent"
                  stroke="#0EA5E9"
                  strokeWidth="18"
                  strokeDasharray={`${(donutBreakdown.bankPct / 100) * 276.46} 276.46`}
                  strokeDashoffset={`-${(donutBreakdown.upiPct / 100) * 276.46}`}
                />
                {/* Cash (Amber) */}
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="transparent"
                  stroke="#F59E0B"
                  strokeWidth="18"
                  strokeDasharray={`${(donutBreakdown.cashPct / 100) * 276.46} 276.46`}
                  strokeDashoffset={`-${((donutBreakdown.upiPct + donutBreakdown.bankPct) / 100) * 276.46}`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xs font-black text-slate-900 leading-tight">
                  ₹{donutBreakdown.total.toLocaleString('en-IN')}
                </span>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Total</span>
              </div>
            </div>

            {/* Legend List */}
            <div className="space-y-3 flex-1 text-xs">
              <div className="flex items-start gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-purple-500 mt-1 shrink-0"></span>
                <div>
                  <div className="font-bold text-slate-800 text-[11px]">UPI — ₹{donutBreakdown.upiAmount.toLocaleString('en-IN')} ({donutBreakdown.upiPct}%)</div>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-500 mt-1 shrink-0"></span>
                <div>
                  <div className="font-bold text-slate-800 text-[11px]">Online / Bank Transfer — ₹{donutBreakdown.bankAmount.toLocaleString('en-IN')} ({donutBreakdown.bankPct}%)</div>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 mt-1 shrink-0"></span>
                <div>
                  <div className="font-bold text-slate-800 text-[11px]">Cash — ₹{donutBreakdown.cashAmount.toLocaleString('en-IN')} ({donutBreakdown.cashPct}%)</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Column 3: Quick Actions (~3 cols) */}
        <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-blue-600 fill-blue-600" />
            <h3 className="text-sm font-black text-slate-800 tracking-tight">Quick Actions</h3>
          </div>

          <div className="grid grid-cols-2 gap-2.5 flex-1 items-center">
            {/* Add Donation */}
            <button
              onClick={handleOpenAddModal}
              className="h-20 bg-emerald-50/60 hover:bg-emerald-100/70 border border-emerald-200/80 rounded-xl p-2 flex flex-col items-center justify-center gap-1.5 transition-all text-center cursor-pointer group shadow-2xs"
            >
              <span className="w-6 h-6 rounded-lg bg-emerald-100 group-hover:bg-emerald-200 flex items-center justify-center text-emerald-700 transition-colors">
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              </span>
              <span className="text-[11px] font-black text-slate-800 group-hover:text-emerald-800 leading-tight">Add Donation</span>
            </button>

            {/* Generate Receipt */}
            <button
              onClick={handleGenerateReceiptQuick}
              className="h-20 bg-blue-50/60 hover:bg-blue-100/70 border border-blue-200/80 rounded-xl p-2 flex flex-col items-center justify-center gap-1.5 transition-all text-center cursor-pointer group shadow-2xs"
            >
              <span className="w-6 h-6 rounded-lg bg-blue-100 group-hover:bg-blue-200 flex items-center justify-center text-blue-700 transition-colors">
                <FileText className="w-3.5 h-3.5" />
              </span>
              <span className="text-[11px] font-black text-slate-800 group-hover:text-blue-800 leading-tight">Generate Receipt</span>
            </button>

            {/* Donor Report */}
            <button
              onClick={handlePrintDonorReport}
              className="h-20 bg-purple-50/60 hover:bg-purple-100/70 border border-purple-200/80 rounded-xl p-2 flex flex-col items-center justify-center gap-1.5 transition-all text-center cursor-pointer group shadow-2xs"
            >
              <span className="w-6 h-6 rounded-lg bg-purple-100 group-hover:bg-purple-200 flex items-center justify-center text-purple-700 transition-colors">
                <BarChart3 className="w-3.5 h-3.5" />
              </span>
              <span className="text-[11px] font-black text-slate-800 group-hover:text-purple-800 leading-tight">Donor Report</span>
            </button>

            {/* Download Summary */}
            <button
              onClick={handleExportCSV}
              className="h-20 bg-amber-50/60 hover:bg-amber-100/70 border border-amber-200/80 rounded-xl p-2 flex flex-col items-center justify-center gap-1.5 transition-all text-center cursor-pointer group shadow-2xs"
            >
              <span className="w-6 h-6 rounded-lg bg-amber-100 group-hover:bg-amber-200 flex items-center justify-center text-amber-700 transition-colors">
                <Download className="w-3.5 h-3.5" />
              </span>
              <span className="text-[11px] font-black text-slate-800 group-hover:text-amber-800 leading-tight">Download Summary</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Filters & Search Toolbar with Purple Export Button */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by donor name, receipt ID, or purpose..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          {/* Payment Mode Filter */}
          <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <span className="font-semibold text-[11px]">Mode:</span>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer text-xs"
            >
              <option value="All">All Modes</option>
              <option value="Cash">Cash</option>
              <option value="Online / Bank Transfer">Online / Bank Transfer</option>
              <option value="UPI">UPI</option>
            </select>
          </div>

          {/* Date Period Filter */}
          <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span className="font-semibold text-[11px]">Period:</span>
            <select
              value={dateRangeFilter}
              onChange={(e) => setDateRangeFilter(e.target.value)}
              className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer text-xs"
            >
              <option value="All">All Time</option>
              <option value="Month">This Month</option>
              <option value="Year">This Year</option>
            </select>
          </div>

          {/* Export Button */}
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs hover:shadow transition-colors cursor-pointer"
            title="Download CSV export of all donations"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* 5. Main Table with Solid Navy Blue Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 space-y-3">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs font-semibold">Loading donation records...</p>
          </div>
        ) : filteredDonations.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No Donations Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchTerm || paymentFilter !== 'All'
                ? 'No donation records match your filter criteria. Try resetting the filters.'
                : 'No donations recorded yet. Click the "+ Add Donation" button to record your first donation.'}
            </p>
            {searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setPaymentFilter('All');
                  setDateRangeFilter('All');
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B2545] text-white text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-4">RECEIPT / ID</th>
                  <th className="py-3.5 px-4">DONOR NAME</th>
                  <th className="py-3.5 px-4">PURPOSE / AMOUNT</th>
                  <th className="py-3.5 px-4">DATE</th>
                  <th className="py-3.5 px-4">RECEIVED BY STAFF</th>
                  <th className="py-3.5 px-4">PAYMENT MODE</th>
                  <th className="py-3.5 px-4">PROOF DOCUMENTS</th>
                  <th className="py-3.5 px-4 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredDonations.map((donation) => {
                  const proofCount = donation.proof_images?.length || 0;
                  return (
                    <tr
                      key={donation.id}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      {/* RECEIPT / ID */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200/60">
                          #DON-{String(donation.id).padStart(5, '0')}
                        </span>
                      </td>

                      {/* DONOR NAME */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-rose-500 to-pink-500 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                            {donation.donor_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                              {donation.donor_name}
                            </div>
                            {donation.donor_phone && (
                              <a
                                href={`tel:${donation.donor_phone}`}
                                className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-semibold hover:underline mt-0.5"
                                title="Click to call donator"
                              >
                                <Phone className="w-3 h-3 text-emerald-500" />
                                <span>{donation.donor_phone}</span>
                              </a>
                            )}
                            {donation.notes && (
                              <div className="text-[11px] text-slate-400 truncate max-w-xs" title={donation.notes}>
                                {donation.notes}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* AMOUNT */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-sm font-black text-emerald-600 tracking-tight">
                          ₹{Number(donation.amount).toLocaleString('en-IN')}
                        </div>
                      </td>

                      {/* DATE */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 font-medium">
                        {new Date(donation.donation_date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </td>

                      {/* RECEIVED BY STAFF */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-[11px] shrink-0 border border-blue-100">
                            <User className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 flex items-center gap-1.5">
                              <span>{donation.received_by_employee_name}</span>
                              <button
                                type="button"
                                onClick={() => handleOpenStaffHandoverModal(donation.id)}
                                className="text-[10px] text-blue-600 hover:text-blue-800 font-bold hover:underline cursor-pointer"
                                title="Change or assign which employee took this amount"
                              >
                                (Edit)
                              </button>
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-medium">
                              {donation.received_by_employee_code && (
                                <span className="font-mono bg-slate-100 px-1 rounded">
                                  {donation.received_by_employee_code}
                                </span>
                              )}
                              {donation.received_by_employee_role && (
                                <span className="text-blue-600 font-semibold">
                                  • {donation.received_by_employee_role}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* PAYMENT MODE */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-bold ${donation.payment_mode === 'Cash'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200/80'
                          : donation.payment_mode === 'UPI'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200/80'
                            : 'bg-blue-50 text-blue-700 border border-blue-200/80'
                          }`}>
                          {donation.payment_mode || 'Cash'}
                        </span>
                      </td>

                      {/* PROOF DOCUMENTS */}
                      <td className="py-3.5 px-4">
                        {proofCount > 0 ? (
                          <div className="flex items-center gap-1.5">
                            {donation.proof_images!.slice(0, 3).map((imgUrl, imgIdx) => (
                              <button
                                key={imgIdx}
                                type="button"
                                onClick={() => openLightbox(donation.proof_images!, imgIdx)}
                                className="w-8 h-8 rounded-lg overflow-hidden border border-slate-200 hover:border-blue-500 transition-colors shadow-2xs shrink-0 cursor-pointer relative group/thumb"
                                title="Click to view full image"
                              >
                                <img
                                  src={imgUrl}
                                  alt={`Proof ${imgIdx + 1}`}
                                  className="w-full h-full object-cover group-hover/thumb:scale-110 transition-transform"
                                />
                              </button>
                            ))}
                            {proofCount > 3 && (
                              <button
                                type="button"
                                onClick={() => openLightbox(donation.proof_images!, 3)}
                                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center border border-slate-200 transition-colors shrink-0 cursor-pointer"
                              >
                                +{proofCount - 3}
                              </button>
                            )}
                            <span className="text-[10px] font-bold text-slate-400 ml-1">
                              ({proofCount})
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">No proofs</span>
                        )}
                      </td>

                      {/* ACTIONS */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* View details */}
                          <button
                            type="button"
                            onClick={() => setViewingDonation(donation)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            title="View Full Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Print Receipt Slip */}
                          <button
                            type="button"
                            onClick={() => handlePrintSlip(donation)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Print Official Payment Slip"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(donation)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                            title="Edit Record"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(donation.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete Record"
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
        )}
      </div>

      {/* Add / Edit Donation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-[#142B4A] to-[#1E3A5F] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-rose-300">
                  <HeartHandshake className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black tracking-tight">
                    {isEditing ? 'Edit Donation Record' : 'Record New Donation'}
                  </h3>
                  <p className="text-[11px] text-blue-200">
                    Enter donor particulars, select receiving staff, and upload 3-4 proof photos.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Donator Name */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Donator Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Srikanth Reddy / Vyshnavi Trust"
                      value={formData.donor_name}
                      onChange={(e) => setFormData({ ...formData, donor_name: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs font-semibold text-slate-800"
                    />
                  </div>
                </div>

                {/* Donator Number */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Donator Number <span className="text-slate-400 font-normal">(Mobile)</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      placeholder="e.g. +91 98765 43210"
                      value={formData.donor_phone}
                      onChange={(e) => setFormData({ ...formData, donor_phone: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs font-semibold text-slate-800"
                    />
                  </div>
                </div>

                {/* Donator Given Amount */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Donated Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-500">₹</span>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      placeholder="e.g. 15000"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs font-black text-emerald-600"
                    />
                  </div>
                </div>

                {/* Date */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Donation Date <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="date"
                      required
                      value={formData.donation_date}
                      onChange={(e) => setFormData({ ...formData, donation_date: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs font-semibold text-slate-800"
                    />
                  </div>
                </div>



                {/* Payment Mode */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={formData.payment_mode}
                    onChange={(e: any) => setFormData({ ...formData, payment_mode: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs font-bold text-slate-800 bg-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Online / Bank Transfer">Online / Bank Transfer</option>
                    <option value="UPI">UPI</option>
                  </select>
                </div>

                {/* Notes / Purpose */}
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Purpose / Notes / Event Details
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Pilgrimage charter trip staff appreciation, road safety welfare fund..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs font-medium text-slate-800"
                  />
                </div>

                {/* Proof Option: Upload 3-4 Images */}
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Proof Option: Upload 3-4 Images
                    </label>
                    <span className="text-[11px] font-bold text-blue-600">
                      {formData.proof_images.length} / 4 Images Uploaded
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 mb-2">
                    Upload photos of receipts, bank transfers, or donation handover photos for official verification.
                  </p>

                  {/* Thumbnail Grid */}
                  <div className="grid grid-cols-4 gap-2.5 mb-2.5">
                    {formData.proof_images.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className="relative rounded-xl overflow-hidden border border-slate-200 aspect-square group bg-slate-50 shadow-xs"
                      >
                        <img
                          src={imgUrl}
                          alt={`Proof ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => openLightbox(formData.proof_images, idx)}
                            className="p-1 rounded bg-white text-slate-800 hover:bg-slate-100"
                            title="View"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeProofImage(idx)}
                            className="p-1 rounded bg-rose-600 text-white hover:bg-rose-700"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="absolute bottom-1 left-1 bg-black/70 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                          Proof {idx + 1}
                        </div>
                      </div>
                    ))}

                    {/* Upload Slot if < 4 */}
                    {formData.proof_images.length < 4 && (
                      <label className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl aspect-square flex flex-col items-center justify-center cursor-pointer bg-slate-50/60 hover:bg-blue-50/40 transition-colors">
                        <Upload className="w-5 h-5 text-slate-400 mb-1" />
                        <span className="text-[10px] font-bold text-slate-600 text-center px-1">
                          {uploadingFiles ? 'Uploading...' : '+ Add Image'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleProofImageUpload}
                          disabled={uploadingFiles}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingFiles}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  {isEditing ? 'Save Changes' : 'Record Donation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SEPARATE OPTION MODAL: Which Employee Took Donated Money From Whom
         ========================================================================= */}
      {isStaffHandoverModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-700 via-teal-800 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-emerald-300">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black tracking-tight">
                    Record Staff Receiving & Handover
                  </h3>
                  <p className="text-[11px] text-emerald-200">
                    Record which employee took or collected the donation money from whom
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsStaffHandoverModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveStaffHandover} className="p-6 overflow-y-auto space-y-4">
              {/* Select Donator Contribution (From Whom) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  1. From Whom? (Select Donator Contribution) <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={handoverData.donation_id}
                  onChange={(e) => {
                    const selId = e.target.value;
                    const found = donations.find((d) => String(d.id) === String(selId));
                    setHandoverData((prev) => ({
                      ...prev,
                      donation_id: selId,
                      remarks: found?.notes || prev.remarks
                    }));
                  }}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-xs font-bold text-slate-800 bg-white"
                >
                  <option value="">-- Choose Donator / Contribution Record --</option>
                  {donations.map((d) => (
                    <option key={d.id} value={d.id}>
                      #DON-{String(d.id).padStart(5, '0')} • {d.donor_name} — ₹{Number(d.amount).toLocaleString('en-IN')} ({d.donation_date})
                    </option>
                  ))}
                </select>

                {/* Donator Card Preview */}
                {(() => {
                  const selectedDonation = donations.find((d) => String(d.id) === String(handoverData.donation_id));
                  if (!selectedDonation) return null;
                  return (
                    <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/90 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold text-xs shrink-0">
                          {selectedDonation.donor_name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{selectedDonation.donor_name}</div>
                          <div className="text-[10px] text-slate-500">
                            {selectedDonation.donor_phone ? `📞 ${selectedDonation.donor_phone} • ` : ''}
                            {selectedDonation.payment_mode || 'Cash'}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-black text-emerald-600">
                          ₹{Number(selectedDonation.amount).toLocaleString('en-IN')}
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {selectedDonation.donation_date}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Select Employee Who Took Donated Money */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  2. Which Employee Took The Amount? <span className="text-rose-500">*</span>
                </label>
                <p className="text-[10px] text-slate-500 mb-1.5">
                  Choose the registered driver, captain, helper or staff member who took the donation.
                </p>
                <select
                  required
                  value={handoverData.received_by_employee_id}
                  onChange={(e) => handleHandoverEmployeeChange(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-xs font-bold text-slate-800 bg-white"
                >
                  <option value="">-- Choose Registered Staff Member --</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name} — {emp.employee_code || 'EMP'} ({emp.role})
                    </option>
                  ))}
                </select>

                {/* Employee Preview Badge */}
                {handoverData.received_by_employee_name && (
                  <div className="mt-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                        {handoverData.received_by_employee_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">
                          {handoverData.received_by_employee_name}
                        </div>
                        <div className="text-[10px] text-slate-600 font-medium">
                          {handoverData.received_by_employee_code ? `Code: ${handoverData.received_by_employee_code} • ` : ''}
                          Role: {handoverData.received_by_employee_role}
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-white px-2.5 py-1 rounded-full border border-emerald-200 shadow-2xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified Staff
                    </span>
                  </div>
                )}
              </div>

              {/* Receiving / Handover Date */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  3. Handover / Receiving Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    value={handoverData.handover_date}
                    onChange={(e) => setHandoverData({ ...handoverData, handover_date: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-xs font-semibold text-slate-800"
                  />
                </div>
              </div>

              {/* Handover Remarks */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  4. Staff Handover Remarks / Duty Occasion
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Received on duty at Tirupati corridor; handed over to crew for travel expenses..."
                  value={handoverData.remarks}
                  onChange={(e) => setHandoverData({ ...handoverData, remarks: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-xs font-normal text-slate-800"
                />
              </div>

              {/* Modal Buttons */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsStaffHandoverModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-xs font-bold shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span>Save Staff Handover Record</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white max-w-sm w-full rounded-2xl p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Archive Donation Record?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to remove this donation record? It will no longer appear on the public website.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md cursor-pointer"
              >
                Yes, Archive
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details View Modal */}
      {viewingDonation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-[#0B2545] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-rose-400" />
                <h3 className="text-base font-black">Donation Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingDonation(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Donation Amount</div>
                  <div className="text-2xl font-black text-emerald-600 mt-0.5">
                    ₹{Number(viewingDonation.amount).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Receipt #</div>
                  <div className="font-mono font-bold text-slate-800 text-sm mt-0.5">
                    #DON-{String(viewingDonation.id).padStart(5, '0')}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Donator</div>
                  <div className="font-bold text-slate-900 text-xs mt-0.5">{viewingDonation.donor_name}</div>
                  {viewingDonation.donor_phone && (
                    <a
                      href={`tel:${viewingDonation.donor_phone}`}
                      className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-semibold mt-1 hover:underline"
                    >
                      <Phone className="w-3 h-3 text-emerald-500" />
                      <span>{viewingDonation.donor_phone}</span>
                    </a>
                  )}
                </div>

                <div className="p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Date</div>
                  <div className="font-bold text-slate-900 text-xs mt-0.5">
                    {new Date(viewingDonation.donation_date).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Received By Staff</div>
                  <div className="font-bold text-slate-900 text-xs mt-0.5">
                    {viewingDonation.received_by_employee_name}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {viewingDonation.received_by_employee_code} • {viewingDonation.received_by_employee_role}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Payment Mode</div>
                  <div className="font-bold text-slate-900 text-xs mt-0.5">{viewingDonation.payment_mode || 'Cash'}</div>
                </div>
              </div>

              {viewingDonation.notes && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Notes / Purpose</div>
                  <p className="text-slate-700 text-xs mt-1 leading-relaxed">{viewingDonation.notes}</p>
                </div>
              )}

              {/* Proof Photos */}
              {viewingDonation.proof_images && viewingDonation.proof_images.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Verified Proof Images ({viewingDonation.proof_images.length})
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {viewingDonation.proof_images.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => openLightbox(viewingDonation.proof_images!, idx)}
                        className="rounded-xl overflow-hidden border border-slate-200 aspect-square group shadow-xs cursor-pointer"
                      >
                        <img
                          src={imgUrl}
                          alt={`Proof ${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportSingleDonationExcel(viewingDonation)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Export Excel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintSlip(viewingDonation)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Official Slip
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingDonation(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-700 hover:bg-slate-50 text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manage Public Donation QR Code & Gateway Modal */}
      {isQrConfigModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/30 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
                  <QrCode className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="text-base font-black tracking-tight">
                    Manage Public Donation QR Code & Banking
                  </h3>
                  <p className="text-xs text-indigo-200/80 mt-0.5">
                    Changes immediately reflect on the public website Donations page
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQrConfigModalOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveQrConfig} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Status Toggle & Visibility */}
              <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between">
                <div>
                  <div className="text-xs font-black text-slate-900">QR Code Display Status</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {qrFormData.is_qr_enabled && qrFormData.qr_image
                      ? 'Active: Visitors will see and can scan this QR code.'
                      : 'Paused / Hidden: Visitors will only see direct Bank & UPI details.'}
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qrFormData.is_qr_enabled && !!qrFormData.qr_image}
                    onChange={(e) =>
                      setQrFormData((prev) => ({ ...prev, is_qr_enabled: e.target.checked }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              {/* QR Code Visual Box & Action Buttons */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-5">
                <div className="relative group shrink-0">
                  <div className="w-36 h-36 bg-white rounded-2xl border-2 border-slate-200 p-2 flex items-center justify-center shadow-xs overflow-hidden">
                    {qrFormData.qr_image ? (
                      <img
                        src={qrFormData.qr_image}
                        alt="QR Code Preview"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-400 text-center p-2">
                        <QrCode className="w-8 h-8 stroke-[1.5] text-slate-300 mb-1" />
                        <span className="text-[10px] font-bold text-slate-500">No QR Code Image</span>
                        <span className="text-[9px] text-slate-400">Upload or reset below</span>
                      </div>
                    )}
                  </div>
                  {uploadingQrFile && (
                    <div className="absolute inset-0 bg-black/60 rounded-2xl flex flex-col items-center justify-center text-white text-xs font-bold gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-white" />
                      <span>Uploading...</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 w-full space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                      Upload New QR Image File
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs cursor-pointer inline-flex items-center gap-1.5 transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Browse QR Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleQrFileUpload}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleResetDefaultQr}
                        className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                        title="Restore original Charvik QR image"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                        <span>Reset Default</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                      Or Image URL / Path
                    </label>
                    <input
                      type="text"
                      value={qrFormData.qr_image}
                      onChange={(e) =>
                        setQrFormData((prev) => ({
                          ...prev,
                          qr_image: e.target.value,
                          is_qr_enabled: e.target.value.trim().length > 0
                        }))
                      }
                      placeholder="/charvik-donation-qr.png or https://..."
                      className="w-full text-xs font-mono px-3 py-2 bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {qrFormData.qr_image && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={handleDeleteQrCode}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                        <span>Delete Current QR Code</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Banking & UPI Particulars */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider pb-1 border-b border-slate-100 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Associated Bank & UPI Account Particulars</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* UPI ID */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                      UPI ID / Mobile Pay
                    </label>
                    <input
                      type="text"
                      required
                      value={qrFormData.upi_id}
                      onChange={(e) =>
                        setQrFormData((prev) => ({ ...prev, upi_id: e.target.value }))
                      }
                      placeholder="e.g. 9505151527@ybl"
                      className="w-full text-xs font-mono font-bold px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Account Number */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                      Account Number
                    </label>
                    <input
                      type="text"
                      required
                      value={qrFormData.account_number}
                      onChange={(e) =>
                        setQrFormData((prev) => ({ ...prev, account_number: e.target.value }))
                      }
                      placeholder="e.g. 50200095051515"
                      className="w-full text-xs font-mono font-bold px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Bank Name */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      required
                      value={qrFormData.bank_name}
                      onChange={(e) =>
                        setQrFormData((prev) => ({ ...prev, bank_name: e.target.value }))
                      }
                      placeholder="e.g. HDFC Bank"
                      className="w-full text-xs font-semibold px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* IFSC Code */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                      IFSC Code
                    </label>
                    <input
                      type="text"
                      required
                      value={qrFormData.ifsc_code}
                      onChange={(e) =>
                        setQrFormData((prev) => ({ ...prev, ifsc_code: e.target.value }))
                      }
                      placeholder="e.g. HDFC0000542"
                      className="w-full text-xs font-mono font-bold px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Account Holder Name */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      value={qrFormData.account_holder || ''}
                      onChange={(e) =>
                        setQrFormData((prev) => ({ ...prev, account_holder: e.target.value }))
                      }
                      placeholder="Charvik Staffing Consultancy"
                      className="w-full text-xs font-semibold px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* WhatsApp Support Number */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                      WhatsApp Screenshot Receipt Number
                    </label>
                    <input
                      type="text"
                      required
                      value={qrFormData.whatsapp_number}
                      onChange={(e) =>
                        setQrFormData((prev) => ({ ...prev, whatsapp_number: e.target.value }))
                      }
                      placeholder="e.g. +91 9505151527"
                      className="w-full text-xs font-semibold px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsQrConfigModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-700 hover:bg-slate-50 text-xs cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingQr}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
                >
                  {savingQr ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save QR & Bank Gateway</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Carousel Modal */}
      {isLightboxOpen && lightboxImages.length > 0 && (
        <div className="fixed inset-0 z-60 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <span className="text-xs text-white/80 font-bold">
              {lightboxIndex + 1} / {lightboxImages.length}
            </span>
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="max-w-4xl max-h-[80vh] w-full flex items-center justify-center relative">
            <img
              src={lightboxImages[lightboxIndex]}
              alt={`Proof Document ${lightboxIndex + 1}`}
              className="max-h-[75vh] max-w-full object-contain rounded-lg shadow-2xl"
            />
          </div>

          {lightboxImages.length > 1 && (
            <div className="flex items-center gap-3 mt-4">
              <button
                type="button"
                onClick={() => setLightboxIndex((prev) => (prev > 0 ? prev - 1 : lightboxImages.length - 1))}
                className="px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setLightboxIndex((prev) => (prev < lightboxImages.length - 1 ? prev + 1 : 0))}
                className="px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DonationManagement;
