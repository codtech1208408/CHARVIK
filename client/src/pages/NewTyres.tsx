import { getSavedCharvikCompanyDetails, type CharvikCompanyDetails } from '../utils/charvikCompanyDetails';

import React, { useState, useEffect, useMemo } from 'react';

import {
  Package,
  Plus,
  Search,
  Filter,
  Trash2,
  Edit,
  Save,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Upload,
  Calendar,
  Gauge,
  Tag,
  Building,
  DollarSign,
  Bus,
  RefreshCw,
  Eye,
  FileText,
  Image as ImageIcon,
  Check,
  Receipt,
  X,
  Disc,
  Printer,
  FileSpreadsheet
} from 'lucide-react';
import { api } from '../services/api';
import { BASE_FLEET_BUSES, BASE_FLEET_MAINTENANCE_BUSES } from '../services/seedData';
import { Modal } from '../components/common/Modal';
import { useToast } from '../components/common/Toast';
import { SearchableSelect, type SearchOption } from '../components/common/SearchableSelect';
import { PrintButton } from '../components/common/PrintButton';
import { printSheet } from '../utils/printSheet';
import { exportTableToExcel } from '../utils/exportToExcel';
import type { Bus as BusType } from '../types';

const normalizeVeh = (str?: string) => (str || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();

interface NewTyre {
  id: number;
  purchase_date: string;
  vehicle_number?: string;
  starting_km?: number | string;
  total_km?: number | string;
  quantity: number;
  tyre_serial_number: string;
  km?: number | string;
  present_km?: number | string;
  running_km?: number | string;
  brand: string;
  size: string;
  model?: string;
  supplier?: string;
  invoice_number?: string;
  purchase_cost?: number | string;
  status?: 'In Stock' | 'Allocated' | 'Scrapped';
  allocated_bus_id?: number;
  allocated_bus_number?: string;
  allocated_wheel_position?: string;
  notes?: string;
  tyre_photo_url?: string;
  invoice_photo_url?: string;
  created_at?: string;
}

export const NewTyres: React.FC = () => {
  const { success, error } = useToast();

  const [buses, setBuses] = useState<BusType[]>([]);
  const [newTyres, setNewTyres] = useState<NewTyre[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('All');

  // Modals
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [companyDetails, setCompanyDetails] = useState<CharvikCompanyDetails>(getSavedCharvikCompanyDetails());

  const [editingTyre, setEditingTyre] = useState<NewTyre | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState<any>({
    purchase_date: new Date().toISOString().split('T')[0],
    vehicle_number: '',
    total_km: '',
    quantity: 1,
    tyre_serial_number: '',
    brand: 'MRF',
    size: '295/80 R22.5',
    supplier: '',
    notes: '',
    tyre_photo_url: '',
    invoice_photo_url: ''
  });

  useEffect(() => {
    loadData();

    // 1. Direct event listener for live KM updates from Daily Vehicle Checkup or Odometer update
    const handleBusKmUpdated = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail && detail.km) {
        const updateKm = Number(detail.km);
        const targetVeh = normalizeVeh(detail.vehicle_number);
        const targetBusId = detail.bus_id ? Number(detail.bus_id) : null;

        // Immediately update buses in state so UI updates with 0 lag
        setBuses((prevBuses) =>
          prevBuses.map((b) => {
            const bReg = normalizeVeh(b.registration_number || b.bus_number);
            if ((targetBusId && Number(b.id) === targetBusId) || (targetVeh && bReg === targetVeh)) {
              return {
                ...b,
                latest_checkup_km: updateKm,
                current_odometer_km: updateKm
              };
            }
            return b;
          })
        );

        // Immediately update new tyres in state
        setNewTyres((prevTyres) =>
          prevTyres.map((t) => {
            const tVeh = normalizeVeh(t.vehicle_number || t.allocated_bus_number);
            if ((targetBusId && Number(t.allocated_bus_id) === targetBusId) || (targetVeh && tVeh === targetVeh)) {
              const sKm = Number(t.starting_km ?? t.km) || 0;
              return {
                ...t,
                present_km: updateKm,
                total_km: sKm + updateKm,
                running_km: updateKm >= sKm ? updateKm - sKm : updateKm
              };
            }
            return t;
          })
        );
      }
      loadData();
    };

    // 2. Storage event listener for cross-tab sync
    const handleStorageChange = (e: StorageEvent) => {
      if (
        e.key === 'charvik_inspections_data' ||
        e.key === 'charvik_cache_buses' ||
        e.key === 'charvik_buses_data' ||
        e.key === 'charvik_new_tyres_data'
      ) {
        loadData();
      }
    };

    window.addEventListener('charvik_bus_km_updated', handleBusKmUpdated);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('charvik_bus_km_updated', handleBusKmUpdated);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [tyresData, busesData, checkupsData, tasksData] = await Promise.all([
        api.getNewTyres().catch(() => []),
        api.getBuses().catch(() => []),
        api.getBusConditions().catch(() => []),
        api.getTasks().catch(() => [])
      ]);

      // 1. Gather all buses from API, localStorage, baseline seed data, checkups, and trip tasks
      const seedBuses = [...BASE_FLEET_BUSES, ...BASE_FLEET_MAINTENANCE_BUSES];
      let storedBuses: any[] = [];
      try {
        const raw = localStorage.getItem('charvik_buses_data') || localStorage.getItem('charvik_cache_buses');
        if (raw) storedBuses = JSON.parse(raw);
      } catch { }

      const fallbackVehiclesFromCheckups = (Array.isArray(checkupsData) ? checkupsData : [])
        .map((c: any) => ({
          id: c.bus_id || c.id,
          registration_number: c.registration_number || c.bus_number || c.vehicle_number || '',
          bus_number: c.bus_number || c.registration_number || c.vehicle_number || '',
          current_odometer_km: c.odometer_km || c.starting_km || 0
        }));
      const fallbackVehiclesFromTasks = (Array.isArray(tasksData) ? tasksData : [])
        .map((t: any) => ({
          id: t.bus_id || t.id,
          registration_number: t.vehicle_number || t.registration_number || '',
          bus_number: t.vehicle_number || t.bus_number || ''
        }));

      const busMap = new Map<string, any>();
      [
        ...seedBuses,
        ...(Array.isArray(storedBuses) ? storedBuses : []),
        ...(Array.isArray(busesData) ? busesData : []),
        ...fallbackVehiclesFromCheckups,
        ...fallbackVehiclesFromTasks
      ].forEach((b: any) => {
        if (!b) return;
        const rawReg = (b.registration_number || b.bus_number || '').split('(')[0].trim();
        const normKey = normalizeVeh(rawReg);
        if (normKey) {
          const prev = busMap.get(normKey) || {};
          busMap.set(normKey, {
            ...prev,
            ...b,
            registration_number: rawReg || prev.registration_number,
            bus_number: rawReg || prev.bus_number
          });
        }
      });

      // 2. Aggregate all inspection records from both local storage & backend
      let localInspections: any[] = [];
      try {
        const raw = localStorage.getItem('charvik_inspections_data');
        if (raw) localInspections = JSON.parse(raw);
      } catch { }

      const allInspections = [
        ...(Array.isArray(localInspections) ? localInspections : []),
        ...(Array.isArray(checkupsData) ? checkupsData : [])
      ];

      // Sort inspections so latest is first
      allInspections.sort((a: any, b: any) => {
        const timeA = new Date(a.inspection_date || a.created_at || a.date || 0).getTime();
        const timeB = new Date(b.inspection_date || b.created_at || b.date || 0).getTime();
        if (timeB !== timeA) return timeB - timeA;
        return (Number(b.id) || 0) - (Number(a.id) || 0);
      });

      // 3. For each bus in busMap, compute effective checkup KM
      const allBusesList = Array.from(busMap.values());
      const enrichedBuses = allBusesList.map((b: any) => {
        const bReg = normalizeVeh(b.registration_number || b.bus_number);
        const bId = Number(b.id);

        const latestCheckup = allInspections.find((c: any) => {
          if (!c) return false;
          if (bId && c.bus_id && Number(c.bus_id) === bId) return true;
          const cReg = normalizeVeh(c.registration_number || c.bus_number || c.vehicle_number);
          return Boolean(bReg && cReg && bReg === cReg);
        });

        const checkupKm = Number(latestCheckup?.starting_km || latestCheckup?.odometer_km || latestCheckup?.closing_km || 0);
        const busOdoKm = Number(b.current_odometer_km || b.starting_km || b.odometer_km || 0);
        const effectiveKm = Math.max(checkupKm, busOdoKm);
        const checkupDate = latestCheckup?.inspection_date || latestCheckup?.date || null;

        return {
          ...b,
          latest_checkup_km: effectiveKm,
          current_odometer_km: effectiveKm,
          latest_checkup_date: checkupDate
        };
      });

      // Sort buses alphabetically by registration number
      enrichedBuses.sort((a, b) => (a.registration_number || '').localeCompare(b.registration_number || ''));

      // 4. Enrich tyres data with latest vehicle KM
      let deletedTyreIds = new Set<string>();
      try {
        const delRaw = localStorage.getItem('charvik_deleted_new_tyres');
        if (delRaw) deletedTyreIds = new Set(JSON.parse(delRaw).map(String));
      } catch { }

      const dummyTyreSerials = new Set([
        'MRF-NEW-901', 'APO-NEW-902', 'JKT-NEW-903', 'CEAT-NEW-904',
        'MRF-2026-001', 'MRF-2026-002', 'MRF-2026-003',
        'APO-2026-103', 'APO-2026-104', 'APO-2026-105', 'APO-2026-106'
      ]);

      const filteredRawTyres = (tyresData || []).filter((t: any) => {
        if (!t) return false;
        if (deletedTyreIds.has(String(t.id))) return false;
        if (dummyTyreSerials.has((t.tyre_serial_number || '').trim())) return false;
        return true;
      });

      const enrichedTyres = filteredRawTyres.map((t: any) => {
        const tVeh = normalizeVeh(t.vehicle_number || t.allocated_bus_number);
        const tBusId = Number(t.allocated_bus_id);

        const matchedBus = enrichedBuses.find((b: any) => {
          if (tBusId && Number(b.id) === tBusId) return true;
          const bReg = normalizeVeh(b.registration_number || b.bus_number);
          return Boolean(tVeh && bReg && tVeh === bReg);
        });

        const busKm = Number((matchedBus as any)?.latest_checkup_km || matchedBus?.current_odometer_km || 0);
        const sKm = Number(t.starting_km ?? t.km) || 0;
        const rawPresentKm = Number(t.present_km) || 0;
        const effectivePresentKm = busKm > 0 ? busKm : rawPresentKm;
        const effectiveTotalKm = sKm + effectivePresentKm;

        return {
          ...t,
          latest_checkup_date: (matchedBus as any)?.latest_checkup_date || null,
          present_km: effectivePresentKm > 0 ? effectivePresentKm : (t.present_km || 0),
          total_km: effectiveTotalKm > 0 ? effectiveTotalKm : (t.total_km || 0),
          running_km: effectivePresentKm >= sKm ? effectivePresentKm - sKm : effectivePresentKm
        };
      });

      setNewTyres(enrichedTyres);
      setBuses(enrichedBuses);
    } catch (err: any) {
      error(err.message || 'Failed to load new tyre inventory');
    } finally {
      setLoading(false);
    }
  };

  const handleVehicleChange = (vNumber: string) => {
    const cleanReg = (vNumber || '').split('(')[0].trim().toUpperCase();
    const matchedBus = buses.find((b) => {
      const bReg = normalizeVeh(b.registration_number || b.bus_number);
      return bReg === normalizeVeh(cleanReg) || String(b.id) === cleanReg;
    });
    const busKm = Number((matchedBus as any)?.latest_checkup_km || matchedBus?.current_odometer_km || 0);

    setFormData((prev: any) => {
      const sKm = Number(prev.starting_km) || 0;
      const pKm = busKm > 0 ? busKm : (Number(prev.present_km) || 0);
      return {
        ...prev,
        vehicle_number: matchedBus?.registration_number || cleanReg,
        allocated_bus_id: matchedBus ? matchedBus.id : prev.allocated_bus_id,
        allocated_bus_number: matchedBus?.registration_number || cleanReg,
        present_km: pKm > 0 ? pKm : '',
        total_km: (sKm + pKm) > 0 ? (sKm + pKm) : ''
      };
    });
  };

  const handleOpenAdd = () => {
    setEditingTyre(null);
    const firstBus = buses.length > 0 ? buses[0] : null;
    const initialReg = firstBus ? (firstBus.registration_number || firstBus.bus_number || '').split('(')[0].trim() : '';
    const initialKm = firstBus ? Number((firstBus as any)?.latest_checkup_km || firstBus?.current_odometer_km || 0) : 0;

    setFormData({
      purchase_date: new Date().toISOString().split('T')[0],
      vehicle_number: initialReg,
      allocated_bus_id: firstBus ? firstBus.id : undefined,
      allocated_bus_number: initialReg,
      starting_km: 0,
      present_km: initialKm > 0 ? initialKm : '',
      total_km: initialKm > 0 ? initialKm : '',
      quantity: 1,
      tyre_serial_number: '',
      brand: 'MRF',
      size: '295/80 R22.5',
      supplier: '',
      notes: '',
      tyre_photo_url: '',
      invoice_photo_url: ''
    });
    setIsAddEditModalOpen(true);
  };

  const handleOpenEdit = (t: NewTyre) => {
    setEditingTyre(t);
    const tVeh = normalizeVeh(t.vehicle_number || t.allocated_bus_number);
    const matchedBus = buses.find(b =>
      (t.allocated_bus_id && Number(b.id) === Number(t.allocated_bus_id)) ||
      (tVeh && normalizeVeh(b.registration_number || b.bus_number) === tVeh)
    );
    const cleanVehicle = (matchedBus?.registration_number || t.vehicle_number || t.allocated_bus_number || (t.allocated_bus_id ? `Bus #${t.allocated_bus_id}` : '') || '').split('(')[0].trim();
    const busKm = Number((matchedBus as any)?.latest_checkup_km || matchedBus?.current_odometer_km || 0);
    const sKm = Number(t.starting_km ?? t.km) || 0;
    const pKm = busKm > 0 ? busKm : (Number(t.present_km) || 0);
    const totKm = sKm + pKm;

    setFormData({
      purchase_date: t.purchase_date || new Date().toISOString().split('T')[0],
      vehicle_number: cleanVehicle,
      allocated_bus_id: t.allocated_bus_id || (matchedBus ? matchedBus.id : undefined),
      allocated_bus_number: cleanVehicle,
      starting_km: sKm,
      present_km: pKm > 0 ? pKm : '',
      total_km: totKm > 0 ? totKm : '',
      quantity: t.quantity || 1,
      tyre_serial_number: t.tyre_serial_number || '',
      brand: t.brand || 'MRF',
      size: t.size || '295/80 R22.5',
      supplier: t.supplier || '',
      notes: t.notes || '',
      tyre_photo_url: t.tyre_photo_url || '',
      invoice_photo_url: t.invoice_photo_url || ''
    });
    setIsAddEditModalOpen(true);
  };

  const handleSaveTyre = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e && e.preventDefault) e.preventDefault();

    let currentUser: any = null;
    try {
      const rawUser = localStorage.getItem('charvik_user');
      if (rawUser) currentUser = JSON.parse(rawUser);
    } catch { }
    const isUserAdmin = Boolean(
      currentUser?.role?.toLowerCase()?.includes('admin') ||
      (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin'))
    );

    const tyreNum = (formData.tyre_serial_number || '').trim();
    if (!tyreNum) {
      if (!isUserAdmin) {
        error('Please enter a Tyre Number');
        return;
      }
      formData.tyre_serial_number = `TYRE-${Math.floor(100000 + Math.random() * 900000)}`;
    }

    const vehNum = (formData.vehicle_number || '').trim();
    if (!vehNum) {
      error('Please select a Vehicle Number');
      return;
    }

    const cleanVehicle = (formData.vehicle_number || '').split('(')[0].trim().toUpperCase();
    const matchedBus = buses.find((b) => normalizeVeh(b.registration_number || b.bus_number) === normalizeVeh(cleanVehicle));
    const sKm = Number(formData.starting_km) || 0;
    const pKm = Number(formData.present_km) || 0;
    const totalKmVal = sKm + pKm;

    const payload = {
      ...formData,
      vehicle_number: cleanVehicle,
      allocated_bus_id: matchedBus ? matchedBus.id : formData.allocated_bus_id,
      allocated_bus_number: cleanVehicle,
      starting_km: sKm,
      km: sKm,
      present_km: pKm,
      running_km: pKm >= sKm ? pKm - sKm : pKm,
      total_km: totalKmVal,
      status: cleanVehicle && cleanVehicle !== '—' && cleanVehicle !== '-' ? 'Allocated' : 'In Stock'
    };

    try {
      setSaving(true);
      let res: any = null;
      if (editingTyre) {
        res = await api.updateNewTyre(editingTyre.id, payload);
        success('Tyre record updated successfully!');
      } else {
        res = await api.createNewTyre(payload);
        success('New tyre registered with vehicle!');
      }

      // Immediately reflect newly created/edited tyre in local React state
      const recordId = editingTyre?.id || res?.id || Date.now();
      const updatedItem = { ...payload, id: recordId };
      setNewTyres((prev) => {
        if (editingTyre) {
          return prev.map((t) => (t.id === editingTyre.id ? updatedItem : t));
        } else {
          return [updatedItem, ...prev.filter((t) => t.id !== recordId)];
        }
      });

      setIsAddEditModalOpen(false);
      await loadData();
    } catch (err: any) {
      error(err.message || 'Failed to save new tyre');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number | string) => {
    if (!window.confirm('Are you sure you want to delete this tyre stock record?')) return;
    try {
      setNewTyres((prev) => prev.filter((t) => String(t.id) !== String(id)));
      await api.deleteNewTyre(id);
      success('Tyre record deleted!');
      loadData();
    } catch (err: any) {
      error(err.message || 'Failed to delete tyre');
      loadData();
    }
  };

  // Print Full New Tyres Sheet
  const handlePrintSheet = () => {
    printSheet({
      title: 'CHARVIK NEW TYRES INVENTORY & ALLOTMENT REPORT',
      subtitle: `Total Tyres: ${filteredTyres.length} | Fleet Vehicles: ${stats.uniqueVehicles} | Cumulative Mileage: ${stats.totalKm.toLocaleString('en-IN')} KM`,
      elementId: 'new-tyres-table-wrap',
      orientation: 'landscape'
    });
  };

  // Export Table to Excel / CSV
  const handleExportExcel = () => {
    exportTableToExcel({
      elementId: 'new-tyres-table-wrap',
      title: 'Charvik New Tyres Inventory Report',
      subtitle: `Exported on ${new Date().toLocaleDateString('en-IN')}`
    });
  };

  // Print Single Tyre Allotment Slip / Record
  const handlePrintSingleTyre = (t: NewTyre) => {
    const tVeh = (t.vehicle_number || t.allocated_bus_number || '—').split('(')[0].trim();
    const sKm = Number(t.starting_km ?? t.km) || 0;
    const pKm = Number(t.present_km) || 0;
    const totKm = sKm + pKm;

    const html = `
      <div style="padding: 12px; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a;">
        <div style="border: 2px solid #0056b3; border-radius: 8px; padding: 16px; background: #ffffff;">
          <div style="border-bottom: 2px solid #0056b3; padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
            <div>
              <h2 style="margin: 0; font-size: 16px; font-weight: 900; color: #072346; text-transform: uppercase;">
                TYRE ALLOTMENT & INVENTORY RECORD SLIP
              </h2>
              <p style="margin: 2px 0 0 0; font-size: 11px; color: #64748b; font-weight: 600;">
                Official Charvik Fleet &amp; Workshop Spare Parts Management
              </p>
            </div>
            <div style="text-align: right;">
              <span style="font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase;">Tyre Record ID</span>
              <div style="font-size: 14px; font-weight: 900; color: #0056b3;">#${t.id}</div>
            </div>
          </div>

          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 11px;">
            <tr>
              <td style="padding: 8px; font-weight: bold; background: #f8fafc; border: 1px solid #cbd5e1; width: 25%;">Tyre Serial Number</td>
              <td style="padding: 8px; font-weight: 900; font-family: monospace; border: 1px solid #cbd5e1; width: 25%; font-size: 12px; color: #0f172a;">${t.tyre_serial_number}</td>
              <td style="padding: 8px; font-weight: bold; background: #f8fafc; border: 1px solid #cbd5e1; width: 25%;">Purchase Date</td>
              <td style="padding: 8px; font-weight: bold; border: 1px solid #cbd5e1; width: 25%;">${t.purchase_date || '—'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; font-weight: bold; background: #f8fafc; border: 1px solid #cbd5e1;">Allocated Vehicle</td>
              <td style="padding: 8px; font-weight: 900; border: 1px solid #cbd5e1; color: #0056b3;">${tVeh}</td>
              <td style="padding: 8px; font-weight: bold; background: #f8fafc; border: 1px solid #cbd5e1;">Brand &amp; Size</td>
              <td style="padding: 8px; font-weight: bold; border: 1px solid #cbd5e1;">${t.brand || 'MRF'} ${t.size ? `(${t.size})` : ''}</td>
            </tr>
            <tr>
              <td style="padding: 8px; font-weight: bold; background: #f8fafc; border: 1px solid #cbd5e1;">Starting KM (Fitting)</td>
              <td style="padding: 8px; font-family: monospace; font-weight: bold; border: 1px solid #cbd5e1;">${sKm > 0 ? `${sKm.toLocaleString('en-IN')} KM` : '0 KM'}</td>
              <td style="padding: 8px; font-weight: bold; background: #f8fafc; border: 1px solid #cbd5e1;">Present Running KM</td>
              <td style="padding: 8px; font-family: monospace; font-weight: bold; border: 1px solid #cbd5e1; color: #4338ca;">${pKm > 0 ? `${pKm.toLocaleString('en-IN')} KM` : '0 KM'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; font-weight: bold; background: #f8fafc; border: 1px solid #cbd5e1;">Cumulative Total KM</td>
              <td style="padding: 8px; font-family: monospace; font-weight: 900; border: 1px solid #cbd5e1; color: #059669; font-size: 13px;">${totKm > 0 ? `${totKm.toLocaleString('en-IN')} KM` : '0 KM'}</td>
              <td style="padding: 8px; font-weight: bold; background: #f8fafc; border: 1px solid #cbd5e1;">Supplier / Dealer</td>
              <td style="padding: 8px; border: 1px solid #cbd5e1;">${t.supplier || '—'}</td>
            </tr>
            ${t.notes ? `
            <tr>
              <td style="padding: 8px; font-weight: bold; background: #f8fafc; border: 1px solid #cbd5e1;">Supervisor Notes</td>
              <td colspan="3" style="padding: 8px; border: 1px solid #cbd5e1;">${t.notes}</td>
            </tr>
            ` : ''}
          </table>

          <div style="display: flex; justify-content: space-between; margin-top: 36px; padding-top: 12px; border-top: 1px solid #cbd5e1; font-size: 10px;">
            <div style="text-align: center;">
              <div style="border-bottom: 1px solid #475569; width: 140px; margin-bottom: 4px;"></div>
              <span style="font-weight: bold; color: #475569;">Workshop In-Charge</span>
            </div>
            <div style="text-align: center;">
              <div style="border-bottom: 1px solid #475569; width: 140px; margin-bottom: 4px;"></div>
              <span style="font-weight: bold; color: #475569;">Fleet Operations Manager</span>
            </div>
          </div>
        </div>
      </div>
    `;

    printSheet({
      title: `Tyre Allotment Slip - ${t.tyre_serial_number}`,
      htmlContent: html,
      orientation: 'portrait',
      hideMetaBar: true
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'tyre_photo_url' | 'invoice_photo_url') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev: any) => ({ ...prev, [field]: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const vehicleOptions = useMemo(() => {
    const set = new Set<string>();
    buses.forEach((b) => {
      const reg = (b.registration_number || b.bus_number || '').split('(')[0].trim();
      if (reg) set.add(reg);
    });
    newTyres.forEach((t) => {
      const reg = (t.vehicle_number || t.allocated_bus_number || '').split('(')[0].trim();
      if (reg) set.add(reg);
    });
    return Array.from(set).sort();
  }, [buses, newTyres]);

  // Searchable bus options for Add / Edit Tyre Modal
  const busSearchOptions: SearchOption[] = useMemo(() => {
    const seen = new Set<string>();
    const options: SearchOption[] = [];

    buses.forEach((b: any) => {
      const reg = (b.registration_number || b.bus_number || '').split('(')[0].trim();
      if (reg && !seen.has(reg)) {
        seen.add(reg);
        options.push({
          value: reg,
          label: reg,
          badge: b.depot_location || undefined
        });
      }
    });

    newTyres.forEach((t: any) => {
      const reg = (t.vehicle_number || t.allocated_bus_number || '').split('(')[0].trim();
      if (reg && !seen.has(reg)) {
        seen.add(reg);
        options.push({
          value: reg,
          label: reg
        });
      }
    });

    if (formData.vehicle_number) {
      const cur = (formData.vehicle_number || '').split('(')[0].trim();
      if (cur && !seen.has(cur)) {
        seen.add(cur);
        options.push({
          value: cur,
          label: cur
        });
      }
    }

    return options;
  }, [buses, newTyres, formData.vehicle_number]);

  const filteredTyres = useMemo(() => {
    return newTyres.filter((t) => {
      const q = searchQuery.toLowerCase();
      const vNumber = (t.vehicle_number || t.allocated_bus_number || (t.allocated_bus_id ? (buses.find(b => b.id === t.allocated_bus_id)?.registration_number || `Bus #${t.allocated_bus_id}`) : '') || '').split('(')[0].trim().toLowerCase();
      const matchSearch =
        !q ||
        (t.tyre_serial_number || '').toLowerCase().includes(q) ||
        (t.brand || '').toLowerCase().includes(q) ||
        (t.size || '').toLowerCase().includes(q) ||
        (t.supplier || '').toLowerCase().includes(q) ||
        vNumber.includes(q);

      const matchVehicle = vehicleFilter === 'All' || vNumber === vehicleFilter.toLowerCase();
      return matchSearch && matchVehicle;
    });
  }, [newTyres, searchQuery, vehicleFilter, buses]);

  const stats = useMemo(() => {
    const total = newTyres.length;
    const uniqueVehicles = new Set(
      newTyres.map((t) => (t.vehicle_number || t.allocated_bus_number || (t.allocated_bus_id ? String(t.allocated_bus_id) : '')).split('(')[0].trim()).filter(Boolean)
    ).size;
    const totalKm = newTyres.reduce((acc, t) => acc + (Number(t.total_km ?? t.km ?? t.present_km) || 0), 0);
    const brandsCount = new Set(newTyres.map((t) => t.brand).filter(Boolean)).size;
    return {
      total,
      uniqueVehicles,
      totalKm,
      brandsCount
    };
  }, [newTyres]);

  return (
    <div className="space-y-6 w-full max-w-full pb-12">
      {/* Page Header with Real Bus Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0747A6] via-[#0D6EFD] to-[#0099FF] p-6 text-white shadow-lg shadow-blue-500/20 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center space-x-4 relative z-10 max-w-xl">
          <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/30 shadow-inner shrink-0">
            <Package className="w-7 h-7 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight drop-shadow-xs">
                New Tyres Inventory &amp; Purchases
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-400/25 text-emerald-100 border border-emerald-300/40 shadow-xs flex items-center gap-1.5 backdrop-blur-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse"></span>
                {stats.total} Units Stocked
              </span>
            </div>
            <p className="text-xs sm:text-sm text-blue-100/90 font-medium mt-1">
              Register brand-new tyres, log total odometer KM, vehicle assignment, specifications, and invoices.
            </p>
          </div>
        </div>

        {/* Real Bus Coach Photo Preview & Action Button */}
        <div className="flex items-center gap-3.5 relative z-10 self-start md:self-auto flex-wrap sm:flex-nowrap">


          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all cursor-pointer whitespace-nowrap"
              title="Export New Tyres Inventory to Excel / CSV"
            >
              <FileSpreadsheet className="w-4 h-4 text-white" />
              <span>Export Excel</span>
            </button>

            <button
              type="button"
              onClick={handlePrintSheet}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-all cursor-pointer whitespace-nowrap"
              title="Print New Tyres Inventory Sheet"
            >
              <Printer className="w-4 h-4 text-white" />
              <span>Print Sheet</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-black shadow-sm transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-slate-900" />
              <span>+ Add New Tyre Stock</span>
            </button>
          </div>
        </div>

        {/* Decorative soft glow */}
        <div className="absolute -right-8 -top-8 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Metric Cards - Vibrant Colorful Gradients matching user reference */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: TOTAL TYRES (Vibrant Amber-Orange Gradient) */}
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white p-5 rounded-3xl shadow-lg shadow-amber-500/20 flex items-center justify-between hover:scale-[1.01] transition-transform">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs text-white flex items-center justify-center shrink-0 shadow-inner">
              <Disc className="w-6 h-6 text-white" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[11px] font-black text-amber-100 uppercase tracking-wider">TOTAL TYRES</p>
              <p className="text-2xl sm:text-3xl font-black text-white mt-0.5 font-mono">{stats.total}</p>
              <p className="text-xs text-amber-100/90 font-medium">Registered units</p>
            </div>
          </div>
        </div>

        {/* Card 2: VEHICLES COVERED (Vibrant Emerald Green Gradient) */}
        <div className="bg-gradient-to-r from-emerald-500 to-green-600 text-white p-5 rounded-3xl shadow-lg shadow-emerald-500/20 flex items-center justify-between hover:scale-[1.01] transition-transform">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs text-white flex items-center justify-center shrink-0 shadow-inner">
              <Bus className="w-6 h-6 text-white" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[11px] font-black text-emerald-100 uppercase tracking-wider">VEHICLES COVERED</p>
              <p className="text-2xl sm:text-3xl font-black text-white mt-0.5 font-mono">{stats.uniqueVehicles}</p>
              <p className="text-xs text-emerald-100/90 font-medium">Fleet equipped</p>
            </div>
          </div>
        </div>

        {/* Card 3: TOTAL LOGGED KM (Vibrant Sky-Blue Gradient) */}
        <div className="bg-gradient-to-r from-sky-400 to-blue-600 text-white p-5 rounded-3xl shadow-lg shadow-blue-500/20 flex items-center justify-between hover:scale-[1.01] transition-transform">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs text-white flex items-center justify-center shrink-0 shadow-inner">
              <Gauge className="w-6 h-6 text-white" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[11px] font-black text-sky-100 uppercase tracking-wider">TOTAL LOGGED KM</p>
              <p className="text-2xl sm:text-3xl font-black text-white mt-0.5 font-mono">{stats.totalKm.toLocaleString('en-IN')}</p>
              <p className="text-xs text-sky-100/90 font-bold">Cumulative mileage</p>
            </div>
          </div>
        </div>

        {/* Card 4: TYRE BRANDS (Vibrant Purple-Violet Gradient) */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-5 rounded-3xl shadow-lg shadow-purple-900/20 flex items-center justify-between hover:scale-[1.01] transition-transform">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs text-white flex items-center justify-center shrink-0 shadow-inner">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[11px] font-black text-purple-100 uppercase tracking-wider">TYRE BRANDS</p>
              <p className="text-2xl sm:text-3xl font-black text-white mt-0.5 font-mono">{stats.brandsCount}</p>
              <p className="text-xs text-purple-100/90 font-medium">Active manufacturers</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search tyre number, vehicle, brand..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            className="text-xs font-bold px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-emerald-500"
          >
            <option value="All">All Vehicles</option>
            {vehicleOptions.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <PrintButton
            title="CHARVIK NEW TYRES INVENTORY & ALLOTMENT REPORT"
            subtitle={`Total Units: ${filteredTyres.length} | Fleet Vehicles: ${stats.uniqueVehicles}`}
            targetId="new-tyres-table-wrap"
            orientation="landscape"
            label="Print Sheet"
            excelLabel="Export Excel"
          />
        </div>
      </div>

      {/* Table */}
      <div id="new-tyres-table-wrap" className="printable-sheet bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#7C3AED] text-white font-black border-b border-indigo-900/30">
              <tr className="text-white font-black text-xs uppercase tracking-wider">
                <th className="py-2.5 px-3 text-center">S.No</th>
                <th className="py-2.5 px-3">Purchase Date</th>
                <th className="py-2.5 px-3">Vehicle Number</th>
                <th className="py-2.5 px-3">Starting KM</th>
                <th className="py-2.5 px-3">Present Running KM</th>
                <th className="py-2.5 px-3">Total KM</th>
                <th className="py-2.5 px-3">Tyre Number & Photo</th>
                <th className="py-2.5 px-3">Brand</th>
                <th className="py-2.5 px-3">Supplier / Notes</th>
                <th className="py-2.5 px-3 text-center no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-14 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-600" />
                    <span>Loading tyre inventory...</span>
                  </td>
                </tr>
              ) : filteredTyres.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-14 text-center text-slate-400">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <span>No tyre inventory records found.</span>
                  </td>
                </tr>
              ) : (
                filteredTyres.map((t, idx) => {
                  const tVeh = normalizeVeh(t.vehicle_number || t.allocated_bus_number);
                  const matchedBus = buses.find(b => {
                    if (t.allocated_bus_id && Number(b.id) === Number(t.allocated_bus_id)) return true;
                    const bReg = normalizeVeh(b.registration_number || b.bus_number);
                    return Boolean(bReg && tVeh && bReg === tVeh);
                  });
                  const vehicleNum = (matchedBus?.registration_number || t.vehicle_number || t.allocated_bus_number || (t.allocated_bus_id ? `Bus #${t.allocated_bus_id}` : '') || '—').split('(')[0].trim();
                  const isAssigned = vehicleNum && vehicleNum !== '—' && vehicleNum !== '-';

                  // 1. Starting KM (Initial / Before KM)
                  const startingKm = Number(t.starting_km ?? t.km) || 0;

                  // 2. Present Running KM (taken directly from Daily Vehicle Checkup of this vehicle)
                  const busKm = Number((matchedBus as any)?.latest_checkup_km || matchedBus?.current_odometer_km || 0);
                  const rawPresentKm = t.present_km !== undefined && t.present_km !== null && t.present_km !== '' ? Number(t.present_km) : 0;
                  const presentRunningKm = isAssigned ? (busKm > 0 ? busKm : rawPresentKm) : rawPresentKm;

                  // 3. Total KM (by adding Starting KM + Present Running KM)
                  const totalKmVal = startingKm + presentRunningKm;

                  return (
                    <tr key={t.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-2 px-3 text-center font-bold text-slate-400">{idx + 1}</td>
                      <td className="py-2 px-3 font-medium whitespace-nowrap text-slate-700">{t.purchase_date || '—'}</td>
                      <td className="py-2 px-3">
                        <span className="font-bold text-[#142B4A] text-xs bg-slate-100 px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5">
                          <Bus className="w-3.5 h-3.5 text-blue-600" />
                          {vehicleNum || '—'}
                        </span>
                      </td>

                      {/* Starting KM */}
                      <td className="py-2 px-3 font-mono font-bold text-slate-700 text-xs whitespace-nowrap">
                        {startingKm > 0 ? `${startingKm.toLocaleString('en-IN')} KM` : '0 KM'}
                      </td>

                      {/* Present Running KM (from Daily Vehicle Checkup) */}
                      <td className="py-2 px-3 font-mono font-bold text-indigo-700 text-xs whitespace-nowrap">
                        {presentRunningKm > 0 ? (
                          <span>{presentRunningKm.toLocaleString('en-IN')} KM</span>
                        ) : isAssigned ? (
                          <span className="text-slate-400">0 KM</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Total KM (Starting KM + Present Running KM) */}
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span className="font-mono font-bold text-emerald-700 text-sm">
                          {totalKmVal > 0 ? `${totalKmVal.toLocaleString('en-IN')} KM` : '0 KM'}
                        </span>
                      </td>
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2.5">
                          {t.tyre_photo_url && (
                            <button
                              type="button"
                              onClick={() => setPreviewPhoto(t.tyre_photo_url!)}
                              className="w-9 h-9 rounded-xl overflow-hidden border border-slate-200 shrink-0 cursor-pointer hover:border-emerald-500 shadow-2xs"
                              title="View tyre photo"
                            >
                              <img src={t.tyre_photo_url} alt={t.tyre_serial_number} className="w-full h-full object-cover" />
                            </button>
                          )}
                          {t.invoice_photo_url && (
                            <button
                              type="button"
                              onClick={() => setPreviewPhoto(t.invoice_photo_url!)}
                              className="w-9 h-9 rounded-xl overflow-hidden border border-amber-300 bg-amber-50 text-amber-700 shrink-0 flex items-center justify-center cursor-pointer hover:border-amber-500 shadow-2xs"
                              title="View invoice photo"
                            >
                              <Receipt className="w-4 h-4" />
                            </button>
                          )}
                          <div>
                            <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg text-xs">
                              {t.tyre_serial_number}
                            </span>
                            {t.supplier && (
                              <span className="text-xs text-slate-400 block truncate max-w-[130px] mt-0.5">
                                {t.supplier}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-3">
                        <span className="font-bold text-slate-800 text-sm">{t.brand || '—'}</span>
                      </td>
                      <td className="py-2 px-3 text-xs text-slate-500 max-w-[180px] truncate">
                        {t.supplier || t.notes || '—'}
                      </td>
                      <td className="py-2 px-3 text-center whitespace-nowrap no-print">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePrintSingleTyre(t)}
                            className="p-2 rounded-xl border border-blue-200 text-blue-600 hover:bg-blue-50 cursor-pointer shadow-2xs"
                            title="Print Tyre Allotment Slip"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(t)}
                            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer shadow-2xs"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(t.id)}
                            className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer shadow-2xs"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Add/Edit Tyre */}
      <Modal
        isOpen={isAddEditModalOpen}
        onClose={() => setIsAddEditModalOpen(false)}
        title={editingTyre ? 'Edit New Tyre Record' : 'Add New Tyre Stock'}
        subtitle="Log tyre purchase date, vehicle number, total KM and tyre details"
        icon={<Disc className="w-5 h-5 text-white" />}
        maxWidth="max-w-2xl"
      >
        <form noValidate onSubmit={handleSaveTyre} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>Purchase Date <span className="text-rose-500">*</span></span>
              </label>
              <input
                type="date"
                required
                value={formData.purchase_date}
                onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                className="w-full text-sm px-4 py-3 rounded-2xl border border-blue-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-800 shadow-2xs"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
                <Bus className="w-4 h-4 text-blue-600" />
                <span>Vehicle Number <span className="text-rose-500">*</span></span>
              </label>
              <SearchableSelect
                placeholder="-- Select Vehicle Number --"
                searchPlaceholder="Search vehicle number (e.g. AP16, DL01, HR55)..."
                options={busSearchOptions}
                value={(formData.vehicle_number || '').split('(')[0].trim()}
                onChange={(val) => handleVehicleChange(val)}
                allowCustom={true}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
                <Gauge className="w-4 h-4 text-blue-600" />
                <span>Starting KM</span>
              </label>
              <input
                type="number"
                placeholder="e.g. 0"
                value={formData.starting_km}
                onChange={(e) => {
                  const s = e.target.value;
                  const sNum = Number(s) || 0;
                  const pNum = Number(formData.present_km) || 0;
                  setFormData((prev: any) => ({
                    ...prev,
                    starting_km: s,
                    total_km: (sNum + pNum) > 0 ? (sNum + pNum) : ''
                  }));
                }}
                className="w-full text-sm px-4 py-3 rounded-2xl border border-blue-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono font-bold text-slate-800 shadow-2xs placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
                <Gauge className="w-4 h-4 text-indigo-600" />
                <span>Present Running KM</span>
              </label>
              <input
                type="number"
                placeholder="e.g. 45000"
                value={formData.present_km}
                onChange={(e) => {
                  const p = e.target.value;
                  const pNum = Number(p) || 0;
                  const sNum = Number(formData.starting_km) || 0;
                  setFormData((prev: any) => ({
                    ...prev,
                    present_km: p,
                    total_km: (sNum + pNum) > 0 ? (sNum + pNum) : ''
                  }));
                }}
                className="w-full text-sm px-4 py-3 rounded-2xl border border-blue-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono font-bold text-indigo-700 shadow-2xs placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>

            {/* Live Total KM Banner */}
            <div className="sm:col-span-2 p-3.5 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border-2 border-emerald-300 rounded-2xl flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700">
                  <Gauge className="w-5 h-5" />
                </div>
                <span className="text-xs font-black text-emerald-950 uppercase tracking-wide">
                  Total KM Running:
                </span>
              </div>
              <span className="text-lg font-black font-mono text-emerald-800">
                {((Number(formData.starting_km) || 0) + (Number(formData.present_km) || 0)).toLocaleString('en-IN')} KM
              </span>
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
                <Tag className="w-4 h-4 text-amber-500" />
                <span>Tyre Number <span className="text-rose-500">*</span></span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. MRF-8899201"
                value={formData.tyre_serial_number}
                onChange={(e) => setFormData({ ...formData, tyre_serial_number: e.target.value })}
                className="w-full text-sm px-4 py-3 rounded-2xl border border-blue-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono font-bold text-slate-800 shadow-2xs placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
                <Building className="w-4 h-4 text-blue-600" />
                <span>Brand</span>
              </label>
              <select
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                className="w-full text-sm px-4 py-3 rounded-2xl border border-blue-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-800 cursor-pointer shadow-2xs"
              >
                <option value="MRF">MRF</option>
                <option value="Apollo">Apollo</option>
                <option value="JK Tyre">JK Tyre</option>
                <option value="Bridgestone">Bridgestone</option>
                <option value="Michelin">Michelin</option>
                <option value="Ceat">Ceat</option>
                <option value="Goodyear">Goodyear</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
                <Building className="w-4 h-4 text-blue-600" />
                <span>Supplier / Dealer</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Sri Balaji Tyres, Hyd"
                value={formData.supplier}
                onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                className="w-full text-sm px-4 py-3 rounded-2xl border border-blue-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 shadow-2xs placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Photo Uploads with Visual Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
                <ImageIcon className="w-4 h-4 text-blue-600" />
                <span>Tyre Photo</span>
              </label>
              <div className="p-3.5 border-2 border-dashed border-blue-200 hover:border-blue-500 rounded-2xl bg-blue-50/30 transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'tyre_photo_url')}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#004B9E] file:text-white hover:file:bg-[#00367A] cursor-pointer"
                />
                {formData.tyre_photo_url && (
                  <div className="mt-2 w-20 h-20 rounded-xl overflow-hidden border border-slate-300 shadow-xs">
                    <img src={formData.tyre_photo_url} alt="Tyre preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
                <Receipt className="w-4 h-4 text-amber-600" />
                <span>Invoice / Receipt Photo</span>
              </label>
              <div className="p-3.5 border-2 border-dashed border-amber-200 hover:border-amber-500 rounded-2xl bg-amber-50/30 transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'invoice_photo_url')}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-amber-600 file:text-white hover:file:bg-amber-700 cursor-pointer"
                />
                {formData.invoice_photo_url && (
                  <div className="mt-2 w-20 h-20 rounded-xl overflow-hidden border border-slate-300 shadow-xs">
                    <img src={formData.invoice_photo_url} alt="Invoice preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Notes / Remarks</span>
            </label>
            <textarea
              rows={2}
              placeholder="Purchase details, warranty or batch notes..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full text-sm px-4 py-3 rounded-2xl border border-blue-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 shadow-2xs placeholder:text-slate-400"
            />
          </div>

          

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddEditModalOpen(false)}
              className="px-6 py-2.5 rounded-2xl border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <X className="w-4 h-4 text-slate-500" />
              <span>Cancel</span>
            </button>
            <button
              type="button"
              onClick={handleSaveTyre}
              disabled={saving}
              className="px-7 py-2.5 rounded-2xl bg-[#004B9E] hover:bg-[#00367A] disabled:opacity-50 text-white text-sm font-black shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin text-white" /> : <Check className="w-4 h-4 text-white" />}
              <span>{saving ? 'Saving Tyre Record...' : 'Save Tyre Record'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Full Photo Preview */}
      {previewPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="relative max-w-3xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl">
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={previewPhoto} alt="Tyre preview" className="max-w-full max-h-[85vh] object-contain" />
          </div>
        </div>
      )}
    </div>
  );
};
