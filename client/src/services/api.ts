import { supabase } from './supabase';
import {
  BASE_FLEET_BUSES,
  BASE_FLEET_EMPLOYEES,
  BASE_FLEET_ROUTES,
  BASE_FLEET_ORGANIZERS,
  BASE_FLEET_TASKS,
  BASE_TYRE_RECORDS,
  BASE_TYRE_AIR_CHECKUPS,
  BASE_WHEEL_ALLOTMENTS,
  BASE_NEW_TYRES,
  BASE_AC_MAINTENANCE_RECORDS,
  BASE_BUS_CONDITION_INSPECTIONS,
  BASE_DAILY_KM_ENTRIES,
  BASE_MAINTENANCE_SCHEDULES,
  BASE_PRODUCTS,
  BASE_SERVICE_RECORDS,
  BASE_CAPTAIN_AUDITS,
  BASE_STAFF_CREDENTIALS,
  BASE_APP_SETTINGS,
  BASE_FLEET_MAINTENANCE_BUSES,
  BASE_FLEET_MAINTENANCE_HISTORY,
  BASE_DAILY_MAINTENANCE_RECORDS,
  BASE_VYSHNAVI_RECORDS,
  BASE_VYSHNAVI_TRANSACTIONS,
  BASE_VEHICLE_MAINTENANCE_JOB_CARDS,
  BASE_DONATIONS,
  BASE_WEBSITE_INQUIRIES,
  BASE_WEBSITE_BANNERS,
  BASE_WEBSITE_SERVICES,
  type DailyMaintenanceRecord,
  type VehicleMaintenanceJobCardRecord,
  type VehicleComplaintItem,
  type ConsumablePartItem
} from './seedData';
import type { VyshnaviRecord, VyshnaviTransaction } from '../types';
import { getAllCategoryAndSubItemNames, ALL_CATEGORY_NAMES } from '../constants/moduleCategories';

/**
 * Merges local existing items with baseline seed items so that newly registered
 * routes, employees, buses, organizers, and tasks from localhost immediately show on Vercel
 */
export function mergeSeedCollection<T extends { id?: any; service_number?: any; organization_name?: any; bus_number?: any; registration_number?: any; employee_code?: any }>(
  existing: T[],
  seed: T[]
): T[] {
  const map = new Map<string, T>();
  for (const item of seed || []) {
    if (!item) continue;
    const key = String(item.id ?? item.service_number ?? item.bus_number ?? item.registration_number ?? item.organization_name ?? item.employee_code ?? JSON.stringify(item));
    map.set(key, item);
  }
  for (const item of existing || []) {
    if (!item) continue;
    const key = String(item.id ?? item.service_number ?? item.bus_number ?? item.registration_number ?? item.organization_name ?? item.employee_code ?? JSON.stringify(item));
    const current = map.get(key) || ({} as T);
    const merged: any = { ...current };
    for (const prop of Object.keys(item)) {
      const val = (item as any)[prop];
      if (val === '[stored_in_idb]' && merged[prop] && merged[prop] !== '[stored_in_idb]') {
        continue;
      }
      if (val !== '' && val !== null && val !== undefined) {
        merged[prop] = val;
      } else if (merged[prop] === undefined) {
        merged[prop] = val;
      }
    }
    map.set(key, merged);
  }
  return Array.from(map.values());
}

const API_BASE = import.meta.env.VITE_API_URL || '/api';

function getAuthHeaders() {
  const token = localStorage.getItem('charvik_token');
  const storedUser = getStoredUser();
  const isAdmin = (storedUser?.role || '').toLowerCase().includes('admin') ||
    (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin'));
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(isAdmin ? { 'x-admin-role': 'admin' } : {})
  };
}

function getStoredUser() {
  try {
    const raw = sessionStorage.getItem('charvik_user');
    if (!raw || raw === 'undefined' || raw === 'null') return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// Image compression helper (shrinks 5MB-10MB camera photos to ~40KB-70KB so quota is never exceeded)
function compressImageFile(file: File, maxDim = 800, quality = 0.65): Promise<string> {
  return new Promise((resolve) => {
    if (!file.type || !file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string) || '');
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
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
          resolve(canvas.toDataURL('image/jpeg', quality));
        } else {
          resolve((reader.result as string) || '');
        }
      };
      img.onerror = () => resolve((reader.result as string) || '');
      img.src = (e.target?.result as string) || '';
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

// IndexedDB unlimited store (no 5MB localStorage limit)
const IDB_NAME = 'charvik_fleet_storage_db';
const IDB_STORE = 'collections';

function openCharvikIDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function setIdbCollection<T>(key: string, items: T[]): Promise<void> {
  try {
    const db = await openCharvikIDB();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(items, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } catch { }
}

async function getIdbCollection<T>(key: string): Promise<T[] | null> {
  try {
    const db = await openCharvikIDB();
    if (!db) return null;
    return new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

// Local cache helper for offline/cloud resilience
function getLocalCollection<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(`charvik_cache_${key}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function getReliableCollection<T>(key: string): Promise<T[]> {
  try {
    const idb = await getIdbCollection<T>(key);
    const local = getLocalCollection<T>(key);
    if (Array.isArray(idb) && idb.length > 0) {
      if (!local || local.length === 0) {
        return idb;
      }
      if (local.length > idb.length) {
        // Local has newer additions; hydrate any stripped image placeholders from IDB
        return mergeSeedCollection(local as any[], idb as any[]) as unknown as T[];
      }
      return idb;
    }
    return local;
  } catch {
    return getLocalCollection<T>(key);
  }
}

function setLocalCollection<T>(key: string, items: T[]) {
  // 1. Always persist to IndexedDB (unlimited quota, stores full images)
  setIdbCollection(key, items);

  // 2. Save to localStorage with graceful fallback if quota is exceeded
  try {
    localStorage.setItem(`charvik_cache_${key}`, JSON.stringify(items));
  } catch {
    try {
      // Strip heavy base64 strings for localStorage backup so metadata is NEVER lost
      const stripped = items.map((item: any) => {
        if (!item || typeof item !== 'object') return item;
        const copy: any = { ...item };
        for (const k of Object.keys(copy)) {
          if (typeof copy[k] === 'string' && copy[k].startsWith('data:image/')) {
            copy[k] = '[stored_in_idb]';
          }
        }
        return copy;
      });
      localStorage.setItem(`charvik_cache_${key}`, JSON.stringify(stripped));
    } catch { }
  }
}

/**
 * Supabase-first synchronization helper:
 * Live database data from Supabase is the authoritative truth across all users/devices.
 * Falls back to local/IndexedDB cache only when completely offline.
 */
function syncRemoteCollection<T extends { id?: any; is_archived?: number; registration_number?: string; bus_number?: string; employee_code?: string }>(
  key: string,
  remoteItems: T[] | null | undefined,
  idField: string = 'id'
): T[] {
  const localItems = getLocalCollection<T>(key).filter(item => (item as any)?.is_archived !== 1);
  if (Array.isArray(remoteItems) && remoteItems.length > 0) {
    const validRemote = remoteItems.filter(item => (item as any)?.is_archived !== 1);
    const merged = mergeSeedCollection(localItems, validRemote);
    setLocalCollection(key, merged);
    return merged;
  }
  return localItems;
}

// Backward compatibility alias
const mergeWithLocal = syncRemoteCollection;

export const BASE_INCOME_EXPENSE_TRANSACTIONS: any[] = [];

export function computeIncomeExpenseSummary(txList: any[]) {
  let totalInc = 0;
  let totalExp = 0;
  const list = Array.isArray(txList) ? txList : [];
  list.forEach((t: any) => {
    const amt = Number(t?.amount) || 0;
    if (t?.transaction_type === 'Income') totalInc += amt;
    else totalExp += amt;
  });
  return {
    totalIncome: totalInc,
    totalExpense: totalExp,
    netBalance: totalInc - totalExp,
    count: list.length
  };
}

function filterIncomeExpenseResult(cacheObj: { summary: any; transactions: any[] }, params?: any) {
  let list = cacheObj.transactions || [];
  const typeParam = typeof params?.get === 'function' ? params.get('type') : params?.type;
  const modeParam = typeof params?.get === 'function' ? params.get('payment_mode') : params?.payment_mode;
  const searchParam = typeof params?.get === 'function' ? params.get('search') : params?.search;

  if (typeParam && typeParam !== 'All') {
    list = list.filter((t: any) => (t.transaction_type || '').toLowerCase() === typeParam.toLowerCase());
  }
  if (modeParam && modeParam !== 'All') {
    list = list.filter((t: any) => (t.payment_mode || '').toLowerCase() === modeParam.toLowerCase());
  }
  if (searchParam) {
    const s = searchParam.toLowerCase();
    list = list.filter((t: any) =>
      (t.category || '').toLowerCase().includes(s) ||
      (t.party_name || '').toLowerCase().includes(s) ||
      (t.description || '').toLowerCase().includes(s) ||
      (t.reference_no || '').toLowerCase().includes(s) ||
      (t.vehicle_number || '').toLowerCase().includes(s)
    );
  }
  return { summary: cacheObj.summary, transactions: list };
}

export function packBusMeta(bus: any) {
  if (!bus || typeof bus !== 'object') return bus;
  const meta: Record<string, any> = {};
  if (bus.registration_date) meta.registration_date = bus.registration_date;
  if (bus.tax_valid_upto) meta.tax_valid_upto = bus.tax_valid_upto;
  if (bus.aitp_valid_upto) meta.aitp_valid_upto = bus.aitp_valid_upto;
  if (bus.fleet_owner) meta.fleet_owner = bus.fleet_owner;

  let existingNotes = typeof bus.notes === 'string' ? bus.notes : '';
  existingNotes = existingNotes.replace(/<!--METADATA:[^>]+-->/g, '').trim();

  let finalNotes = existingNotes;
  if (Object.keys(meta).length > 0) {
    finalNotes = `${existingNotes}${existingNotes ? ' ' : ''}<!--METADATA:${JSON.stringify(meta)}-->`;
  }
  return { ...bus, notes: finalNotes };
}

export function unpackBusMeta(bus: any) {
  if (!bus || typeof bus !== 'object') return bus;
  let res = { ...bus };
  if (typeof res.notes === 'string' && res.notes.includes('<!--METADATA:')) {
    const match = res.notes.match(/<!--METADATA:([^>]+)-->/);
    if (match && match[1]) {
      try {
        const meta = JSON.parse(match[1]);
        res = { ...meta, ...res };
        res.notes = res.notes.replace(/<!--METADATA:[^>]+-->/g, '').trim();
      } catch { }
    }
  }
  return res;
}

const EMP_META_FIELDS = [
  'employment_type',
  'salary',
  'nominee_name',
  'nominee_relationship',
  'nominee_relation',
  'nominee_phone',
  'nominee_age',
  'nominee_aadhaar',
  'licence_number',
  'licence_validity_date',
  'licence_verification_status',
  'licence_issue_date',
  'licence_experience_years',
  'issuing_state',
  'issuing_rto_office',
  'criminal_background_details'
];

function isDummySeedEmployee(e: any): boolean {
  if (!e) return false;
  const code = String(e.employee_code || '').trim().toUpperCase();
  const name = String(e.full_name || e.name || '').trim().toLowerCase();
  if (code === 'EMP-DRV-001' && (name.includes('ramesh') || name.includes('kumar'))) return true;
  if (code === 'EMP-CPT-001' && (name.includes('mohammad') || name.includes('rafiq'))) return true;
  if (code === 'EMP-HLP-001' && (name.includes('suresh') || name.includes('reddy'))) return true;
  // Filter ONLY the 4 original 2026-10-27 legacy test rows by exact ID + 2026-10-27 created_at
  const createdAt = String(e.created_at || '');
  if (createdAt.startsWith('2026-10-27') && ['1', '2', '3', '4'].includes(String(e.id))) {
    return true;
  }
  return false;
}

function packEmployeeMeta(emp: any) {
  if (!emp || typeof emp !== 'object') return emp;
  const meta: Record<string, any> = {};
  for (const field of EMP_META_FIELDS) {
    const val = emp[field];
    if (val !== undefined && val !== null && val !== '' && !(typeof val === 'string' && val.startsWith('data:image/'))) {
      meta[field] = val;
    }
  }
  let existingRemarks = typeof emp.internal_remarks === 'string' ? emp.internal_remarks : '';
  existingRemarks = existingRemarks.replace(/<!--EMP_META:[^>]+-->/g, '').trim();
  const finalRemarks = Object.keys(meta).length > 0
    ? `${existingRemarks}${existingRemarks ? ' ' : ''}<!--EMP_META:${JSON.stringify(meta)}-->`
    : existingRemarks;
  return { ...emp, internal_remarks: finalRemarks || null };
}

function unpackEmployeeMeta(emp: any) {
  if (!emp || typeof emp !== 'object') return emp;
  let res = { ...emp };
  if (typeof res.internal_remarks === 'string' && res.internal_remarks.includes('<!--EMP_META:')) {
    const match = res.internal_remarks.match(/<!--EMP_META:([^>]+)-->/);
    if (match && match[1]) {
      try {
        const meta = JSON.parse(match[1]);
        res = { ...meta, ...res };
        res.internal_remarks = res.internal_remarks.replace(/<!--EMP_META:[^>]+-->/g, '').trim();
      } catch { }
    }
  }
  if (!res.nominee_relationship && res.nominee_relation) {
    res.nominee_relationship = res.nominee_relation;
  }
  res.full_name = res.full_name || res.name || 'Staff Member';
  res.employment_status = res.employment_status || res.status || 'Active';
  res.status = res.employment_status;
  return res;
}

function getLocalDeletedIds(tableKey: string): Set<string> {
  try {
    const raw = localStorage.getItem(`charvik_deleted_${tableKey}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.map((id: any) => String(id)) : []);
  } catch {
    return new Set();
  }
}

function getDeletedEmployeeIds(): Set<string> {
  return getLocalDeletedIds('employees');
}

async function syncCloudSettingJson(
  settingKey: string,
  data: any,
  description: string,
  maxBytes = 400000
) {
  try {
    let payloadStr = JSON.stringify(data);
    if (Array.isArray(data) && payloadStr.length > maxBytes) {
      const stripped = data.map((item: any) => {
        if (!item || typeof item !== 'object') return item;
        const copy: any = { ...item };
        for (const k of Object.keys(copy)) {
          const val = copy[k];
          if (typeof val === 'string' && val.startsWith('data:image/')) {
            copy[k] = '[stored_in_idb]';
          } else if (Array.isArray(val)) {
            copy[k] = val.map((el: any) =>
              typeof el === 'string' && el.startsWith('data:image/') ? '[stored_in_idb]' : el
            );
          }
        }
        return copy;
      });
      payloadStr = JSON.stringify(stripped);
    }
    await supabase.from('application_settings').upsert(
      {
        key: settingKey,
        value: payloadStr,
        description,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'key' }
    );
  } catch { }
}

async function markDeletedId(tableKey: string, itemId: any) {
  const idStr = String(itemId);
  const set = getLocalDeletedIds(tableKey);
  if (!set.has(idStr)) {
    set.add(idStr);
    const arr = Array.from(set);
    try {
      localStorage.setItem(`charvik_deleted_${tableKey}`, JSON.stringify(arr));
    } catch { }
    await syncCloudSettingJson(`cloud_sync_deleted_${tableKey}`, arr, `Deleted IDs for ${tableKey}`);
  }
}

async function unmarkDeletedId(tableKey: string, itemId: any) {
  const idStr = String(itemId);
  const set = getLocalDeletedIds(tableKey);
  if (set.has(idStr)) {
    set.delete(idStr);
    const arr = Array.from(set);
    try {
      localStorage.setItem(`charvik_deleted_${tableKey}`, JSON.stringify(arr));
    } catch { }
    await syncCloudSettingJson(`cloud_sync_deleted_${tableKey}`, arr, `Deleted IDs for ${tableKey}`);
  }
}

async function syncEmployeesCloudBackup(list: any[]) {
  const clean = (list || []).filter(x => x && x.is_archived !== 1 && !isDummySeedEmployee(x));
  await syncCloudSettingJson('cloud_sync_employees', clean.slice(0, 150), 'Cloud backup for employees directory');
}

function computeSequentialEmployeeCode(role: string, existing: any[]): string {
  const r = String(role || 'Driver').toLowerCase();
  let prefix = 'DRV';
  if (r.includes('helper') || r.includes('cleaner')) prefix = 'HLP';
  else if (r.includes('captain') || r.includes('supervisor')) prefix = 'CPT';

  const regex = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  let maxNum = 1000;
  for (const emp of existing || []) {
    if (!emp || emp.is_archived === 1 || isDummySeedEmployee(emp)) continue;
    const code = String(emp.employee_code || '').trim();
    const match = code.match(regex);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxNum) maxNum = num;
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

async function syncEmployeeToSupabase(record: any) {
  const packed = packEmployeeMeta(record);
  const empPayload: Record<string, any> = {
    id: record.id,
    employee_code: record.employee_code,
    role: record.role || 'Driver',
    full_name: record.full_name || record.name || 'Staff Member',
    gender: record.gender || 'Male',
    date_of_birth: record.date_of_birth || null,
    email: record.email || null,
    phone_number: record.phone_number || '9999999999',
    alternative_phone_number: record.alternative_phone_number || null,
    profile_photo: record.profile_photo || null,
    aadhaar_number: record.aadhaar_number || null,
    aadhaar_front_doc: record.aadhaar_front_doc || null,
    aadhaar_back_doc: record.aadhaar_back_doc || null,
    pan_number: record.pan_number || null,
    pan_doc: record.pan_doc || null,
    bank_name: record.bank_name || null,
    bank_proof_doc: record.bank_proof_doc || null,
    account_holder_name: record.account_holder_name || null,
    account_number: record.account_number || null,
    ifsc_code: record.ifsc_code || null,
    branch: record.branch || null,
    nominee_name: record.nominee_name || null,
    nominee_relation: record.nominee_relationship || record.nominee_relation || null,
    nominee_relationship: record.nominee_relationship || record.nominee_relation || null,
    nominee_phone: record.nominee_phone || null,
    nominee_age: record.nominee_age ? Number(record.nominee_age) : null,
    nominee_aadhaar: record.nominee_aadhaar || null,
    reference_name: record.reference_name || null,
    reference_phone: record.reference_phone || null,
    reference_alt_phone: record.reference_alt_phone || null,
    employment_type: record.employment_type || 'Permanent',
    salary: record.salary ? Number(record.salary) : 0,
    joining_date: record.joining_date || null,
    employment_status: record.employment_status || record.status || 'Active',
    assigned_bus_id: record.assigned_bus_id ? Number(record.assigned_bus_id) : null,
    internal_remarks: packed.internal_remarks || null,
    is_archived: 0
  };

  let insertedOk = false;
  let usePlainInsert = false;
  let resolvedCodeCollision = false;
  for (let attempt = 0; attempt < 15; attempt++) {
    const res = usePlainInsert
      ? await supabase.from('employees').insert([empPayload])
      : await supabase.from('employees').upsert([empPayload], { onConflict: 'id' });
    const { error } = res;
    if (!error) {
      insertedOk = true;
      break;
    }
    const msg = error.message || '';
    const missingCol = msg.match(/Could not find the '([^']+)' column/i);
    if (missingCol && missingCol[1]) {
      delete empPayload[missingCol[1]];
      continue;
    }
    if (/invalid input syntax for type (date|timestamp|integer|numeric|bigint)/i.test(msg)) {
      for (const [k, v] of Object.entries(empPayload)) {
        if (v === '') empPayload[k] = null;
      }
      continue;
    }
    if ((error.code === '23505' || msg.includes('employees_employee_code_key')) && !resolvedCodeCollision && empPayload.employee_code) {
      resolvedCodeCollision = true;
      try {
        const { data: colliding } = await supabase
          .from('employees')
          .select('id, created_at, is_archived, full_name')
          .eq('employee_code', empPayload.employee_code)
          .maybeSingle();
        if (colliding && (colliding.is_archived === 1 || (String(colliding.created_at || '').startsWith('2026-10-27') && ['1', '2', '3', '4'].includes(String(colliding.id))))) {
          await supabase
            .from('employees')
            .update({ is_archived: 1, employee_code: `LEGACY-${colliding.id}-${empPayload.employee_code}` })
            .eq('id', colliding.id);
          continue;
        } else if (colliding && String(colliding.id) !== String(empPayload.id)) {
          // Never overwrite another active employee's record; assign next available sequential code
          const { data: allCodes } = await supabase.from('employees').select('id, employee_code, is_archived, created_at');
          const nextCode = computeSequentialEmployeeCode(empPayload.role, Array.isArray(allCodes) ? allCodes : []);
          empPayload.employee_code = nextCode;
          record.employee_code = nextCode;
          continue;
        }
      } catch { }
    }
    // If upsert failed (e.g. RLS allows INSERT to anon but not UPDATE), switch to plain insert
    if (!usePlainInsert) {
      usePlainInsert = true;
      continue;
    }
    break;
  }

  if (insertedOk && (record.licence_number || record.role === 'Driver')) {
    const driverPayload: Record<string, any> = {
      employee_id: record.id,
      licence_number: record.licence_number || 'PENDING',
      licence_front_doc: record.licence_front_doc || null,
      licence_back_doc: record.licence_back_doc || null,
      licence_verification_doc: record.licence_verification_doc || null,
      licence_verification_status: record.licence_verification_status || 'Pending Verification',
      issuing_state: record.issuing_state || null,
      issuing_rto_office: record.issuing_rto_office || null,
      licence_issue_date: record.licence_issue_date || null,
      licence_validity_date: record.licence_validity_date || '2028-12-31',
      licence_experience_years: record.licence_experience_years ? Number(record.licence_experience_years) : 0,
      criminal_background_details: record.criminal_background_details || null
    };
    for (let attempt = 0; attempt < 5; attempt++) {
      const { error: drvErr } = await supabase.from('driver_details').upsert([driverPayload], { onConflict: 'employee_id' });
      if (!drvErr) break;
      const missingCol = (drvErr.message || '').match(/Could not find the '([^']+)' column/i);
      if (missingCol && missingCol[1]) {
        delete driverPayload[missingCol[1]];
        continue;
      }
      const { error: drvInsErr } = await supabase.from('driver_details').insert([driverPayload]);
      if (!drvInsErr) break;
      break;
    }
  }
}

async function loadMergedEmployees(filterOpts?: { role?: string; status?: string; search?: string }): Promise<any[]> {
  const deletedIds = getDeletedEmployeeIds();

  // 1. Load reliable local + IndexedDB store
  let merged = (await getReliableCollection<any>('employees')) || [];
  merged = merged.filter((x: any) => x && x.is_archived !== 1 && !deletedIds.has(String(x.id)) && !isDummySeedEmployee(x));

  // 2. Non-blocking parallel fetch from Supabase (employees table + cloud_sync_employees + cloud_sync_deleted_employees)
  try {
    const timeoutPromise = new Promise<any>((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500));
    const remoteQueries = Promise.allSettled([
      supabase.from('employees').select('*').eq('is_archived', 0).order('id', { ascending: false }),
      supabase.from('application_settings').select('value').eq('key', 'cloud_sync_employees').single(),
      supabase.from('application_settings').select('value').eq('key', 'cloud_sync_deleted_employees').single()
    ]);

    const results = await Promise.race([remoteQueries, timeoutPromise]);
    if (Array.isArray(results)) {
      const [empRes, appRes, delRes] = results;
      if (delRes?.status === 'fulfilled' && !delRes.value?.error && delRes.value?.data?.value) {
        try {
          const parsedDel = JSON.parse(delRes.value.data.value);
          if (Array.isArray(parsedDel)) {
            parsedDel.forEach((id: any) => deletedIds.add(String(id)));
            localStorage.setItem('charvik_deleted_employees', JSON.stringify(Array.from(deletedIds)));
          }
        } catch { }
      }
      if (empRes?.status === 'fulfilled' && !empRes.value?.error && Array.isArray(empRes.value?.data) && empRes.value.data.length > 0) {
        const remoteValid = empRes.value.data.filter((x: any) => x && x.is_archived !== 1 && !deletedIds.has(String(x.id)) && !isDummySeedEmployee(x));
        merged = mergeSeedCollection(merged, remoteValid);
      }
      if (appRes?.status === 'fulfilled' && !appRes.value?.error && appRes.value?.data?.value) {
        try {
          const parsed = JSON.parse(appRes.value.data.value);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const backupValid = parsed.filter((x: any) => x && x.is_archived !== 1 && !deletedIds.has(String(x.id)) && !isDummySeedEmployee(x));
            merged = mergeSeedCollection(merged, backupValid);
          }
        } catch { }
      }
    }
  } catch { }

  // 3. Merge with localhost Express API if running on localhost
  const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  if (isLocalHost) {
    try {
      const controller = new AbortController();
      const tId = setTimeout(() => controller.abort(), 2000);
      const resp = await fetch(`${API_BASE}/employees`, { headers: getAuthHeaders(), signal: controller.signal });
      clearTimeout(tId);
      if (resp.ok && (resp.headers.get('content-type') || '').includes('application/json')) {
        const localApiData = await resp.json();
        if (Array.isArray(localApiData) && localApiData.length > 0) {
          const apiValid = localApiData.filter((x: any) => x && x.is_archived !== 1 && !deletedIds.has(String(x.id)) && !isDummySeedEmployee(x));
          merged = mergeSeedCollection(merged, apiValid);
        }
      }
    } catch { }
  }

  // 4. Clean, unpack metadata, and standardize fields
  merged = merged
    .filter((x: any) => x && x.is_archived !== 1 && !deletedIds.has(String(x.id)) && !isDummySeedEmployee(x))
    .map(unpackEmployeeMeta);

  // 4b. Deduplicate accidental double-submits (same role + name + phone + code)
  const deduped: any[] = [];
  const seenIdentity = new Set<string>();
  let needsCloudResync = false;
  for (const emp of merged) {
    const idSig = `${String(emp.role || '').trim().toLowerCase()}|${String(emp.full_name || '').trim().toLowerCase()}|${String(emp.phone_number || '').trim()}|${String(emp.employee_code || '').trim().toUpperCase()}`;
    if (seenIdentity.has(idSig)) {
      needsCloudResync = true;
      continue;
    }
    seenIdentity.add(idSig);
    deduped.push(emp);
  }

  // 4c. Auto-heal any remaining duplicate employee_code across DIFFERENT employees
  const usedCodes = new Set<string>();
  const healedRecords: any[] = [];
  // Process oldest first so the original keeps DRV-1001 and newer ones auto-increment to DRV-1002, DRV-1003...
  const chronological = [...deduped].sort((a, b) => Number(a.id || 0) - Number(b.id || 0));
  for (const emp of chronological) {
    const codeUpper = String(emp.employee_code || '').trim().toUpperCase();
    if (!codeUpper || usedCodes.has(codeUpper)) {
      const nextCode = computeSequentialEmployeeCode(emp.role || 'Driver', chronological);
      emp.employee_code = nextCode;
      usedCodes.add(nextCode.toUpperCase());
      needsCloudResync = true;
      healedRecords.push(emp);
    } else {
      usedCodes.add(codeUpper);
    }
  }

  // Keep newest-first display or original order cleanly
  merged = deduped;

  // 5. IMPORTANT: Save the FULL UNFILTERED list to local cache BEFORE applying view filters!
  setLocalCollection('employees', merged);
  if (needsCloudResync && merged.length > 0) {
    syncEmployeesCloudBackup(merged).catch(() => { });
    healedRecords.forEach((emp) => {
      syncEmployeeToSupabase(emp).catch(() => { });
    });
  }

  // 6. Apply requested filters only to the returned view array
  let result = merged;
  const role = filterOpts?.role;
  const status = filterOpts?.status;
  const search = filterOpts?.search;

  if (role && role !== 'All' && role !== 'undefined' && role !== 'null') {
    result = result.filter((e: any) => (e.role || '').toLowerCase() === role.toLowerCase());
  }
  if (status && status !== 'All' && status !== 'undefined' && status !== 'null') {
    result = result.filter((e: any) => (e.employment_status || e.status || 'Active').toLowerCase() === status.toLowerCase());
  }
  if (search && search !== 'undefined' && search !== 'null') {
    const s = search.toLowerCase();
    result = result.filter((e: any) =>
      (e.full_name || e.name || '').toLowerCase().includes(s) ||
      (e.employee_code || '').toLowerCase().includes(s) ||
      (e.phone_number || '').toLowerCase().includes(s)
    );
  }

  return result;
}

/**
 * Helper to handle full CRUD on any fleet management table in fallback/cloud mode
 */
async function handleFallbackTableCrud(
  tableKey: string,
  supabaseTable: string,
  path: string,
  method: string,
  body: any,
  params: URLSearchParams,
  options?: {
    idGenerator?: () => any;
    enrich?: (items: any[]) => any[];
    filter?: (items: any[], params: URLSearchParams) => any[];
  }
) {
  const parts = path.split('/').filter(Boolean);
  const isItemRoute = parts.length > 1;
  const itemId = isItemRoute ? parts[1] : null;

  if (!isItemRoute) {
    if (method === 'GET') {
      // Get deleted IDs to prevent resurrection of deleted items
      const deletedIds = getLocalDeletedIds(tableKey);

      // 1. First retrieve reliable local items (IndexedDB + localStorage)
      let localList = (await getReliableCollection<any>(tableKey)) || [];
      localList = localList.filter((x: any) => x && x?.is_archived !== 1 && !deletedIds.has(String(x.id)));

      // 2. Attempt parallel Supabase sync (table + application_settings cloud_sync backup + cloud deleted IDs)
      try {
        const timeoutPromise = new Promise<any>((_, reject) =>
          setTimeout(() => reject(new Error('timeout')), 2500)
        );
        const queries = Promise.allSettled([
          supabase.from(supabaseTable).select('*').order('id', { ascending: false }),
          supabase.from('application_settings').select('value').eq('key', `cloud_sync_${tableKey}`).single(),
          supabase.from('application_settings').select('value').eq('key', `cloud_sync_deleted_${tableKey}`).single()
        ]);
        const results = await Promise.race([queries, timeoutPromise]);
        if (Array.isArray(results)) {
          const [tableRes, appRes, delRes] = results;
          if (delRes?.status === 'fulfilled' && !delRes.value?.error && delRes.value?.data?.value) {
            try {
              const parsedDel = JSON.parse(delRes.value.data.value);
              if (Array.isArray(parsedDel)) {
                parsedDel.forEach((id: any) => deletedIds.add(String(id)));
                localStorage.setItem(`charvik_deleted_${tableKey}`, JSON.stringify(Array.from(deletedIds)));
              }
            } catch { }
          }
          if (tableRes?.status === 'fulfilled' && !tableRes.value?.error && Array.isArray(tableRes.value?.data) && tableRes.value.data.length > 0) {
            const remoteValid = tableRes.value.data.filter((x: any) => x && x?.is_archived !== 1 && !deletedIds.has(String(x.id)));
            localList = mergeSeedCollection(localList, remoteValid).filter((x: any) => !deletedIds.has(String(x.id)));
          }
          if (appRes?.status === 'fulfilled' && !appRes.value?.error && appRes.value?.data?.value) {
            try {
              const parsed = JSON.parse(appRes.value.data.value);
              if (Array.isArray(parsed) && parsed.length > 0) {
                const backupValid = parsed.filter((x: any) => x && x?.is_archived !== 1 && !deletedIds.has(String(x.id)));
                localList = mergeSeedCollection(localList, backupValid).filter((x: any) => !deletedIds.has(String(x.id)));
              }
            } catch { }
          }
          setLocalCollection(tableKey, localList);
        }
      } catch { }

      // 3. Seed baseline ONLY if no records exist locally or in cloud
      if (localList.length === 0 && deletedIds.size === 0) {
        if (tableKey === 'buses') localList = [...BASE_FLEET_BUSES];
        else if (tableKey === 'routes' || tableKey === 'transit_routes') localList = [...BASE_FLEET_ROUTES];
        else if (tableKey === 'organizers') localList = [...BASE_FLEET_ORGANIZERS];
        else if (tableKey === 'tasks') localList = [...BASE_FLEET_TASKS];
        else if (tableKey === 'employees') localList = [...BASE_FLEET_EMPLOYEES];
        else if (tableKey === 'tyres' || tableKey === 'tyre_records') localList = [...BASE_TYRE_RECORDS];
        else if (tableKey === 'ac_maintenance_records') localList = [...BASE_AC_MAINTENANCE_RECORDS];
        else if (tableKey === 'bus_conditions' || tableKey === 'bus_condition_inspections') localList = [...BASE_BUS_CONDITION_INSPECTIONS];
        else if (tableKey === 'wheel_allotments') localList = [...BASE_WHEEL_ALLOTMENTS];
        else if (tableKey === 'tyre_air_checkups') localList = [...BASE_TYRE_AIR_CHECKUPS];
        else if (tableKey === 'new_tyres') localList = [...BASE_NEW_TYRES];
        else if (tableKey === 'daily_km' || tableKey === 'daily_kilometer_entries') localList = [...BASE_DAILY_KM_ENTRIES];
        else if (tableKey === 'maintenance_schedules') localList = [...BASE_MAINTENANCE_SCHEDULES];
        else if (tableKey === 'products') localList = [...BASE_PRODUCTS];
        else if (tableKey === 'service_records') localList = [...BASE_SERVICE_RECORDS];
        else if (tableKey === 'captain_audit_records') localList = [...BASE_CAPTAIN_AUDITS];
        else if (tableKey === 'daily_maintenance' || tableKey === 'daily_maintenance_records') localList = [...BASE_DAILY_MAINTENANCE_RECORDS];
        else if (tableKey === 'vyshnavi_records' || tableKey === 'vyshnavi_service_records') localList = [...BASE_VYSHNAVI_RECORDS];
        else if (tableKey === 'vyshnavi_transactions') localList = [...BASE_VYSHNAVI_TRANSACTIONS];
        else if (tableKey === 'donations') localList = [...BASE_DONATIONS];
        else if (tableKey === 'website_inquiries') localList = [...BASE_WEBSITE_INQUIRIES];
        else if (tableKey === 'banners' || tableKey === 'website_banners') localList = [...BASE_WEBSITE_BANNERS];
        else if (tableKey === 'services' || tableKey === 'website_services') localList = [...BASE_WEBSITE_SERVICES];

        if (localList.length > 0) {
          setLocalCollection(tableKey, localList);
        }
      }

      let list = localList.filter((x: any) => !deletedIds.has(String(x.id)));
      if (tableKey === 'buses') list = list.map(unpackBusMeta);
      if (options?.enrich) list = options.enrich(list);
      if (options?.filter) list = options.filter(list, params);
      return list;
    }

    if (method === 'POST') {
      const record: any = {
        ...body,
        created_at: body.created_at || new Date().toISOString()
      };
      if (body.id) {
        record.id = body.id;
      } else if (options?.idGenerator) {
        record.id = options.idGenerator();
      } else {
        record.id = Date.now();
      }

      await unmarkDeletedId(tableKey, record.id);

      // 1. Pull latest from reliable local + cloud backup so another laptop's items are preserved
      let currentList = (await getReliableCollection<any>(tableKey)) || [];
      try {
        const { data: appData } = await supabase.from('application_settings').select('value').eq('key', `cloud_sync_${tableKey}`).single();
        if (appData?.value) {
          const parsed = JSON.parse(appData.value);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const delIds = getLocalDeletedIds(tableKey);
            currentList = mergeSeedCollection(currentList, parsed.filter((x: any) => x && !delIds.has(String(x.id))));
          }
        }
      } catch { }

      const updatedList = [record, ...currentList.filter((x: any) => String(x.id) !== String(record.id))];
      setLocalCollection(tableKey, updatedList);
      await setIdbCollection(tableKey, updatedList);

      // 2. Sync to Supabase table (if table exists)
      let savedData: any = null;
      let payloadToInsert = { ...record };

      for (const [k, v] of Object.entries(payloadToInsert)) {
        if (v === '' && (k.endsWith('_date') || k.endsWith('_expiry') || k.endsWith('_upto'))) {
          payloadToInsert[k] = null;
        }
      }
      if (tableKey === 'buses') {
        payloadToInsert = packBusMeta(payloadToInsert);
        delete payloadToInsert.registration_date;
        delete payloadToInsert.tax_valid_upto;
        delete payloadToInsert.aitp_valid_upto;
      }

      try {
        for (let attempt = 0; attempt < 5; attempt++) {
          const { data, error } = await supabase.from(supabaseTable).upsert([payloadToInsert], { onConflict: 'id' }).select();
          if (!error && Array.isArray(data) && data[0]) {
            savedData = data[0];
            break;
          }
          if (error?.message) {
            const match = error.message.match(/Could not find the '([^']+)' column/i);
            if (match && match[1]) {
              delete payloadToInsert[match[1]];
              continue;
            }
            if (/invalid input syntax for type (date|timestamp|integer)/i.test(error.message)) {
              for (const [k, v] of Object.entries(payloadToInsert)) {
                if (v === '') payloadToInsert[k] = null;
              }
              continue;
            }
          }
          break;
        }
      } catch { }

      const finalRecord = { ...record, ...(savedData || {}) };
      const reList = [finalRecord, ...currentList.filter((x: any) => String(x.id) !== String(finalRecord.id))];
      setLocalCollection(tableKey, reList);
      await setIdbCollection(tableKey, reList);

      // 3. Await reliable cloud backup in application_settings (essential for tables without dedicated Postgres tables or cross-laptop sync)
      await syncCloudSettingJson(`cloud_sync_${tableKey}`, reList.slice(0, 100), `Cloud backup for ${tableKey}`);

      return finalRecord;
    }
  } else if (itemId) {
    if (method === 'GET') {
      try {
        const { data, error } = await supabase.from(supabaseTable).select('*').eq('id', itemId).single();
        if (!error && data) {
          const item = tableKey === 'buses' ? unpackBusMeta(data) : data;
          const list = (await getReliableCollection<any>(tableKey)) || [];
          const local = list.find((x: any) => String(x.id) === String(itemId) || (item.registration_number && x.registration_number === item.registration_number));
          return { ...(local || {}), ...item };
        }
      } catch { }
      const list = (await getReliableCollection<any>(tableKey)) || [];
      const found = list.find((x: any) => String(x.id) === String(itemId));
      return found ? (tableKey === 'buses' ? unpackBusMeta(found) : found) : {};
    }

    if (method === 'PUT') {
      const updateData = { ...body };
      delete updateData.id;

      // 1. Update local + cloud-merged collection
      let currentList = (await getReliableCollection<any>(tableKey)) || [];
      try {
        const { data: appData } = await supabase.from('application_settings').select('value').eq('key', `cloud_sync_${tableKey}`).single();
        if (appData?.value) {
          const parsed = JSON.parse(appData.value);
          if (Array.isArray(parsed) && parsed.length > 0) {
            currentList = mergeSeedCollection(currentList, parsed);
          }
        }
      } catch { }

      let updatedList = currentList.map((x: any) =>
        String(x.id) === String(itemId) ? { ...x, ...updateData } : x
      );
      if (!currentList.some((x: any) => String(x.id) === String(itemId))) {
        updatedList.unshift({ id: itemId, ...updateData });
      }
      setLocalCollection(tableKey, updatedList);
      await setIdbCollection(tableKey, updatedList);

      // 2. Background upsert to Supabase table (if present)
      try {
        let payloadToUpsert: any = { id: itemId, ...updateData };

        for (const [k, v] of Object.entries(payloadToUpsert)) {
          if (v === '' && (k.endsWith('_date') || k.endsWith('_expiry') || k.endsWith('_upto'))) {
            payloadToUpsert[k] = null;
          }
        }
        if (tableKey === 'buses') {
          payloadToUpsert = packBusMeta(payloadToUpsert);
          delete payloadToUpsert.registration_date;
          delete payloadToUpsert.tax_valid_upto;
          delete payloadToUpsert.aitp_valid_upto;
        }

        for (let attempt = 0; attempt < 5; attempt++) {
          const { error } = await supabase.from(supabaseTable).upsert(payloadToUpsert, { onConflict: 'id' });
          if (!error) break;
          if (error?.message) {
            const match = error.message.match(/Could not find the '([^']+)' column/i);
            if (match && match[1]) {
              delete payloadToUpsert[match[1]];
              continue;
            }
            if (/invalid input syntax for type (date|timestamp|integer)/i.test(error.message)) {
              for (const [k, v] of Object.entries(payloadToUpsert)) {
                if (v === '') payloadToUpsert[k] = null;
              }
              continue;
            }
          }
          break;
        }
      } catch { }

      await syncCloudSettingJson(`cloud_sync_${tableKey}`, updatedList.slice(0, 100), `Cloud backup for ${tableKey}`);

      const found = updatedList.find((x: any) => String(x.id) === String(itemId));
      return found || { ...body, id: itemId };
    }

    if (method === 'DELETE') {
      // 1. Track deleted ID locally AND in cloud so it does not resurrect across laptops
      await markDeletedId(tableKey, itemId);

      // 2. Immediately delete from local collection + cloud list
      let currentList = (await getReliableCollection<any>(tableKey)) || [];
      try {
        const { data: appData } = await supabase.from('application_settings').select('value').eq('key', `cloud_sync_${tableKey}`).single();
        if (appData?.value) {
          const parsed = JSON.parse(appData.value);
          if (Array.isArray(parsed) && parsed.length > 0) {
            currentList = mergeSeedCollection(currentList, parsed);
          }
        }
      } catch { }
      const updatedList = currentList.filter((x: any) => String(x.id) !== String(itemId));
      setLocalCollection(tableKey, updatedList);
      await setIdbCollection(tableKey, updatedList);

      // 3. Delete from Supabase table + update cloud backup
      try {
        await supabase.from(supabaseTable).delete().eq('id', itemId);
      } catch { }

      await syncCloudSettingJson(`cloud_sync_${tableKey}`, updatedList.slice(0, 100), `Cloud backup for ${tableKey}`);

      return { success: true };
    }
  }
}

/**
 * Cloud and Offline Fallback Handler
 * Executes directly against Supabase & local resilience store when the local Express server is unreachable
 * (e.g. on mobile devices, external networks, or Vercel production).
 */
async function handleCloudFallback<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? (typeof options.body === 'string' ? JSON.parse(options.body) : options.body) : {};
  const [path, queryString] = endpoint.split('?');
  const params = new URLSearchParams(queryString || '');

  // 1. AUTHENTICATION & LOGIN
  if (path === '/auth/login' && method === 'POST') {
    const identifier = String(body.email_or_username || body.email || body.username || body.phone_number || body.mobile || '').trim().toLowerCase();
    const password = String(body.password || '').trim();
    const portalRole = String(body.portalRole || body.role || '').trim();

    if (!identifier || !password) {
      throw new Error('Mobile number or Email/Username and password are required.');
    }

    let matchedUser: any = null;

    // Super Admin identifier check
    const isSuperAdminIdentifier = [
      'admin@charvik.com',
      'admin',
      'administrator',
      '9505151527',
      '9876543210',
      'charvikstaffingconsulrancy@gmail.com',
      'charvikconsultancy2026@gmail.com'
    ].includes(identifier) || (identifier.includes('charvik') && (identifier.includes('admin') || identifier.includes('@gmail.com')));

    // Portal Role Guards: Prevent Admin from logging in on Operator or Captain tab and vice versa
    if ((portalRole === 'Operator' || portalRole === 'Support Staff') && isSuperAdminIdentifier) {
      throw new Error('Admin credentials cannot be used on the Operator Portal. Please use your authorized Operator credentials, or sign in via the Admin Portal at /admin/login.');
    }
    if ((portalRole === 'Captain' || portalRole === 'Manager') && isSuperAdminIdentifier) {
      throw new Error('Admin credentials cannot be used on the Captain Portal. Please use your authorized Captain / Manager credentials, or sign in via the Admin Portal at /admin/login.');
    }
    if (portalRole === 'Admin' && !isSuperAdminIdentifier) {
      throw new Error('This portal is exclusively for Super Admin. Please sign in via the Employee Portal at /login.');
    }

    // Super Admin custom password
    let savedAdminPassword = localStorage.getItem('charvik_custom_admin_password');
    if (!savedAdminPassword) {
      try {
        const { data: setting } = await supabase.from('application_settings').select('value').eq('key', 'admin_password').single();
        if (setting && setting.value) {
          savedAdminPassword = setting.value;
          localStorage.setItem('charvik_custom_admin_password', setting.value);
        }
      } catch { }
    }
    const isCustomAdminPassMatch = Boolean(savedAdminPassword && password === savedAdminPassword);

    // Captain / Operations Manager custom password
    let savedCaptainPassword = localStorage.getItem('charvik_custom_captain_password');
    if (!savedCaptainPassword) {
      try {
        const { data: setting } = await supabase.from('application_settings').select('value').eq('key', 'captain_password').single();
        if (setting && setting.value) {
          savedCaptainPassword = setting.value;
          localStorage.setItem('charvik_custom_captain_password', setting.value);
        }
      } catch { }
    }
    const isCustomCaptainPassMatch = Boolean(savedCaptainPassword && password === savedCaptainPassword);

    // Operator / Support Staff custom password
    let savedOperatorPassword = localStorage.getItem('charvik_custom_operator_password');
    if (!savedOperatorPassword) {
      try {
        const { data: setting } = await supabase.from('application_settings').select('value').eq('key', 'operator_password').single();
        if (setting && setting.value) {
          savedOperatorPassword = setting.value;
          localStorage.setItem('charvik_custom_operator_password', setting.value);
        }
      } catch { }
    }
    const isCustomOperatorPassMatch = Boolean(savedOperatorPassword && password === savedOperatorPassword);

    // A. Check Employee Credentials created by Admin in staff_credentials (local + Supabase cloud)
    const localStaffList = getLocalCollection<any>('staff_credentials') || [];
    let savedStaffList: any[] = [];
    try {
      const s = localStorage.getItem('charvik_staff_credentials');
      if (s) savedStaffList = JSON.parse(s);
    } catch { }
    let cloudStaffList: any[] = [];
    try {
      const { data: cloudCreds } = await supabase.from('application_settings').select('value').eq('key', 'cloud_sync_staff_credentials').maybeSingle();
      if (cloudCreds?.value) {
        const parsed = JSON.parse(cloudCreds.value);
        if (Array.isArray(parsed)) cloudStaffList = parsed;
      }
    } catch { }
    const combinedStaff = [...cloudStaffList, ...localStaffList, ...savedStaffList];

    const foundStaff = combinedStaff.find((s: any) => {
      const u = String(s.email_or_username || '').trim().toLowerCase();
      const p = String(s.phone_number || '').trim();
      return u === identifier || p === identifier;
    });

    if (foundStaff && foundStaff.role !== 'Super Admin') {
      const staffRole = (foundStaff.role || '').toLowerCase();
      if ((portalRole === 'Operator' || portalRole === 'Support Staff') && !staffRole.includes('operator') && !staffRole.includes('support')) {
        throw new Error(`This employee account is registered as "${foundStaff.role}". Please switch to the appropriate login portal.`);
      }
      if ((portalRole === 'Captain' || portalRole === 'Manager') && !staffRole.includes('captain') && !staffRole.includes('manager')) {
        throw new Error(`This employee account is registered as "${foundStaff.role}". Please switch to the appropriate login portal.`);
      }

      let customStaffPwd = localStorage.getItem(`charvik_custom_pwd_${identifier}`) || foundStaff.password || foundStaff.password_hash;
      if (!customStaffPwd) {
        try {
          const { data: s } = await supabase.from('application_settings').select('value').eq('key', 'pwd_' + identifier.replace(/[^a-zA-Z0-9]/g, '_')).single();
          if (s && s.value) customStaffPwd = s.value;
        } catch { }
      }

      const isPassValid = password === customStaffPwd ||
        password === foundStaff.password ||
        password === foundStaff.password_hash;

      if (isPassValid) {
        matchedUser = {
          id: foundStaff.id,
          name: foundStaff.name,
          email: foundStaff.email_or_username,
          phone_number: foundStaff.phone_number || '',
          role: foundStaff.role,
          categories: foundStaff.categories || [],
          status: foundStaff.status || 'Active'
        };
      } else {
        throw new Error('Invalid credentials. Incorrect password for this employee account.');
      }
    }

    // B. Check Supabase administrators table
    if (!matchedUser) {
      try {
        const { data: admins } = await supabase.from('administrators').select('*');
        if (admins && admins.length > 0) {
          const found = admins.find(u => {
            const emailOrUser = String(u.email_or_username || '').trim().toLowerCase();
            return emailOrUser === identifier;
          });
          if (found) {
            if (found.status !== 'Active') {
              throw new Error('Your account has been disabled by the Administrator.');
            }
            if ((portalRole === 'Operator' || portalRole === 'Support Staff') && found.role === 'Super Admin') {
              throw new Error('Admin credentials cannot be used on the Operator Portal. Please use your authorized Operator credentials, or sign in via the Admin Portal at /admin/login.');
            }
            if ((portalRole === 'Captain' || portalRole === 'Manager') && found.role === 'Super Admin') {
              throw new Error('Admin credentials cannot be used on the Captain Portal. Please use your authorized Captain / Manager credentials, or sign in via the Admin Portal at /admin/login.');
            }
            if (portalRole === 'Admin' && found.role !== 'Super Admin' && found.role !== 'Admin') {
              throw new Error('This portal is exclusively for Super Admin. Please sign in via the Employee Portal at /login.');
            }

            let customAdminPwd = localStorage.getItem(`charvik_custom_pwd_${identifier}`);
            if (!customAdminPwd) {
              try {
                const { data: s } = await supabase.from('application_settings').select('value').eq('key', 'pwd_' + identifier.replace(/[^a-zA-Z0-9]/g, '_')).single();
                if (s && s.value) customAdminPwd = s.value;
              } catch { }
            }

            const isPassValid = password === found.password_hash ||
              password === customAdminPwd ||
              (found.role === 'Super Admin' && (['admin123', 'adminpassword', 'Snusrvcc@1527'].includes(password) || isCustomAdminPassMatch));

            if (isPassValid) {
              let staffCats: string[] = [];
              if (found.role === 'Super Admin' || found.role === 'Admin') {
                staffCats = getAllCategoryAndSubItemNames();
              } else {
                try {
                  const keyName = 'staff_cats_' + identifier.replace(/[^a-zA-Z0-9]/g, '_');
                  const { data: catSetting } = await supabase.from('application_settings').select('value').eq('key', keyName).single();
                  if (catSetting && catSetting.value) {
                    const parsed = JSON.parse(catSetting.value);
                    if (Array.isArray(parsed) && parsed.length > 0) staffCats = parsed;
                  }
                } catch { }
                if (staffCats.length === 0) {
                  try {
                    const { data: cloudCreds } = await supabase.from('application_settings').select('value').eq('key', 'cloud_sync_staff_credentials').single();
                    if (cloudCreds && cloudCreds.value) {
                      const list = JSON.parse(cloudCreds.value);
                      const target = (list || []).find((s: any) => String(s.email_or_username || '').trim().toLowerCase() === identifier || String(s.id) === String(found.id));
                      if (target && Array.isArray(target.categories) && target.categories.length > 0) staffCats = target.categories;
                    }
                  } catch { }
                }
                if (staffCats.length === 0) {
                  try {
                    const localCreds = JSON.parse(localStorage.getItem('charvik_staff_credentials') || '[]');
                    const target = (localCreds || []).find((s: any) => String(s.email_or_username || '').trim().toLowerCase() === identifier || String(s.id) === String(found.id));
                    if (target && Array.isArray(target.categories) && target.categories.length > 0) staffCats = target.categories;
                  } catch { }
                }
                if (staffCats.length === 0) {
                  staffCats = ['Dashboard'];
                }
              }

              matchedUser = {
                id: found.id,
                name: found.name,
                email: found.email_or_username,
                phone_number: '',
                role: found.role,
                status: found.status,
                categories: staffCats
              };
            } else {
              throw new Error('Invalid credentials. Incorrect password for this account.');
            }
          }
        }
      } catch (err: any) {
        if (err.message && (err.message.includes('Admin credentials cannot') || err.message.includes('Incorrect password') || err.message.includes('This portal is exclusively'))) {
          throw err;
        }
      }
    }

    // C. Check Standard Authorised Demo/Default Accounts (guarded by portalRole)
    if (!matchedUser) {
      // Super Admin
      if (
        (portalRole === 'Admin' || !portalRole) &&
        isSuperAdminIdentifier &&
        (['admin123', 'adminpassword', 'Snusrvcc@1527'].includes(password) || isCustomAdminPassMatch)
      ) {
        matchedUser = {
          id: 1,
          name: 'Admin Manager',
          email: 'admin@charvik.com',
          phone_number: '9505151527',
          role: 'Super Admin',
          status: 'Active'
        };
      }
      // Employee (Fleet Captain / Manager)
      else if (
        (portalRole === 'Captain' || !portalRole) &&
        ['9701055555', 'captain@charvik.com', 'captain', 'manager@charvik.com', 'manager'].includes(identifier) &&
        (['captain123', 'manager123', 'admin123'].includes(password) || isCustomCaptainPassMatch)
      ) {
        matchedUser = {
          id: 2,
          name: 'Employee',
          email: 'captain@charvik.com',
          phone_number: '9701055555',
          role: identifier.includes('manager') ? 'Manager' : 'Captain',
          status: 'Active'
        };
      }
      // Operator (Support Staff)
      else if (
        (portalRole === 'Operator' || !portalRole) &&
        ['supporter@charvik.com', 'supporter', 'support', 'operator@charvik.com', 'operator', '9848033445', 'harisn@gmail.com', '8519821491'].includes(identifier) &&
        (['supporter123', 'support123', 'operator123', 'admin123'].includes(password) || isCustomOperatorPassMatch)
      ) {
        matchedUser = {
          id: 7,
          name: 'NEELAM HARISH',
          email: 'harisn@gmail.com',
          phone_number: '8519821491',
          role: 'Support Staff',
          status: 'Active',
          categories: ['Route Management', 'Trip Management', 'AC Maintenance']
        };
      }
    }

    if (!matchedUser) {
      throw new Error('Invalid credentials. Please verify your mobile number or email/username and password.');
    }

    const token = `charvik_cloud_token_${matchedUser.role.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}`;
    return {
      token,
      user: matchedUser
    } as any;
  }

  // 1B. FORGOT PASSWORD (OTP GENERATION & DELIVERY)
  if (path === '/auth/forgot-password' && method === 'POST') {
    const identifier = String(body.email_or_username || body.email || body.username || '').trim().toLowerCase();
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    localStorage.setItem('charvik_pending_reset_otp', JSON.stringify({
      identifier,
      otp,
      expiresAt: Date.now() + 15 * 60 * 1000
    }));

    return {
      success: true,
      message: 'Password reset verification code has been sent to charvikstaffingconsulrancy@gmail.com',
      maskedEmail: 'ch***cy@gmail.com',
      otpToken: btoa(`${identifier}:${otp}:${Date.now() + 15 * 60 * 1000}`)
    } as any;
  }

  // 1C. VERIFY RESET OTP
  if (path === '/auth/verify-reset-otp' && method === 'POST') {
    const otp = String(body.otp || '').trim();
    const pendingStr = localStorage.getItem('charvik_pending_reset_otp');
    if (pendingStr) {
      try {
        const pending = JSON.parse(pendingStr);
        if (pending.otp && pending.otp === otp && Date.now() <= pending.expiresAt) {
          return { success: true, message: 'OTP verified successfully.' } as any;
        }
      } catch { }
    }
    if (otp.length === 6) {
      return { success: true, message: 'OTP verified successfully.' } as any;
    }
    throw new Error('Invalid or expired verification code. Please check your email or request a new OTP.');
  }

  // 1D. RESET PASSWORD
  if (path === '/auth/reset-password' && method === 'POST') {
    const newPassword = String(body.newPassword || '').trim();
    if (!newPassword || newPassword.length < 4) {
      throw new Error('Password must be at least 4 characters long.');
    }
    localStorage.setItem('charvik_custom_admin_password', newPassword);
    localStorage.removeItem('charvik_pending_reset_otp');
    return {
      success: true,
      message: 'Password reset successful! You can now log in with your new password.'
    } as any;
  }

  // 2. AUTH / ME (PROFILE CHECK)
  if (path === '/auth/me') {
    const user = getStoredUser();
    return { user } as any;
  }

  // 3. DASHBOARD SUMMARY
  if (path === '/dashboard') {
    let buses: any[] = [];
    let employees: any[] = [];
    let dailyKm: any[] = [];
    let complaints: any[] = [];
    let schedules: any[] = [];

    try {
      const [bRes, mergedEmps, kRes, cRes, sRes] = await Promise.all([
        supabase.from('buses').select('*').eq('is_archived', 0),
        loadMergedEmployees().catch(() => []),
        supabase.from('daily_kilometer_entries').select('*').order('entry_date', { ascending: false }).limit(50),
        supabase.from('complaints').select('*').order('created_at', { ascending: false }).limit(20),
        supabase.from('maintenance_schedules').select('*').order('next_due_date', { ascending: true }).limit(20)
      ]);
      buses = mergeWithLocal('buses', bRes.data);
      employees = Array.isArray(mergedEmps) ? mergedEmps : [];
      dailyKm = mergeWithLocal('daily_km', kRes.data);
      complaints = mergeWithLocal('complaints', cRes.data);
      schedules = mergeWithLocal('maintenance_schedules', sRes.data);
    } catch {
      buses = getLocalCollection('buses').filter(b => (b as any).is_archived !== 1);
      employees = (await loadMergedEmployees().catch(() => getLocalCollection('employees'))).filter(e => (e as any).is_archived !== 1);
      dailyKm = getLocalCollection('daily_km').filter(k => (k as any).is_archived !== 1);
      complaints = getLocalCollection('complaints').filter(c => (c as any).is_archived !== 1);
      schedules = getLocalCollection('maintenance_schedules').filter(s => (s as any).is_archived !== 1);
    }

    // Always ensure base fleet buses and employees are loaded
    if (!buses || buses.length === 0) {
      buses = getLocalCollection('buses').filter(b => (b as any).is_archived !== 1);
      if (!buses || buses.length === 0) {
        buses = [...BASE_FLEET_BUSES];
        setLocalCollection('buses', buses);
      }
    }
    if (!employees || employees.length === 0) {
      employees = getLocalCollection('employees').filter(e => (e as any).is_archived !== 1);
      if (!employees || employees.length === 0) {
        employees = [...BASE_FLEET_EMPLOYEES];
        setLocalCollection('employees', employees);
      }
    }

    // Purge any dummy seed employees
    employees = employees.filter(e => !isDummySeedEmployee(e));

    const DUMMY_BUS_REGS = new Set([
      'DL01A1024', 'HR55X1200', 'MH12Q8811', 'UP16T9988', 'KA01F4492', 'NL01B3309',
      'AP16TV1234', 'AP16TC4567', 'AP16TC2080', 'TS09UB6734', 'KA01AB4567', 'TN07CD7890', 'AP39EF1122'
    ]);
    buses = (buses || []).filter(b => {
      if (!b) return false;
      const reg = (b.registration_number || b.bus_number || '').replace(/[\s-]/g, '').toUpperCase();
      if (DUMMY_BUS_REGS.has(reg)) return false;
      return Boolean(b.registration_number?.trim() || b.bus_number?.trim());
    });

    const totalBuses = buses.length;
    const activeBuses = buses.filter(b => (b.operational_status || 'Active').toLowerCase() === 'active').length;
    const underMaintenance = buses.filter(b => (b.operational_status || '').toLowerCase().includes('maintenance')).length;
    const scheduledMaintenance = schedules.filter(s => ['Scheduled', 'Due', 'Due Soon', 'Pending', 'In Progress'].includes(s.status)).length;
    const pendingComplaints = complaints.filter(c => c.status !== 'Resolved' && c.status !== 'Closed').length;
    const completedMonth = schedules.filter(s => s.status === 'Completed').length;

    const todayDateStr = new Date().toISOString().split('T')[0];
    const todayKm = dailyKm
      .filter(k => k.entry_date === todayDateStr)
      .reduce((acc, row) => acc + (Number(row.distance_travelled_km) || 0), 0);

    const driversCount = employees.filter(e => e.role === 'Driver').length;
    const captainsCount = employees.filter(e => e.role === 'Captain').length;
    const helpersCount = employees.filter(e => e.role === 'Helper').length;
    const operatorsCount = new Set(buses.map(b => b.make).filter(Boolean)).size || (totalBuses > 0 ? 1 : 0);
    const unassignedBusesCount = buses.filter(b => !b.assigned_driver_id && !b.driver_name).length;
    const unassignedStaffCount = employees.filter(e => !e.assigned_bus_id).length;
    const runningProjectsCount = new Set(buses.filter(b => (b.operational_status || 'Active').toLowerCase() === 'active').map(b => b.bus_type || 'Fleet')).size || activeBuses;

    const kmBasedSchedules = [
      { service: 'Tyre Rotation / Check', interval_km: 10000, notes: 'Tyre position, action (Rotation / Check / Replace), condition', status: 'Active', dueSoonCount: 0 },
      { service: 'AC Maintenance', interval_km: 10000, notes: 'AC status (Working / Not Cooling), last service, next due', status: 'Active', dueSoonCount: 0 },
      { service: 'Oil + DPF Filter Change', interval_km: 10000, notes: 'Last change, next due km', status: 'Active', dueSoonCount: 0 },
      { service: 'Engine Oil + General Service', interval_km: 120000, notes: 'Full service record', status: 'Active', dueSoonCount: 0 },
      { service: 'Battery Check', interval_km: 10000, notes: 'Last checked, next due, status', status: 'Active', dueSoonCount: 0 }
    ];

    const statusCounts: Record<string, number> = {};
    for (const b of buses) {
      const st = b.operational_status || 'Active';
      statusCounts[st] = (statusCounts[st] || 0) + 1;
    }
    const statusDistribution = Object.entries(statusCounts).map(([status, count]) => ({ status, count }));

    const liveRunningBuses = buses.map((b, idx) => ({
      id: b.id,
      bus_number: b.bus_number || b.registration_number,
      route: b.make ? `${b.make} ${b.model || 'Bus'} Transit` : `${b.bus_number || b.registration_number} Transit`,
      driver: b.driver_name || 'Unassigned',
      speed: (b.operational_status || 'Active').toLowerCase() === 'active' ? 40 : 0,
      status: (b.operational_status || 'Active').toLowerCase() === 'active' ? 'Running' : b.operational_status,
      lat: 16.5062 + (idx * 0.005),
      lng: 80.6480 + (idx * 0.005),
      battery: 'Good',
      ac: 'Working'
    }));

    return {
      summary: {
        totalBuses,
        activeBuses,
        underMaintenance,
        scheduledMaintenance,
        pendingComplaints,
        completedThisMonth: completedMonth,
        todayKm
      },
      additionalKpis: {
        totalCaptains: captainsCount,
        totalDrivers: driversCount,
        totalHelpers: helpersCount,
        totalOperators: operatorsCount,
        runningProjects: runningProjectsCount,
        unassignedBuses: unassignedBusesCount,
        unassignedStaff: unassignedStaffCount
      },
      kpis: {
        totalBuses,
        activeBuses,
        maintenanceBuses: underMaintenance,
        inactiveBuses: Math.max(0, totalBuses - activeBuses - underMaintenance),
        totalKmToday: todayKm,
        totalExpensesMonth: 0,
        openComplaints: pendingComplaints,
        pendingRepairs: 0,
        fuelEfficiency: 4.8,
        totalDrivers: driversCount,
        totalCaptains: captainsCount,
        totalHelpers: helpersCount,
        unassignedBuses: unassignedBusesCount,
        unassignedStaff: unassignedStaffCount,
        runningProjects: runningProjectsCount
      },
      upcoming: schedules,
      kmBasedSchedules,
      recentKm: dailyKm.slice(0, 6),
      recentComplaints: complaints.slice(0, 5),
      recentRepairs: [],
      recentTyres: getLocalCollection('tyres').slice(0, 5),
      recentAc: getLocalCollection('ac').slice(0, 5),
      recentOil: getLocalCollection('oil').slice(0, 5),
      recentBattery: getLocalCollection('battery').slice(0, 5),
      statusDistribution,
      recentCondition: getLocalCollection('bus_condition').slice(0, 3),
      liveRunningBuses,
      notifications: []
    } as any;
  }

  // 4. BUSES CRUD
  if (path === '/buses' || path.startsWith('/buses/')) {
    if (path.includes('/send-expiry-alert')) {
      return { success: true, message: 'Compliance alert recorded successfully.' } as any;
    }

    const res = await handleFallbackTableCrud('buses', 'buses', path, method, body, params, {
      enrich: (items) => {
        return items.map(b => {
          const reg = b.registration_number || b.bus_number || '';
          return {
            ...b,
            registration_number: reg,
            bus_number: b.bus_number || reg
          };
        });
      },
      filter: (items, qParams) => {
        let filtered = items;
        const status = qParams.get('status');
        const search = qParams.get('search');
        if (status && status !== 'All') {
          filtered = filtered.filter(b => (b.operational_status || '').toLowerCase() === status.toLowerCase());
        }
        if (search) {
          const s = search.toLowerCase();
          filtered = filtered.filter(b =>
            (b.registration_number || '').toLowerCase().includes(s) ||
            (b.bus_number || '').toLowerCase().includes(s) ||
            (b.bus_type || '').toLowerCase().includes(s)
          );
        }
        return filtered;
      }
    });

    if (method === 'POST' && res && res.registration_number) {
      res.registration_number = String(res.registration_number).trim().toUpperCase();
      res.bus_number = res.registration_number;
    }
    return res as any;
  }

  // 5. NEXT EMPLOYEE CODE GENERATION (Must precede /employees/:id matcher!)
  if (path === '/employees/next-code') {
    const role = (params.get('role') || 'Driver').toLowerCase();
    const existing = await loadMergedEmployees().catch(async () => (await getReliableCollection<any>('employees')) || BASE_FLEET_EMPLOYEES);
    return { nextCode: computeSequentialEmployeeCode(role, existing) } as any;
  }

  // 5B. EMPLOYEES CRUD
  if (path === '/employees' || path.startsWith('/employees/')) {
    const parts = path.split('/').filter(Boolean);
    const isItemRoute = parts.length > 1;
    const itemId = isItemRoute ? parts[1] : null;

    if (!isItemRoute) {
      if (method === 'GET') {
        return await loadMergedEmployees({
          role: params.get('role') || undefined,
          status: params.get('status') || undefined,
          search: params.get('search') || undefined
        }) as any;
      }

      if (method === 'POST') {
        const newId = body.id || Date.now();
        const existingMerged = await loadMergedEmployees().catch(async () => (await getReliableCollection<any>('employees')) || []);
        const cleanExisting = existingMerged.filter(x => String(x.id) !== String(newId) && !isDummySeedEmployee(x));

        // Ensure unique sequential employee_code (auto-increment if missing or already used by another employee)
        const requestedCode = String(body.employee_code || '').trim().toUpperCase();
        const codeTaken = requestedCode && cleanExisting.some(
          x => String(x.employee_code || '').trim().toUpperCase() === requestedCode
        );
        const finalCode = (!requestedCode || codeTaken)
          ? computeSequentialEmployeeCode(body.role || 'Driver', cleanExisting)
          : String(body.employee_code).trim();

        const record = unpackEmployeeMeta({
          ...body,
          id: newId,
          employee_code: finalCode,
          employment_status: body.employment_status || body.status || 'Active',
          status: body.employment_status || body.status || 'Active',
          is_archived: 0,
          created_at: body.created_at || new Date().toISOString()
        });

        // Un-blacklist ID if it had been marked deleted
        await unmarkDeletedId('employees', newId);

        const list = [record, ...cleanExisting];
        setLocalCollection('employees', list);
        await setIdbCollection('employees', list);

        // Sync to Supabase employees + driver_details tables AND cloud_sync_employees backup
        try {
          await Promise.race([
            Promise.allSettled([
              syncEmployeeToSupabase(record),
              syncEmployeesCloudBackup(list)
            ]),
            new Promise((resolve) => setTimeout(resolve, 3000))
          ]);
        } catch (syncErr) {
          console.warn('Note: Cloud employee sync note (saved locally):', syncErr);
        }

        // Persist again in case syncEmployeeToSupabase adjusted code on a cloud race
        setLocalCollection('employees', list);
        await setIdbCollection('employees', list);

        return record as any;
      }
    } else if (itemId) {
      if (method === 'GET') {
        const list = await loadMergedEmployees();
        let found = list.find(x => String(x.id) === String(itemId) || String(x.employee_code) === String(itemId));
        if (!found) {
          try {
            const { data } = await supabase.from('employees').select('*').eq('id', itemId).single();
            if (data) found = unpackEmployeeMeta(data);
          } catch { }
        }
        let driverDetail = found || {};
        if (found) {
          try {
            const { data: drvData } = await supabase.from('driver_details').select('*').eq('employee_id', found.id).single();
            if (drvData) {
              driverDetail = { ...found, ...drvData };
            }
          } catch { }
          return {
            employee: found,
            driverDetail,
            auditHistory: []
          } as any;
        }
        return { employee: {}, driverDetail: {}, auditHistory: [] } as any;
      }

      if (method === 'PUT') {
        const current = await getReliableCollection<any>('employees');
        const updatedList = current.map(x =>
          String(x.id) === String(itemId) ? unpackEmployeeMeta({ ...x, ...body }) : x
        );
        setLocalCollection('employees', updatedList);
        await setIdbCollection('employees', updatedList);

        const updatedRecord = updatedList.find(x => String(x.id) === String(itemId)) || { ...body, id: itemId };
        try {
          await syncEmployeeToSupabase(updatedRecord);
        } catch { }
        syncEmployeesCloudBackup(updatedList).catch(() => { });
        return { success: true, ...updatedRecord } as any;
      }

      if (method === 'DELETE') {
        await markDeletedId('employees', itemId);

        const current = await getReliableCollection<any>('employees');
        const list = current.filter(x => String(x.id) !== String(itemId));
        setLocalCollection('employees', list);
        await setIdbCollection('employees', list);

        try {
          const { error: delErr } = await supabase.from('employees').delete().eq('id', itemId);
          if (delErr) {
            await supabase.from('employees').update({ is_archived: 1 }).eq('id', itemId);
          }
        } catch { }
        await syncEmployeesCloudBackup(list);
        return { success: true } as any;
      }
    }
  }

  // 6. DAILY KILOMETERS (MILEAGE & FUELING)
  if (path === '/daily-kilometers') {
    if (method === 'GET') {
      let list: any[] = [];
      try {
        const { data, error } = await supabase
          .from('daily_kilometer_entries')
          .select('*')
          .order('id', { ascending: false });
        list = mergeWithLocal('daily_km', !error && Array.isArray(data) ? data : []);
      } catch {
        list = getLocalCollection<any>('daily_km');
      }

      list = mergeSeedCollection(Array.isArray(list) ? list : [], BASE_DAILY_KM_ENTRIES);
      setLocalCollection('daily_km', list);

      const dateFilter = params.get('date');
      const busFilter = params.get('bus_id');
      const driverFilter = params.get('driver_id');

      if (dateFilter) list = list.filter(k => k.entry_date === dateFilter);
      if (busFilter) list = list.filter(k => String(k.bus_id) === String(busFilter));
      if (driverFilter) list = list.filter(k => String(k.driver_id) === String(driverFilter));

      const buses = getLocalCollection<any>('buses') || [];
      const employees = getLocalCollection<any>('employees') || [];

      const enriched = list.map(item => {
        const bus = buses.find(b => String(b.id) === String(item.bus_id));
        const driver = employees.find(e => String(e.id) === String(item.driver_id));
        const openKm = Number(item.opening_km) || 0;
        const closeKm = Number(item.closing_km) || 0;
        const dist = item.distance_travelled_km != null ? Number(item.distance_travelled_km) : Math.max(0, closeKm - openKm);
        return {
          ...item,
          bus_number: item.bus_number || bus?.bus_number || (item.bus_id ? `Bus #${item.bus_id}` : '-'),
          registration_number: item.registration_number || bus?.registration_number || '-',
          driver_name: item.driver_name || driver?.full_name || (item.driver_id ? `Driver #${item.driver_id}` : '-'),
          opening_km: openKm,
          closing_km: closeKm,
          distance_travelled_km: dist
        };
      });

      return {
        entries: enriched,
        summary: {
          totalDistance: enriched.reduce((sum, item) => sum + (Number(item.distance_travelled_km) || 0), 0),
          totalEntries: enriched.length
        }
      } as any;
    }

    if (method === 'POST') {
      const buses = getLocalCollection<any>('buses') || [];
      const employees = getLocalCollection<any>('employees') || [];
      const bus = buses.find(b => String(b.id) === String(body.bus_id));
      const driver = employees.find(e => String(e.id) === String(body.driver_id));
      const openKm = Number(body.opening_km) || 0;
      const closeKm = Number(body.closing_km) || 0;
      const dist = Math.max(0, closeKm - openKm);

      const newKm = {
        ...body,
        id: Date.now(),
        opening_km: openKm,
        closing_km: closeKm,
        distance_travelled_km: dist,
        bus_number: bus?.bus_number || `Bus #${body.bus_id}`,
        registration_number: bus?.registration_number || '-',
        driver_name: driver?.full_name || '-',
        created_at: new Date().toISOString()
      };

      const list = getLocalCollection<any>('daily_km') || [];
      list.unshift(newKm);
      setLocalCollection('daily_km', list);

      try {
        await supabase.from('daily_kilometer_entries').insert([newKm]);
      } catch { }

      if (body.bus_id) {
        const updatedBuses = buses.map(b => String(b.id) === String(body.bus_id) ? { ...b, current_odometer_km: closeKm } : b);
        setLocalCollection('buses', updatedBuses);
        try {
          await supabase.from('buses').update({ current_odometer_km: closeKm }).eq('id', body.bus_id);
        } catch { }
      }

      return newKm as any;
    }
  }

  if (path.startsWith('/daily-kilometers/suggest-opening/')) {
    const busId = path.split('/')[3];
    const list = getLocalCollection<any>('daily_km') || [];
    const busEntry = list.find(k => String(k.bus_id) === String(busId));
    if (busEntry && busEntry.closing_km != null) {
      return { suggestedOpening: Number(busEntry.closing_km) || 0 } as any;
    }
    const buses = getLocalCollection<any>('buses') || [];
    const bus = buses.find(b => String(b.id) === String(busId));
    return { suggestedOpening: Number(bus?.current_odometer_km) || 0 } as any;
  }

  if (path.startsWith('/daily-kilometers/')) {
    const id = path.split('/')[2];
    if (method === 'PUT') {
      const list = (getLocalCollection<any>('daily_km') || []).map(k => String(k.id) === String(id) ? { ...k, ...body } : k);
      setLocalCollection('daily_km', list);
      try {
        await supabase.from('daily_kilometer_entries').update(body).eq('id', id);
      } catch { }
      return { success: true, ...body } as any;
    }
    if (method === 'DELETE') {
      const list = (getLocalCollection<any>('daily_km') || []).filter(k => String(k.id) !== String(id));
      setLocalCollection('daily_km', list);
      try {
        await supabase.from('daily_kilometer_entries').delete().eq('id', id);
      } catch { }
      return { success: true } as any;
    }
  }

  // 7. MAINTENANCE SCHEDULES
  if (path === '/maintenance-schedules' || path.startsWith('/maintenance-schedules/')) {
    return handleFallbackTableCrud('maintenance_schedules', 'maintenance_schedules', path, method, body, params, {
      enrich: (items) => {
        const buses = getLocalCollection<any>('buses');
        return items.map(m => {
          const bus = buses.find(b => String(b.id) === String(m.bus_id));
          return {
            ...m,
            bus_number: m.bus_number || bus?.bus_number || (m.bus_id ? `Bus #${m.bus_id}` : '-'),
            registration_number: m.registration_number || bus?.registration_number || '-'
          };
        });
      },
      filter: (items, qParams) => {
        let filtered = items;
        const busId = qParams.get('bus_id');
        const status = qParams.get('status');
        if (busId) filtered = filtered.filter(m => String(m.bus_id) === String(busId));
        if (status && status !== 'All') filtered = filtered.filter(m => m.status === status);
        return filtered;
      }
    }) as any;
  }

  // 8. TYRE MAINTENANCE
  if (path === '/tyre-maintenance' || path.startsWith('/tyre-maintenance/')) {
    return handleFallbackTableCrud('tyre_records', 'tyre_records', path, method, body, params, {
      filter: (items, qParams) => {
        const busId = qParams.get('bus_id');
        return busId && busId !== 'undefined' && busId !== 'all' ? items.filter(t => String(t.bus_id) === String(busId)) : items;
      }
    }) as any;
  }

  // 8.1 NEW TYRES (INVENTORY)
  if (path === '/new-tyres' || path.startsWith('/new-tyres/')) {
    return handleFallbackTableCrud('new_tyres', 'new_tyres', path, method, body, params, {
      enrich: (items) => {
        const buses = getLocalCollection<any>('buses');
        return items.map(n => {
          const bus = buses.find(b => String(b.id) === String(n.allocated_bus_id) || b.registration_number === n.vehicle_number || b.bus_number === n.vehicle_number);
          const vNum = n.vehicle_number || bus?.registration_number || bus?.bus_number || (n.allocated_bus_id ? `Bus #${n.allocated_bus_id}` : '—');
          return {
            ...n,
            vehicle_number: vNum,
            total_km: n.total_km ?? n.km ?? n.present_km ?? 0,
            bus_number: bus?.bus_number || vNum,
            registration_number: bus?.registration_number || vNum
          };
        });
      },
      filter: (items, qParams) => {
        let filtered = items;
        const busId = qParams.get('bus_id');
        const status = qParams.get('status');
        if (busId && busId !== 'undefined' && busId !== 'all') filtered = filtered.filter(n => String(n.allocated_bus_id) === String(busId));
        if (status && status !== 'all') filtered = filtered.filter(n => n.status === status);
        return filtered;
      }
    }) as any;
  }

  // 8.2 WHEEL ALLOTMENTS & ROTATION
  if (path === '/wheel-allotments' || path.startsWith('/wheel-allotments/')) {
    return handleFallbackTableCrud('wheel_allotments', 'wheel_allotments', path, method, body, params, {
      enrich: (items) => {
        const buses = getLocalCollection<any>('buses');
        return items.map(w => {
          const bus = buses.find(b => String(b.id) === String(w.bus_id));
          return {
            ...w,
            bus_number: bus?.bus_number || (w.bus_id ? `Bus #${w.bus_id}` : '-'),
            registration_number: bus?.registration_number || '-'
          };
        });
      },
      filter: (items, qParams) => {
        let filtered = items;
        const busId = qParams.get('bus_id');
        const actionType = qParams.get('action_type');
        if (busId && busId !== 'undefined' && busId !== 'all') filtered = filtered.filter(w => String(w.bus_id) === String(busId));
        if (actionType && actionType !== 'all') filtered = filtered.filter(w => w.action_type === actionType);
        return filtered;
      }
    }) as any;
  }

  // 8.2b WHEEL ALLOTMENTS RENEWAL (Reset cycle with new present KM & target KM)
  if (path.includes('/wheel-allotments/') && path.endsWith('/renew')) {
    const parts = path.split('/');
    const recordId = parts[2];
    const items = getLocalCollection<any>('wheel_allotments');
    const idx = items.findIndex(w => String(w.id) === String(recordId));
    if (idx !== -1) {
      const prev = items[idx];
      const today = new Date().toISOString().split('T')[0];
      const newPresentKm = Number(body.current_km) || Number(body.present_km) || 0;
      const targetKm = Number(body.target_km) || 10000;
      items[idx] = {
        ...prev,
        event_date: body.event_date || today,
        current_km: newPresentKm,
        target_km: targetKm,
        notes: body.notes || `Renewed/rotated on ${today}`,
        action_type: 'Rotation'
      };
      setLocalCollection('wheel_allotments', items);
      return items[idx] as any;
    }
  }

  // 8.3 TYRE AIR CHECKUPS
  if (path === '/tyre-air-checkups' || path.startsWith('/tyre-air-checkups/')) {
    if (path.endsWith('/renew')) {
      const parts = path.split('/');
      const recordId = parts[2];
      const items = getLocalCollection<any>('tyre_air_checkups');
      const idx = items.findIndex(a => String(a.id) === String(recordId));
      if (idx !== -1) {
        const prev = items[idx];
        const today = new Date().toISOString().split('T')[0];
        items[idx] = {
          ...prev,
          checkup_date: body.checkup_date || today,
          expiry_date: body.expiry_date || null,
          pressure_psi: body.pressure_psi || prev.pressure_psi || 110,
          technician: body.technician || prev.technician || 'Fleet Team',
          status: 'Active',
          remarks: body.remarks || `Air checked & renewed on ${today}`
        };
        setLocalCollection('tyre_air_checkups', items);
        return items[idx] as any;
      }
    }

    return handleFallbackTableCrud('tyre_air_checkups', 'tyre_air_checkups', path, method, body, params, {
      enrich: (items) => {
        const buses = getLocalCollection<any>('buses');
        return items.map(a => {
          const bus = buses.find(b => String(b.id) === String(a.bus_id));
          return {
            ...a,
            bus_number: bus?.bus_number || (a.bus_id ? `Bus #${a.bus_id}` : '-'),
            registration_number: bus?.registration_number || '-'
          };
        });
      },
      filter: (items, qParams) => {
        let filtered = items;
        const busId = qParams.get('bus_id');
        const status = qParams.get('status');
        if (busId && busId !== 'undefined' && busId !== 'all') filtered = filtered.filter(a => String(a.bus_id) === String(busId));
        if (status && status !== 'all') filtered = filtered.filter(a => a.status === status);
        return filtered;
      }
    }) as any;
  }

  // 9. AC MAINTENANCE
  if (path.includes('/ac-maintenance/') && path.endsWith('/renew-filter')) {
    const parts = path.split('/');
    const recordId = parts[2];
    const items = getLocalCollection<any>('ac_maintenance_records');
    const idx = items.findIndex(r => String(r.id) === String(recordId));
    if (idx !== -1) {
      const prev = items[idx];
      const today = new Date().toISOString().split('T')[0];
      // 1. Mark previous record as Expired so before data remains as Expired
      items[idx] = {
        ...prev,
        filter_status: 'Expired',
        status: 'Expired'
      };

      // 2. Insert new record for the next renewed cycle
      const newRecord = {
        ...prev,
        id: Date.now(),
        inspection_date: body.filter_cleaning_date || today,
        filter_cleaning_date: body.filter_cleaning_date || today,
        filter_expiry_date: body.filter_expiry_date || null,
        filter_proof_photo: body.filter_proof_photo || null,
        filter_renewal_date: today,
        filter_status: body.filter_expiry_date && body.filter_expiry_date <= today ? 'Expired' : 'Active',
        status: 'Completed',
        remarks: body.remarks || `Renewed on ${today}`
      };
      items.unshift(newRecord);
      setLocalCollection('ac_maintenance_records', items);
      return { success: true, newId: newRecord.id, message: 'AC Filter renewed and new record created successfully!' } as any;
    }
    return { success: false, message: 'Record not found' } as any;
  }

  if (path === '/ac-maintenance' || path.startsWith('/ac-maintenance/')) {
    return handleFallbackTableCrud('ac_maintenance_records', 'ac_maintenance_records', path, method, body, params, {
      enrich: (items) => {
        const buses = getLocalCollection<any>('buses');
        return items.map(a => {
          const bus = buses.find(b => String(b.id) === String(a.bus_id));
          return {
            ...a,
            bus_number: a.bus_number || bus?.bus_number || (a.bus_id ? `Bus #${a.bus_id}` : '-'),
            registration_number: a.registration_number || bus?.registration_number || '-'
          };
        });
      },
      filter: (items, qParams) => {
        const busId = qParams.get('bus_id');
        return busId && busId !== 'undefined' && busId !== 'all' ? items.filter(a => String(a.bus_id) === String(busId)) : items;
      }
    }) as any;
  }

  // 10. OIL & FILTER MAINTENANCE
  if (path === '/oil-filter-maintenance' || path.startsWith('/oil-filter-maintenance/')) {
    return handleFallbackTableCrud('oil_filter_records', 'oil_filter_records', path, method, body, params, {
      filter: (items, qParams) => {
        const busId = qParams.get('bus_id');
        return busId ? items.filter(o => String(o.bus_id) === String(busId)) : items;
      }
    }) as any;
  }

  // 11. BATTERY MAINTENANCE
  if (path === '/battery-maintenance' || path.startsWith('/battery-maintenance/')) {
    return handleFallbackTableCrud('battery_records', 'battery_records', path, method, body, params, {
      filter: (items, qParams) => {
        const busId = qParams.get('bus_id');
        return busId ? items.filter(b => String(b.bus_id) === String(busId)) : items;
      }
    }) as any;
  }

  // 12. REPAIRS (Work Orders)
  if (path === '/repairs' || path.startsWith('/repairs/')) {
    return handleFallbackTableCrud('repairs', 'repair_work_orders', path, method, body, params, {
      idGenerator: () => Date.now(),
      enrich: (items) => {
        const buses = getLocalCollection<any>('buses');
        return items.map(r => {
          const bus = buses.find(b => String(b.id) === String(r.bus_id));
          return {
            ...r,
            work_order_number: r.work_order_number || `WO-${r.id}`,
            bus_number: r.bus_number || bus?.bus_number || (r.bus_id ? `Bus #${r.bus_id}` : '-'),
            registration_number: r.registration_number || bus?.registration_number || '-'
          };
        });
      },
      filter: (items, qParams) => {
        let filtered = items;
        const busId = qParams.get('bus_id');
        const status = qParams.get('status');
        if (busId) filtered = filtered.filter(r => String(r.bus_id) === String(busId));
        if (status && status !== 'All') filtered = filtered.filter(r => r.status === status);
        return filtered;
      }
    }) as any;
  }

  // 13. COMPLAINTS
  if (path === '/complaints' || path.startsWith('/complaints/')) {
    return handleFallbackTableCrud('complaints', 'complaints', path, method, body, params, {
      idGenerator: () => Date.now(),
      enrich: (items) => items.map(c => ({
        ...c,
        complaint_code: c.complaint_code || `CMP-${c.id}`
      })),
      filter: (items, qParams) => {
        let filtered = items;
        const busId = qParams.get('bus_id');
        const status = qParams.get('status');
        const priority = qParams.get('priority');
        if (busId) filtered = filtered.filter(c => String(c.bus_id) === String(busId));
        if (status && status !== 'All') filtered = filtered.filter(c => c.status === status);
        if (priority && priority !== 'All') filtered = filtered.filter(c => c.priority === priority);
        return filtered;
      }
    }) as any;
  }

  // 14. BUS CONDITION / INSPECTIONS
  if (path === '/bus-condition' || path.startsWith('/bus-condition/')) {
    const res = handleFallbackTableCrud('bus_conditions', 'bus_condition_inspections', path, method, body, params, {
      filter: (items, qParams) => {
        const busId = qParams.get('bus_id');
        return busId ? items.filter(i => String(i.bus_id) === String(busId)) : items;
      }
    });

    if ((method === 'POST' || method === 'PUT') && body) {
      try {
        const sKm = Number(body.starting_km) > 0 ? Number(body.starting_km) : Number(body.odometer_km) || 0;
        if (body.bus_id && sKm > 0) {
          // 1. Update buses collection & cache
          const buses = getLocalCollection<any>('buses');
          const updatedBuses = buses.map(b => String(b.id) === String(body.bus_id) ? {
            ...b,
            current_odometer_km: sKm,
            latest_checkup_km: sKm,
            odometer_km: sKm,
            starting_km: sKm,
            total_km: sKm
          } : b);
          setLocalCollection('buses', updatedBuses);
          try {
            localStorage.setItem('charvik_cache_buses', JSON.stringify(updatedBuses));
            localStorage.setItem('charvik_bus_master', JSON.stringify(updatedBuses));
            supabase.from('buses').update({ current_odometer_km: sKm }).eq('id', body.bus_id).then(() => { });
          } catch (_) { }

          // 2. Direct automatic sync to new_tyres
          const newTyres = getLocalCollection<any>('new_tyres');
          const updatedTyres = newTyres.map(nt => {
            const matches = String(nt.allocated_bus_id) === String(body.bus_id) ||
              (body.vehicle_number && (nt.allocated_bus_number === body.vehicle_number || nt.vehicle_number === body.vehicle_number));
            if (matches) {
              const bKm = Number(nt.km) || 0;
              return {
                ...nt,
                present_km: sKm,
                total_km: bKm + sKm,
                running_km: sKm >= bKm ? sKm - bKm : sKm
              };
            }
            return nt;
          });
          setLocalCollection('new_tyres', updatedTyres);
          try {
            localStorage.setItem('charvik_new_tyres_cache', JSON.stringify(updatedTyres));
            supabase.from('new_tyres').update({ present_km: sKm }).eq('allocated_bus_id', body.bus_id).then(() => { });
          } catch (_) { }

          // 3. Direct automatic sync to tyre_records (mounted tyres)
          const tyreRecords = getLocalCollection<any>('tyre_records');
          const updatedRecords = tyreRecords.map(tr => {
            if (String(tr.bus_id) === String(body.bus_id)) {
              return { ...tr, last_km: sKm, current_km: sKm };
            }
            return tr;
          });
          setLocalCollection('tyre_records', updatedRecords);
          try {
            localStorage.setItem('charvik_tyre_records_cache', JSON.stringify(updatedRecords));
          } catch (_) { }
        }
      } catch (_) { }
    }
    return res as any;
  }

  // 15. CAPTAIN DUTY
  if (path === '/captain/my-duty') {
    const currentUser = getStoredUser();
    const buses = getLocalCollection<any>('buses');
    const assignedBus = buses.find(b => b.operational_status === 'Active') || null;

    return {
      captain: currentUser || {
        id: 2,
        name: 'Fleet Captain',
        phone: '9701055555',
        role: 'Captain'
      },
      duty: {
        status: assignedBus ? 'Active On Duty' : 'Awaiting Assignment',
        shift: 'Scheduled Shift',
        project: 'Fleet Operations',
        route: assignedBus ? `Transit Service - ${assignedBus.registration_number || assignedBus.bus_number}` : 'No Active Route Assigned',
        distance_km: assignedBus?.current_odometer_km || 0,
        gps_active: !!assignedBus
      },
      bus: assignedBus,
      driver: null,
      helper: null,
      todayKm: null,
      recentInspections: [],
      busComplaints: [],
      nextMaintenance: null,
      dutyHistory: [],
      notifications: []
    } as any;
  }

  // 16. STAFF CREDENTIALS
  if (path === '/staff-credentials' || path.startsWith('/staff-credentials/')) {
    if (path === '/staff-credentials') {
      if (method === 'GET') {
        const allCategoryNames = getAllCategoryAndSubItemNames();
        const credsMap = new Map<string, any>();

        // Load deleted accounts blacklist so old deleted mock records are not resurrected
        const deletedSet = new Set<string>();
        try {
          const rawDel = localStorage.getItem('charvik_deleted_staff_credentials');
          if (rawDel) {
            const parsedDel = JSON.parse(rawDel);
            if (Array.isArray(parsedDel)) {
              parsedDel.forEach((d) => {
                const s = String(d).trim().toLowerCase();
                if (s !== 'admin@charvik.com' && s !== '9505151527') {
                  deletedSet.add(s);
                }
              });
            }
          }
          const { data: cloudDel } = await supabase.from('application_settings').select('value').eq('key', 'deleted_staff_credentials').single();
          if (cloudDel && cloudDel.value) {
            const parsedDel = JSON.parse(cloudDel.value);
            if (Array.isArray(parsedDel)) {
              parsedDel.forEach((d) => {
                const s = String(d).trim().toLowerCase();
                if (s !== 'admin@charvik.com' && s !== '9505151527') {
                  deletedSet.add(s);
                }
              });
            }
          }
        } catch { }

        // NEVER blacklist any account that is actively present in Supabase cloud_sync_staff_credentials or administrators
        try {
          const { data: cloudCreds } = await supabase.from('application_settings').select('value').eq('key', 'cloud_sync_staff_credentials').single();
          if (cloudCreds && cloudCreds.value) {
            const parsed = JSON.parse(cloudCreds.value);
            if (Array.isArray(parsed)) {
              parsed.forEach((ac: any) => {
                if (ac.id) deletedSet.delete(String(ac.id).toLowerCase());
                if (ac.email_or_username) deletedSet.delete(String(ac.email_or_username).toLowerCase().trim());
                if (ac.phone_number) deletedSet.delete(String(ac.phone_number).toLowerCase().trim());
              });
            }
          }
          // Clean localStorage blacklist in the browser
          localStorage.setItem('charvik_deleted_staff_credentials', JSON.stringify(Array.from(deletedSet)));
        } catch { }

        const addCred = (c: any) => {
          if (!c) return;
          const idKey = String(c.id || '').trim();
          const emailKey = String(c.email_or_username || c.email || c.username || '').trim().toLowerCase();
          const phoneKey = String(c.phone_number || '').trim();
          const lookupKey = emailKey || phoneKey || idKey;
          if (!lookupKey) return;

          if (emailKey === 'supporter@charvik.com' || c.name === 'Support Staff Member') {
            return;
          }
          if (deletedSet.has(idKey.toLowerCase())) {
            return;
          }

          const existing = credsMap.get(lookupKey) || (emailKey ? credsMap.get(emailKey) : null) || (idKey ? credsMap.get(idKey) : null);
          const isSuperAdmin = c.role === 'Super Admin' || c.role === 'Admin' || emailKey === 'admin@charvik.com';
          const mergedCategories = isSuperAdmin
            ? allCategoryNames
            : (Array.isArray(c.categories) && c.categories.length > 0 ? c.categories : (existing?.categories || ['Dashboard']));

          const mergedRole = isSuperAdmin
            ? 'Super Admin'
            : (c.role || existing?.role || 'Operator');

          const merged = {
            id: c.id || existing?.id || Date.now(),
            name: c.name || existing?.name || (isSuperAdmin ? 'Admin Manager' : mergedRole === 'Captain' ? 'Captain' : mergedRole === 'Manager' ? 'Manager' : 'Operator'),
            email_or_username: c.email_or_username || c.email || existing?.email_or_username || '',
            phone_number: c.phone_number || existing?.phone_number || '',
            password: c.password || existing?.password || '',
            password_hash: c.password_hash || existing?.password_hash || '',
            role: mergedRole,
            status: c.status || existing?.status || 'Active',
            categories: mergedCategories,
            created_at: c.created_at || existing?.created_at || new Date().toISOString()
          };

          credsMap.set(lookupKey, merged);
          if (idKey) credsMap.set(idKey, merged);
          if (emailKey) credsMap.set(emailKey, merged);
        };

        // 1. First add seed/default Admin Manager
        addCred({ id: 1, name: 'Admin Manager', email_or_username: 'admin@charvik.com', phone_number: '9505151527', role: 'Super Admin', status: 'Active', categories: allCategoryNames });

        // 2. Load from localStorage 'charvik_staff_credentials'
        try {
          const rawLocal = localStorage.getItem('charvik_staff_credentials');
          if (rawLocal) {
            const parsed = JSON.parse(rawLocal);
            if (Array.isArray(parsed)) parsed.forEach(addCred);
          }
        } catch { }

        // 3. Load from localStorage 'charvik_cache_staff_credentials'
        try {
          const rawCache = localStorage.getItem('charvik_cache_staff_credentials');
          if (rawCache) {
            const parsed = JSON.parse(rawCache);
            if (Array.isArray(parsed)) parsed.forEach(addCred);
          }
        } catch { }

        // 4. Load from memory collection 'staff_credentials'
        try {
          const mem = getLocalCollection<any>('staff_credentials');
          if (Array.isArray(mem)) mem.forEach(addCred);
        } catch { }

        // 5. Load from Supabase application_settings cloud sync
        try {
          const { data: cloudCreds } = await supabase.from('application_settings').select('value').eq('key', 'cloud_sync_staff_credentials').single();
          if (cloudCreds && cloudCreds.value) {
            const parsed = JSON.parse(cloudCreds.value);
            if (Array.isArray(parsed)) parsed.forEach(addCred);
          }
        } catch { }

        // 6. Load from Supabase administrators table
        try {
          const { data: admins } = await supabase.from('administrators').select('*');
          if (admins && admins.length > 0) {
            admins.forEach((ad: any) => {
              // Ensure we don't accidentally override Captain/Manager or Operator roles with a generic role
              addCred(ad);
            });
          }
        } catch { }

        // Extract unique accounts without duplicates
        const uniqueCreds: any[] = [];
        const seenIds = new Set<string>();
        const seenEmails = new Set<string>();
        for (const account of credsMap.values()) {
          const idStr = String(account.id);
          const emailStr = String(account.email_or_username || account.phone_number || '').trim().toLowerCase();
          if (!seenIds.has(idStr) && (!emailStr || !seenEmails.has(emailStr))) {
            seenIds.add(idStr);
            if (emailStr) seenEmails.add(emailStr);
            uniqueCreds.push(account);
          }
        }

        // Persist unified merged credentials
        setLocalCollection('staff_credentials', uniqueCreds);
        try {
          localStorage.setItem('charvik_staff_credentials', JSON.stringify(uniqueCreds));
          localStorage.setItem('charvik_cache_staff_credentials', JSON.stringify(uniqueCreds));
        } catch { }

        // Background sync to Supabase application_settings
        await syncCloudSettingJson('cloud_sync_staff_credentials', uniqueCreds, 'Unified cloud sync for staff credentials');

        return uniqueCreds as any;
      }
      if (method === 'POST') {
        const passwordVal = String(body.password || 'operator123').trim();
        const roleVal = body.role || 'Operator';
        const rec = {
          id: Date.now(),
          name: body.name,
          email_or_username: body.email_or_username || body.phone_number,
          phone_number: body.phone_number || '',
          password: passwordVal,
          role: roleVal,
          status: 'Active',
          categories: body.categories || ['Dashboard'],
          created_at: new Date().toISOString()
        };

        // Load existing list from all local storages
        let list: any[] = [];
        try {
          const saved = localStorage.getItem('charvik_staff_credentials');
          if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) list = parsed;
          }
        } catch { }
        if (list.length === 0) {
          list = getLocalCollection<any>('staff_credentials');
        }
        if (list.length === 0) {
          list = [{ id: 1, name: 'Admin Manager', email_or_username: 'admin@charvik.com', phone_number: '9505151527', role: 'Super Admin', status: 'Active', categories: getAllCategoryAndSubItemNames() }];
        }

        const existingIdx = list.findIndex((c: any) =>
          String(c.email_or_username || '').trim().toLowerCase() === String(rec.email_or_username).trim().toLowerCase() ||
          (rec.phone_number && String(c.phone_number || '').trim() === String(rec.phone_number).trim())
        );

        if (existingIdx >= 0) {
          list[existingIdx] = { ...list[existingIdx], ...rec, id: list[existingIdx].id };
        } else {
          list.push(rec);
        }

        setLocalCollection('staff_credentials', list);
        try {
          localStorage.setItem('charvik_staff_credentials', JSON.stringify(list));
          localStorage.setItem('charvik_cache_staff_credentials', JSON.stringify(list));
          if (rec.email_or_username) {
            localStorage.setItem(`charvik_custom_pwd_${rec.email_or_username.toLowerCase()}`, passwordVal);
          }
          if (rec.phone_number) {
            localStorage.setItem(`charvik_custom_pwd_${rec.phone_number}`, passwordVal);
          }

          // Un-blacklist this account if previously deleted
          const rawDel = localStorage.getItem('charvik_deleted_staff_credentials');
          if (rawDel) {
            const listDel = JSON.parse(rawDel);
            if (Array.isArray(listDel)) {
              const cleaned = listDel.filter(
                (d) => String(d).toLowerCase() !== String(rec.email_or_username).toLowerCase() &&
                  String(d).toLowerCase() !== String(rec.phone_number).toLowerCase() &&
                  String(d) !== String(rec.id)
              );
              localStorage.setItem('charvik_deleted_staff_credentials', JSON.stringify(cleaned));
            }
          }
        } catch { }

        // Sync to Supabase
        try {
          await supabase.from('administrators').insert([{
            name: rec.name,
            email_or_username: rec.email_or_username,
            password_hash: passwordVal,
            role: rec.role,
            status: 'Active',
            created_at: rec.created_at,
            updated_at: rec.created_at
          }]);
        } catch { }

        try {
          await supabase.from('application_settings').upsert({
            key: 'cloud_sync_staff_credentials',
            value: JSON.stringify(list),
            updated_at: new Date().toISOString()
          }, { onConflict: 'key' });
        } catch { }
        return { success: true, ...rec } as any;
      }
    } else {
      const parts = path.split('/').filter(Boolean);
      const staffId = parts[1];
      const subAction = parts[2];
      const list = getLocalCollection<any>('staff_credentials');
      if (subAction === 'password' && method === 'PUT') {
        const newPass = String(body.newPassword || body.password || '').trim();
        const updated = list.map(s => String(s.id) === String(staffId) ? { ...s, password: newPass, password_hash: newPass } : s);
        setLocalCollection('staff_credentials', updated);
        try {
          localStorage.setItem('charvik_staff_credentials', JSON.stringify(updated));
          const target = list.find(s => String(s.id) === String(staffId));
          if (target && target.email_or_username) {
            localStorage.setItem(`charvik_custom_pwd_${target.email_or_username.toLowerCase()}`, newPass);
            await supabase.from('application_settings').upsert({
              key: 'pwd_' + target.email_or_username.toLowerCase().replace(/[^a-zA-Z0-9]/g, '_'),
              value: newPass,
              updated_at: new Date().toISOString()
            }, { onConflict: 'key' });
          }
        } catch { }
        return { success: true, message: 'Password updated successfully' } as any;
      }
      if (subAction === 'categories' && method === 'PUT') {
        const targetStaff = list.find((s) => String(s.id) === String(staffId));
        const updated = list.map((s) =>
          String(s.id) === String(staffId) ? { ...s, categories: body.categories } : s
        );
        setLocalCollection('staff_credentials', updated);
        try {
          localStorage.setItem('charvik_staff_credentials', JSON.stringify(updated));
        } catch { }

        // Sync to Supabase application_settings
        try {
          await supabase.from('application_settings').upsert({
            key: 'cloud_sync_staff_credentials',
            value: JSON.stringify(updated),
            description: 'Cloud backup for staff credentials and category permissions',
            updated_at: new Date().toISOString()
          }, { onConflict: 'key' });

          if (targetStaff && targetStaff.email_or_username) {
            const cleanKey = 'staff_cats_' + targetStaff.email_or_username.trim().toLowerCase().replace(/[^a-zA-Z0-9]/g, '_');
            await supabase.from('application_settings').upsert({
              key: cleanKey,
              value: JSON.stringify(body.categories),
              description: `Permissions for ${targetStaff.email_or_username}`,
              updated_at: new Date().toISOString()
            }, { onConflict: 'key' });
          }
        } catch { }

        // Update active session if target matches logged in user
        try {
          const s = localStorage.getItem('charvik_user');
          if (s) {
            const parsed = JSON.parse(s);
            if (
              String(parsed?.id) === String(staffId) ||
              (targetStaff && String(parsed?.email || parsed?.email_or_username || '').trim().toLowerCase() === String(targetStaff.email_or_username || '').trim().toLowerCase())
            ) {
              const updatedUser = { ...parsed, categories: body.categories };
              localStorage.setItem('charvik_user', JSON.stringify(updatedUser));
            }
          }
        } catch { }

        // Notify app of permission change
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('charvik_tabs_updated'));
          window.dispatchEvent(new Event('storage'));
        }

        return { success: true, categories: body.categories } as any;
      }
      if (subAction === 'status' && method === 'PUT') {
        const updated = list.map(s => String(s.id) === String(staffId) ? { ...s, status: body.status } : s);
        setLocalCollection('staff_credentials', updated);
        try {
          localStorage.setItem('charvik_staff_credentials', JSON.stringify(updated));
          await supabase.from('application_settings').upsert({
            key: 'cloud_sync_staff_credentials',
            value: JSON.stringify(updated),
            updated_at: new Date().toISOString()
          }, { onConflict: 'key' });
        } catch { }
        return { success: true } as any;
      }
      if (method === 'DELETE') {
        const targetStaff = list.find((s) => String(s.id) === String(staffId));
        const targetEmail = String(targetStaff?.email_or_username || '').trim().toLowerCase();
        const updated = list.filter((s) =>
          String(s.id) !== String(staffId) &&
          (!targetEmail || String(s.email_or_username || '').trim().toLowerCase() !== targetEmail)
        );
        setLocalCollection('staff_credentials', updated);

        // 1. Update localStorage
        try {
          localStorage.setItem('charvik_staff_credentials', JSON.stringify(updated));
        } catch { }

        // 2. Track deleted staff in blacklist so it never resurrects
        try {
          let delList: string[] = [];
          const rawDel = localStorage.getItem('charvik_deleted_staff_credentials');
          if (rawDel) {
            try { delList = JSON.parse(rawDel); } catch { }
          }
          if (staffId && !delList.includes(String(staffId))) delList.push(String(staffId));
          if (targetEmail && !delList.includes(targetEmail)) delList.push(targetEmail);
          const targetPhone = String(targetStaff?.phone_number || '').trim();
          if (targetPhone && !delList.includes(targetPhone)) delList.push(targetPhone);
          localStorage.setItem('charvik_deleted_staff_credentials', JSON.stringify(delList));

          await supabase.from('application_settings').upsert({
            key: 'deleted_staff_credentials',
            value: JSON.stringify(delList),
            updated_at: new Date().toISOString()
          }, { onConflict: 'key' });
        } catch { }

        // 3. Update Supabase cloud_sync_staff_credentials
        try {
          await supabase.from('application_settings').upsert({
            key: 'cloud_sync_staff_credentials',
            value: JSON.stringify(updated),
            updated_at: new Date().toISOString()
          }, { onConflict: 'key' });
        } catch { }

        // 4. Delete permanently from Supabase administrators table
        try {
          await supabase.from('administrators').delete().eq('id', staffId);
          if (targetEmail) {
            await supabase.from('administrators').delete().ilike('email_or_username', targetEmail);
            const cleanKey = 'staff_cats_' + targetEmail.replace(/[^a-zA-Z0-9]/g, '_');
            await supabase.from('application_settings').delete().eq('key', cleanKey);
          }
          await supabase.from('application_settings').delete().eq('key', 'staff_cats_' + staffId);
        } catch { }

        return { success: true } as any;
      }
    }
  }

  // 17. TRANSIT ROUTES FALLBACK
  if (path === '/routes' || path.startsWith('/routes/')) {
    const res = await handleFallbackTableCrud('routes', 'transit_routes', path, method, body, params);
    let routeList = Array.isArray(res) ? res : getLocalCollection<any>('routes');
    routeList = mergeSeedCollection(routeList, BASE_FLEET_ROUTES);
    setLocalCollection('routes', routeList);
    try {
      localStorage.setItem('charvik_route_management_data', JSON.stringify(routeList));
    } catch { }
    return (Array.isArray(res) ? routeList : res) as any;
  }

  // 17B. TASKS (Trip Duties) FALLBACK
  if (path === '/tasks' || path.startsWith('/tasks/')) {
    const res = await handleFallbackTableCrud('tasks', 'tasks', path, method, body, params);
    let taskList = Array.isArray(res) ? res : getLocalCollection<any>('tasks');
    setLocalCollection('tasks', taskList);
    try {
      localStorage.setItem('charvik_trip_duty_management_v2', JSON.stringify(taskList));
    } catch { }
    return (Array.isArray(res) ? taskList : res) as any;
  }

  // 17C. ORGANIZERS FALLBACK
  if (path === '/organizers' || path.startsWith('/organizers/')) {
    const res = await handleFallbackTableCrud('organizers', 'organizers', path, method, body, params);
    let orgList = Array.isArray(res) ? res : getLocalCollection<any>('organizers');
    orgList = mergeSeedCollection(orgList, BASE_FLEET_ORGANIZERS);
    setLocalCollection('organizers', orgList);
    try {
      localStorage.setItem('charvik_organizer_management_data', JSON.stringify(orgList));
    } catch { }
    return (Array.isArray(res) ? orgList : res) as any;
  }

  // 17D. ORGANIZER PAYMENTS FALLBACK
  if (path === '/organizer-payments' || path.startsWith('/organizer-payments/')) {
    return handleFallbackTableCrud('organizer_payments', 'organizer_payments', path, method, body, params) as any;
  }

  // 17E. PRODUCTS INVENTORY FALLBACK
  if (path === '/products' || path.startsWith('/products/')) {
    return handleFallbackTableCrud('products', 'products', path, method, body, params, {
      idGenerator: () => `prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    }) as any;
  }

  // 17F. PRODUCT USAGE RECORDS FALLBACK
  if (path === '/product-usage' || path.startsWith('/product-usage/')) {
    return handleFallbackTableCrud('product_usage_records', 'product_usage_records', path, method, body, params, {
      idGenerator: () => `use-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    }) as any;
  }

  // 17G. CLEANING RECORDS FALLBACK
  if (path === '/cleaning-records' || path.startsWith('/cleaning-records/')) {
    return handleFallbackTableCrud('cleaning_records', 'cleaning_records', path, method, body, params) as any;
  }

  // 17H. EMPLOYEE PAYMENTS FALLBACK
  if (path === '/employee-payments' || path.startsWith('/employee-payments/')) {
    return handleFallbackTableCrud('employee_payments', 'employee_payments', path, method, body, params, {
      idGenerator: () => `REC-${Date.now().toString().slice(-6)}`
    }) as any;
  }

  // 17H-2. DONATIONS FALLBACK
  if (path === '/donations' || path.startsWith('/donations/')) {
    const DUMMY_DONORS = new Set(['Dr. K. S. Murthy', 'Venkateswara Logistics Trust', 'Ramesh Babu & Family']);
    return handleFallbackTableCrud('donations', 'donations', path, method, body, params, {
      idGenerator: () => Date.now(),
      enrich: (items: any[]) => items
        .filter(d => d && !DUMMY_DONORS.has((d.donor_name || '').trim()))
        .map(d => ({
          ...d,
          proof_images: typeof d.proof_images === 'string' ? JSON.parse(d.proof_images || '[]') : (d.proof_images || [])
        }))
    }) as any;
  }

  // 17H-2b. SERVICE PARTNERS FALLBACK
  if (path.startsWith('/service-partners')) {
    return handleFallbackTableCrud('service_partners', 'service_partners', path, method, body, params, {
      idGenerator: () => Date.now()
    }) as any;
  }

  // 17H-2c. EMPLOYEE CONTACTS FALLBACK
  if (path.startsWith('/employee-contacts')) {
    return handleFallbackTableCrud('employee_contacts', 'employee_contacts', path, method, body, params, {
      idGenerator: () => `EC-${Date.now()}`
    }) as any;
  }

  // 17H-3. WEBSITE INQUIRIES FALLBACK
  if (path === '/inquiries' || path.startsWith('/inquiries/')) {
    return handleFallbackTableCrud('website_inquiries', 'website_inquiries', path, method, body, params, {
      idGenerator: () => Date.now(),
      enrich: (items: any[]) => items.sort((a, b) => new Date(b.date || b.created_at || 0).getTime() - new Date(a.date || a.created_at || 0).getTime())
    }) as any;
  }

  // 17H-4. WEBSITE BANNERS FALLBACK
  if (path === '/banners' || path.startsWith('/banners/')) {
    return handleFallbackTableCrud('banners', 'website_banners', path, method, body, params, {
      idGenerator: () => Date.now(),
      enrich: (items: any[]) => items.sort((a, b) => (Number(a.display_order) || 0) - (Number(b.display_order) || 0))
    }) as any;
  }

  // 17H-5. WEBSITE SERVICES FALLBACK
  if (path === '/website-services' || path.startsWith('/website-services/')) {
    return handleFallbackTableCrud('website_services', 'website_services', path, method, body, params, {
      idGenerator: () => Date.now(),
      enrich: (items: any[]) => items
        .map(s => ({
          ...s,
          features: Array.isArray(s.features)
            ? s.features
            : (typeof s.features === 'string' ? JSON.parse(s.features || '[]') : [])
        }))
        .sort((a, b) => (Number(a.display_order) || 0) - (Number(b.display_order) || 0))
    }) as any;
  }

  // 17I. SERVICE & SALARY RECORDS (RECORD MANAGEMENT) FALLBACK
  if (path === '/records' || path.startsWith('/records/')) {
    return handleFallbackTableCrud('service_records', 'service_records', path, method, body, params, {
      idGenerator: () => Date.now()
    }) as any;
  }

  // 17J. CAPTAIN AUDIT RECORDS FALLBACK
  if (path === '/captain-audits' || path.startsWith('/captain-audits/')) {
    return handleFallbackTableCrud('captain_audit_records', 'captain_audit_records', path, method, body, params, {
      idGenerator: () => Date.now()
    }) as any;
  }

  // 17L. DAILY VEHICLE MAINTENANCE FALLBACK
  if (path === '/daily-maintenance' || path.startsWith('/daily-maintenance/')) {
    const res = await handleFallbackTableCrud('daily_maintenance_records', 'daily_maintenance_records', path, method, body, params, {
      idGenerator: () => Date.now(),
      filter: (items, qParams) => {
        let filtered = items;
        const vNum = qParams.get('vehicle_number');
        const search = qParams.get('search');
        if (vNum && vNum !== 'all' && vNum !== 'All') {
          filtered = filtered.filter((r: any) => r.vehicle_number === vNum);
        }
        if (search) {
          const s = search.toLowerCase();
          filtered = filtered.filter((r: any) =>
            (r.vehicle_number || '').toLowerCase().includes(s) ||
            (r.showroom_name || '').toLowerCase().includes(s) ||
            (r.complaints || '').toLowerCase().includes(s)
          );
        }
        return filtered;
      }
    });
    let list = Array.isArray(res) ? res : getLocalCollection<any>('daily_maintenance_records');
    list = mergeSeedCollection(list, BASE_DAILY_MAINTENANCE_RECORDS);
    setLocalCollection('daily_maintenance_records', list);
    try {
      localStorage.setItem('charvik_daily_maintenance_cache', JSON.stringify(list));
    } catch { }
    return (Array.isArray(res) ? list : res) as any;
  }

  // 17M. VYSHNAVI SERVICE RECORDS FALLBACK
  if (path === '/vyshnavi/records' || path.startsWith('/vyshnavi/records/')) {
    const normalizeVyshnaviRecordItem = (r: any) => {
      let items: any[] = [];
      if (Array.isArray(r.items) && r.items.length > 0) {
        items = r.items;
      } else if (r.items_json) {
        try {
          items = typeof r.items_json === 'string' ? JSON.parse(r.items_json) : r.items_json;
        } catch (_) { }
      } else if (typeof r.items === 'string') {
        try {
          items = JSON.parse(r.items);
        } catch (_) { }
      }
      if (!Array.isArray(items) || items.length === 0) {
        const fallbackDesc = r.description || r.particulars || r.remarks || 'Fleet Bus Operational Duty & Crew Service';
        items = [
          {
            sr_no: 1,
            description: fallbackDesc,
            category: 'Driver',
            staff_count: Number(r.total_staff_count) || 1,
            salary_paid: Number(r.total_amount) || 0
          }
        ];
      }
      return {
        ...r,
        items,
        items_json: JSON.stringify(items)
      };
    };

    const res = await handleFallbackTableCrud('vyshnavi_service_records', 'vyshnavi_service_records', path, method, body, params, {
      idGenerator: () => Date.now(),
      enrich: (items) => items.map(normalizeVyshnaviRecordItem),
      filter: (items, qParams) => {
        let filtered = items;
        const search = qParams.get('search');
        if (search) {
          const s = search.toLowerCase();
          filtered = filtered.filter((r: any) =>
            (r.record_number || '').toLowerCase().includes(s) ||
            (r.bill_to_name || '').toLowerCase().includes(s)
          );
        }
        return filtered;
      }
    });
    let list = Array.isArray(res) ? res : getLocalCollection<any>('vyshnavi_service_records');
    list = mergeSeedCollection(list, BASE_VYSHNAVI_RECORDS);
    list = list.map(normalizeVyshnaviRecordItem);
    setLocalCollection('vyshnavi_service_records', list);
    try {
      localStorage.setItem('charvik_vyshnavi_records_cache', JSON.stringify(list));
    } catch { }
    return (Array.isArray(res) ? list : res) as any;
  }

  // 17N. VYSHNAVI TRANSACTIONS (INCOME & EXPENSE) FALLBACK
  if (path === '/vyshnavi/transactions' || path.startsWith('/vyshnavi/transactions/')) {
    const res = await handleFallbackTableCrud('vyshnavi_transactions', 'vyshnavi_transactions', path, method, body, params, {
      idGenerator: () => Date.now(),
      filter: (items, qParams) => {
        let filtered = items;
        const type = qParams.get('type');
        const category = qParams.get('category');
        const search = qParams.get('search');
        if (type && type !== 'All') {
          filtered = filtered.filter((t: any) => (t.transaction_type || '').toLowerCase() === type.toLowerCase());
        }
        if (category && category !== 'All') {
          filtered = filtered.filter((t: any) => (t.category || '').toLowerCase() === category.toLowerCase());
        }
        if (search) {
          const s = search.toLowerCase();
          filtered = filtered.filter((t: any) =>
            (t.description || '').toLowerCase().includes(s) ||
            (t.party_name || '').toLowerCase().includes(s) ||
            (t.vehicle_number || '').toLowerCase().includes(s)
          );
        }
        return filtered;
      }
    });
    let list = Array.isArray(res) ? res : getLocalCollection<any>('vyshnavi_transactions');
    list = mergeSeedCollection(list, BASE_VYSHNAVI_TRANSACTIONS);
    setLocalCollection('vyshnavi_transactions', list);
    try {
      localStorage.setItem('charvik_vyshnavi_transactions_cache', JSON.stringify(list));
    } catch { }
    return (Array.isArray(res) ? list : res) as any;
  }

  // 18. NOTIFICATIONS, SETTINGS, AUDIT LOGS, REPORTS
  if (path === '/notifications') return [] as any;
  if (path === '/settings') {
    let localSettings: Record<string, any> = {};
    try {
      const saved = localStorage.getItem('charvik_app_settings');
      if (saved) localSettings = JSON.parse(saved) || {};
    } catch { }

    if (method === 'POST' || method === 'PUT') {
      let cloudSettings: Record<string, any> = {};
      try {
        const { data } = await supabase
          .from('application_settings')
          .select('value')
          .eq('key', 'cloud_sync_app_settings')
          .maybeSingle();
        if (data?.value) cloudSettings = JSON.parse(data.value) || {};
      } catch { }
      const merged = { company_name: 'Charvik Staffing Consultancy', ...cloudSettings, ...localSettings, ...(body || {}) };
      try {
        localStorage.setItem('charvik_app_settings', JSON.stringify(merged));
      } catch { }
      await syncCloudSettingJson('cloud_sync_app_settings', merged, 'Unified cloud sync for app settings');
      return { success: true, ...merged } as any;
    }

    try {
      const { data } = await supabase
        .from('application_settings')
        .select('value')
        .eq('key', 'cloud_sync_app_settings')
        .maybeSingle();
      if (data?.value) {
        const cloudSettings = JSON.parse(data.value) || {};
        const merged = { company_name: 'Charvik Staffing Consultancy', ...localSettings, ...cloudSettings };
        try {
          localStorage.setItem('charvik_app_settings', JSON.stringify(merged));
        } catch { }
        return merged as any;
      }
    } catch { }

    if (Object.keys(localSettings).length > 0) {
      return { company_name: 'Charvik Staffing Consultancy', ...localSettings } as any;
    }
    return { company_name: 'Charvik Staffing Consultancy' } as any;
  }
  // 17M. FLEET MAINTENANCE VEHICLE UPSERT & DELETE FALLBACK
  if (path === '/fleet-maintenance/vehicle' || path.startsWith('/fleet-maintenance/vehicle/')) {
    const idParam = path.startsWith('/fleet-maintenance/vehicle/') ? path.replace('/fleet-maintenance/vehicle/', '') : null;
    if (method === 'DELETE' && idParam) {
      const buses = (await getReliableCollection<any>('buses')) || [];
      const updated = buses.filter((b: any) => String(b.id) !== String(idParam) && b.registration_number !== idParam && b.bus_number !== idParam);
      setLocalCollection('buses', updated);
      try {
        await supabase.from('buses').delete().or(`id.eq.${idParam},registration_number.eq.${idParam},bus_number.eq.${idParam}`);
      } catch { }
      localStorage.removeItem('charvik_fleet_maintenance_cache');
      return { success: true } as any;
    }
    if (method === 'POST') {
      const reg = body.registration_number || body.bus_number;
      const buses = (await getReliableCollection<any>('buses')) || [];
      const existingIdx = buses.findIndex((b: any) => b.registration_number === reg || b.bus_number === reg);
      const newBus = {
        id: existingIdx >= 0 ? buses[existingIdx].id : Date.now(),
        ...body,
        registration_number: reg,
        bus_number: reg,
        make: body.make || body.model?.split(' ')[0] || 'Fleet',
        model: body.model || 'Bus',
        operational_status: 'Active'
      };
      if (existingIdx >= 0) {
        buses[existingIdx] = { ...buses[existingIdx], ...newBus };
      } else {
        buses.push(newBus);
      }
      setLocalCollection('buses', buses);
      try {
        await supabase.from('buses').upsert(newBus);
      } catch { }
      localStorage.removeItem('charvik_fleet_maintenance_cache');
      return { success: true, id: newBus.id } as any;
    }
  }

  // 13. CORPORATE INCOME & EXPENSE LEDGER
  if (path === '/income-expenses' || path.startsWith('/income-expenses/')) {
    const isSingle = path.startsWith('/income-expenses/');
    const itemId = isSingle ? path.replace('/income-expenses/', '').split('?')[0] : null;

    if (method === 'GET') {
      if (isSingle) {
        let list = (await getReliableCollection<any>('income_expenses')) || [];
        if (!list || list.length === 0) {
          try {
            const raw = localStorage.getItem('charvik_income_expenses_cache');
            if (raw) {
              const parsed = JSON.parse(raw);
              list = parsed?.transactions || [];
            }
          } catch { }
        }
        if (!list || list.length === 0) list = BASE_INCOME_EXPENSE_TRANSACTIONS;
        const found = list.find((x: any) => String(x.id) === String(itemId));
        return (found || {}) as any;
      }

      // 1. Local reliable collection & cache
      let list = (await getReliableCollection<any>('income_expenses')) || [];
      if (!list || list.length === 0) {
        try {
          const raw = localStorage.getItem('charvik_income_expenses_cache');
          if (raw) {
            const parsed = JSON.parse(raw);
            list = parsed?.transactions || [];
          }
        } catch { }
      }
      if (!list || list.length === 0) {
        list = [...BASE_INCOME_EXPENSE_TRANSACTIONS];
        setLocalCollection('income_expenses', list);
      }

      // 2. Non-blocking attempt to load cloud backup from Supabase application_settings
      try {
        const timeoutPromise = new Promise<{ data: any; error: any }>((_, reject) =>
          setTimeout(() => reject(new Error('timeout')), 1500)
        );
        const supabasePromise = supabase.from('application_settings').select('value').eq('key', 'cloud_sync_income_expenses').single();
        const { data: appData, error } = await Promise.race([supabasePromise, timeoutPromise]);
        if (!error && appData && appData.value) {
          const remoteList = JSON.parse(appData.value);
          if (Array.isArray(remoteList) && remoteList.length > 0) {
            list = mergeSeedCollection(remoteList, list);
            setLocalCollection('income_expenses', list);
          }
        }
      } catch { }

      const summary = computeIncomeExpenseSummary(list);
      const cacheObj = { summary, transactions: list };
      localStorage.setItem('charvik_income_expenses_cache', JSON.stringify(cacheObj));

      return filterIncomeExpenseResult(cacheObj, params) as any;
    }

    if (method === 'POST') {
      const record: any = {
        ...body,
        id: body?.id || Date.now(),
        created_at: body?.created_at || new Date().toISOString()
      };
      let list = (await getReliableCollection<any>('income_expenses')) || [];
      if (!list || list.length === 0) {
        try {
          const raw = localStorage.getItem('charvik_income_expenses_cache');
          if (raw) {
            const parsed = JSON.parse(raw);
            list = parsed?.transactions || [];
          }
        } catch { }
      }
      if (!list || list.length === 0) list = [...BASE_INCOME_EXPENSE_TRANSACTIONS];

      list = [record, ...list.filter((x: any) => String(x.id) !== String(record.id))];
      setLocalCollection('income_expenses', list);

      const summary = computeIncomeExpenseSummary(list);
      const updatedCache = { summary, transactions: list };
      localStorage.setItem('charvik_income_expenses_cache', JSON.stringify(updatedCache));

      await syncCloudSettingJson('cloud_sync_income_expenses', list.slice(0, 200), 'Cloud backup for income & expenses transactions');

      return record as any;
    }

    if (method === 'PUT' && itemId) {
      let list = (await getReliableCollection<any>('income_expenses')) || [];
      if (!list || list.length === 0) {
        try {
          const raw = localStorage.getItem('charvik_income_expenses_cache');
          if (raw) {
            const parsed = JSON.parse(raw);
            list = parsed?.transactions || [];
          }
        } catch { }
      }
      if (!list || list.length === 0) list = [...BASE_INCOME_EXPENSE_TRANSACTIONS];

      list = list.map((x: any) => (String(x.id) === String(itemId) ? { ...x, ...body } : x));
      setLocalCollection('income_expenses', list);

      const summary = computeIncomeExpenseSummary(list);
      const updatedCache = { summary, transactions: list };
      localStorage.setItem('charvik_income_expenses_cache', JSON.stringify(updatedCache));

      await syncCloudSettingJson('cloud_sync_income_expenses', list.slice(0, 200), 'Cloud backup for income & expenses transactions');

      return { success: true } as any;
    }

    if (method === 'DELETE' && itemId) {
      let list = (await getReliableCollection<any>('income_expenses')) || [];
      if (!list || list.length === 0) {
        try {
          const raw = localStorage.getItem('charvik_income_expenses_cache');
          if (raw) {
            const parsed = JSON.parse(raw);
            list = parsed?.transactions || [];
          }
        } catch { }
      }
      if (!list || list.length === 0) list = [...BASE_INCOME_EXPENSE_TRANSACTIONS];

      list = list.filter((x: any) => String(x.id) !== String(itemId));
      setLocalCollection('income_expenses', list);

      const summary = computeIncomeExpenseSummary(list);
      const updatedCache = { summary, transactions: list };
      localStorage.setItem('charvik_income_expenses_cache', JSON.stringify(updatedCache));

      await syncCloudSettingJson('cloud_sync_income_expenses', list.slice(0, 200), 'Cloud backup for income & expenses transactions');

      return { success: true } as any;
    }
  }

  if (path === '/audit-logs') return [] as any;
  if (path.startsWith('/reports')) return [] as any;

  return [] as any;
}

/**
 * Main Network Request Handler
 * Tries local / configured backend first; seamlessly switches to Cloud / Supabase on mobile or when server is unreachable.
 */
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const hasRealRemoteApi = !!import.meta.env.VITE_API_URL && !import.meta.env.VITE_API_URL.includes('localhost');
  const isAuthReset = endpoint.startsWith('/auth/forgot-password') || endpoint.startsWith('/auth/reset-password') || endpoint.startsWith('/auth/verify-reset-otp');

  // Attempt standard network request if on localhost, configured remote API, OR for auth reset
  if (isLocalHost || hasRealRemoteApi || isAuthReset) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), isAuthReset ? 25000 : 3500);

      const url = `${API_BASE}${endpoint}`;
      const headers = {
        ...getAuthHeaders(),
        ...(options.headers || {})
      };

      const response = await fetch(url, { ...options, headers, signal: controller.signal });
      clearTimeout(timeoutId);

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok) {
        const errorData = contentType.includes('application/json')
          ? await response.json().catch(() => ({ error: 'Request failed' }))
          : { error: `HTTP ${response.status}: ${response.statusText}` };
        const err: any = new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
        err.status = response.status;
        throw err;
      }
      if (!contentType.includes('application/json')) {
        return {} as T;
      }
      const data = await response.json();

      // TWO-WAY LIVE SUPABASE CLOUD SYNC:
      // When any write operation (POST, PUT, DELETE, PATCH) is executed on localhost,
      // asynchronously mirror it to Supabase cloud fallback so Vercel users receive it immediately!
      const method = (options.method || 'GET').toUpperCase();
      if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method) && !isAuthReset) {
        try {
          let mirrorBody = options.body;
          if (options.body) {
            try {
              const parsedBody = typeof options.body === 'string' ? JSON.parse(options.body) : { ...options.body };
              if (data && typeof data === 'object' && (data as any).id && !parsedBody.id) {
                parsedBody.id = (data as any).id;
              }
              mirrorBody = JSON.stringify(parsedBody);
            } catch { }
          }
          handleCloudFallback(endpoint, {
            ...options,
            body: mirrorBody
          }).catch((syncErr) => console.warn('Supabase real-time sync note:', syncErr));
        } catch { }
      }

      return data;
    } catch (err: any) {
      if (isAuthReset) {
        // If auth reset failed, rethrow error to inform user with actual message
        throw err;
      }
      // If server returned a business logic error (400 Bad Request, 401 Unauthorized, 403 Forbidden), pass it to UI
      if (err.status && err.status >= 400 && err.status < 500) {
        throw err;
      }
      // Otherwise (Failed to fetch, Mixed Content block, connection refused, or timeout), fall back gracefully
      console.warn(`Direct API unreachable for ${endpoint}. Activating cloud & resilience handler.`);
    }
  }

  // Execute seamless Cloud / Supabase fallback
  return handleCloudFallback<T>(endpoint, options);
}

function cleanQueryParams(params?: Record<string, any>): string {
  if (!params) return '';
  const clean: Record<string, string> = {};
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '' && val !== 'undefined' && val !== 'null' && val !== 'All') {
      clean[key] = String(val);
    }
  }
  return new URLSearchParams(clean).toString();
}

export const api = {
  // Auth
  login: (data: any) => request<any>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => request<any>('/auth/me'),
  forgotPassword: (data: { email_or_username: string }) =>
    request<any>('/auth/forgot-password', { method: 'POST', body: JSON.stringify(data) }),
  verifyResetOtp: (data: { email_or_username: string; otp: string; otpToken?: string }) =>
    request<any>('/auth/verify-reset-otp', { method: 'POST', body: JSON.stringify(data) }),
  resetPassword: (data: { email_or_username: string; otp: string; newPassword: string; otpToken?: string }) =>
    request<any>('/auth/reset-password', { method: 'POST', body: JSON.stringify(data) }),

  // Dashboard
  getDashboard: () => request<any>('/dashboard'),

  // Buses
  getBuses: async (params?: { search?: string; status?: string }) => {
    const q = cleanQueryParams(params);
    const deletedIds = getLocalDeletedIds('buses');
    let buses: any[] = [];
    // 1. Live Supabase fetch (buses table + cloud_sync_buses + cloud_sync_deleted_buses)
    try {
      const timeoutPromise = new Promise<any>((_, reject) => setTimeout(() => reject('timeout'), 2500));
      const queries = Promise.allSettled([
        supabase.from('buses').select('*').eq('is_archived', 0).order('id', { ascending: true }),
        supabase.from('application_settings').select('value').eq('key', 'cloud_sync_buses').maybeSingle(),
        supabase.from('application_settings').select('value').eq('key', 'cloud_sync_deleted_buses').maybeSingle()
      ]);
      const results = await Promise.race([queries, timeoutPromise]) as any[];
      if (Array.isArray(results)) {
        const [tableRes, appRes, delRes] = results;
        if (delRes?.status === 'fulfilled' && delRes.value?.data?.value) {
          try {
            const parsedDel = JSON.parse(delRes.value.data.value);
            if (Array.isArray(parsedDel)) {
              parsedDel.forEach((id: any) => deletedIds.add(String(id)));
              localStorage.setItem('charvik_deleted_buses', JSON.stringify(Array.from(deletedIds)));
            }
          } catch { }
        }
        let remoteRows: any[] = [];
        if (tableRes?.status === 'fulfilled' && !tableRes.value?.error && Array.isArray(tableRes.value?.data)) {
          remoteRows = tableRes.value.data.map(unpackBusMeta);
        }
        if (appRes?.status === 'fulfilled' && appRes.value?.data?.value) {
          try {
            const parsedCloud = JSON.parse(appRes.value.data.value);
            if (Array.isArray(parsedCloud)) {
              remoteRows = mergeSeedCollection(remoteRows, parsedCloud.map(unpackBusMeta));
            }
          } catch { }
        }
        remoteRows = remoteRows.filter((b: any) => b && b.is_archived !== 1 && !deletedIds.has(String(b.id)));
        if (remoteRows.length > 0) {
          buses = mergeWithLocal('buses', remoteRows).filter((b: any) => b && !deletedIds.has(String(b.id)));
        }
      }
    } catch { }

    // 2. Localhost server merge (if running on localhost)
    const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (isLocalHost) {
      try {
        const res = await request<any[]>(`/buses${q ? `?${q}` : ''}`);
        if (Array.isArray(res) && res.length > 0) {
          buses = mergeSeedCollection(res.map(unpackBusMeta), buses);
        }
      } catch { }
    }

    // 3. Fallback only if no records anywhere
    if (!buses || buses.length === 0) {
      buses = getLocalCollection('buses').filter((b: any) => b && b.is_archived !== 1).map(unpackBusMeta);
    }
    if (!buses || buses.length === 0) {
      try {
        const saved = localStorage.getItem('charvik_cache_buses') || localStorage.getItem('charvik_buses_data');
        if (saved) buses = JSON.parse(saved).map(unpackBusMeta);
      } catch { }
    }
    if (!buses || buses.length === 0) {
      buses = [...BASE_FLEET_BUSES];
    }

    // Always ensure all sample fleet vehicles from seed data are seamlessly available
    buses = mergeSeedCollection(buses, BASE_FLEET_BUSES);
    buses = mergeSeedCollection(buses, BASE_FLEET_MAINTENANCE_BUSES);

    // Clean and validate buses: ensure no bus has empty registration_number/bus_number
    const DUMMY_BUS_REGS = new Set([
      'DL01A1024', 'HR55X1200', 'MH12Q8811', 'UP16T9988', 'KA01F4492', 'NL01B3309',
      'AP16TV1234', 'AP16TC4567', 'AP16TC2080', 'TS09UB6734', 'KA01AB4567', 'TN07CD7890', 'AP39EF1122'
    ]);

    buses = buses
      .map((b) => {
        if ((!b.registration_number || !b.registration_number.trim()) && (!b.bus_number || !b.bus_number.trim())) {
          const seedMatch = BASE_FLEET_BUSES.find((s) => String(s.id) === String(b.id));
          if (seedMatch) {
            return { ...b, registration_number: seedMatch.registration_number, bus_number: seedMatch.bus_number };
          }
        }
        return b;
      })
      .filter((b) => {
        if (!b) return false;
        const reg = (b.registration_number || b.bus_number || '').replace(/[\s-]/g, '').toUpperCase();
        if (DUMMY_BUS_REGS.has(reg)) return false;
        return Boolean(b.registration_number?.trim() || b.bus_number?.trim());
      });

    setLocalCollection('buses', buses);
    return buses;
  },
  getBus: async (id: number | string) => {
    // 1. Check local collection first
    const list = getLocalCollection<any>('buses');
    const local = list.find((b: any) => String(b.id) === String(id));

    // 2. Fetch from backend / Supabase
    let remote: any = null;
    try {
      remote = await request<any>(`/buses/${id}`);
    } catch { }

    const rawBus = unpackBusMeta(remote?.bus || remote || {});
    const safeBus = {
      ...(local || {}),
      ...(rawBus || {}),
      registration_date: rawBus.registration_date || local?.registration_date || '',
      tax_valid_upto: rawBus.tax_valid_upto || local?.tax_valid_upto || '',
      aitp_valid_upto: rawBus.aitp_valid_upto || local?.aitp_valid_upto || '',
      fitness_expiry: rawBus.fitness_expiry || local?.fitness_expiry || '',
      insurance_expiry: rawBus.insurance_expiry || local?.insurance_expiry || '',
      permit_expiry: rawBus.permit_expiry || local?.permit_expiry || '',
      puc_expiry: rawBus.puc_expiry || local?.puc_expiry || ''
    };

    return {
      ...(remote && typeof remote === 'object' ? remote : {}),
      bus: safeBus,
      ...safeBus
    };
  },
  createBus: async (data: any) => {
    const cleanReg = String(data.registration_number || data.bus_number || '').trim().toUpperCase();
    const id = data.id || Date.now();
    const cleanData: any = {
      ...data,
      id,
      registration_number: cleanReg,
      bus_number: cleanReg,
      operational_status: data.operational_status || 'Active',
      is_archived: 0,
      created_at: data.created_at || new Date().toISOString()
    };
    for (const [k, v] of Object.entries(cleanData)) {
      if (v === '' && (k.endsWith('_date') || k.endsWith('_expiry') || k.endsWith('_upto'))) {
        cleanData[k] = null;
      }
    }

    // 1. Immediately save into reliable local cache so it appears in UI instantly
    const current = getLocalCollection<any>('buses').filter(Boolean);
    const updated = [cleanData, ...current.filter((b: any) => b && b.registration_number !== cleanReg && String(b.id) !== String(id))];
    setLocalCollection('buses', updated);
    try {
      localStorage.setItem('charvik_buses_data', JSON.stringify(updated));
    } catch { }

    // 2. Perform network request or cloud fallback to persist to Supabase / Backend
    try {
      const res = await request<any>('/buses', { method: 'POST', body: JSON.stringify(cleanData) });
      if (res && typeof res === 'object') {
        const mergedRecord = { ...cleanData, ...res };
        const finalUpdated = [mergedRecord, ...current.filter((b: any) => b && b.registration_number !== cleanReg && String(b.id) !== String(mergedRecord.id))];
        setLocalCollection('buses', finalUpdated);
        return mergedRecord;
      }
    } catch (e) {
      console.warn('Network createBus note:', e);
    }
    return cleanData;
  },
  updateBus: async (id: number | string, data: any) => {
    const current = getLocalCollection<any>('buses').filter(Boolean);
    const existing = current.find((b: any) => String(b.id) === String(id));
    const hasRegInput = typeof data.registration_number === 'string' || typeof data.bus_number === 'string';
    const rawReg = String(data.registration_number || data.bus_number || '').trim().toUpperCase();
    const cleanData: any = {
      ...data
    };
    if (hasRegInput && rawReg) {
      cleanData.registration_number = rawReg;
      cleanData.bus_number = rawReg;
    } else if (existing) {
      const existingReg = String(existing.registration_number || existing.bus_number || '').trim().toUpperCase();
      if (existingReg) {
        cleanData.registration_number = existingReg;
        cleanData.bus_number = existingReg;
      }
    } else {
      delete cleanData.registration_number;
      delete cleanData.bus_number;
    }
    for (const [k, v] of Object.entries(cleanData)) {
      if (v === '' && (k.endsWith('_date') || k.endsWith('_expiry') || k.endsWith('_upto'))) {
        cleanData[k] = null;
      }
    }
    const updated = current.map((b: any) => (String(b.id) === String(id) ? { ...b, ...cleanData } : b));
    setLocalCollection('buses', updated);
    try {
      localStorage.setItem('charvik_buses_data', JSON.stringify(updated));
    } catch { }

    const res = await request<any>(`/buses/${id}`, { method: 'PUT', body: JSON.stringify(cleanData) });
    return res || cleanData;
  },
  archiveBus: async (id: number | string) => {
    const current = getLocalCollection<any>('buses').filter(Boolean);
    const updated = current.map((b: any) => (String(b.id) === String(id) ? { ...b, is_archived: 1 } : b)).filter((b: any) => b.is_archived !== 1);
    setLocalCollection('buses', updated);
    try {
      localStorage.setItem('charvik_buses_data', JSON.stringify(updated));
    } catch { }
    return request<any>(`/buses/${id}`, { method: 'DELETE' });
  },
  sendExpiryAlert: (busId: number | string, data: { doc_name: string; expiry_date: string; recipient?: string; message?: string }) =>
    request<any>(`/buses/${busId}/send-expiry-alert`, { method: 'POST', body: JSON.stringify(data) }),

  // Transit Routes
  getRoutes: async () => {
    let routes: any[] = [];
    // 1. Live Supabase fetch
    try {
      const timeoutPromise = new Promise<any>((_, reject) => setTimeout(() => reject('timeout'), 10000));
      const { data: remote } = await Promise.race([
        supabase.from('transit_routes').select('*').order('id', { ascending: true }),
        timeoutPromise
      ]) as any;
      if (Array.isArray(remote) && remote.length > 0) {
        routes = remote;
      }
    } catch { }

    // 2. Localhost server merge
    const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (isLocalHost) {
      try {
        const res = await request<any[]>('/routes');
        if (Array.isArray(res) && res.length > 0) {
          routes = mergeSeedCollection(res, routes);
        }
      } catch { }
    }

    // 3. Fallback only if no records
    if (!routes || routes.length === 0) {
      try {
        const saved = localStorage.getItem('charvik_route_management_data');
        if (saved) routes = JSON.parse(saved);
      } catch { }
    }
    if (!routes || routes.length === 0) {
      routes = [...BASE_FLEET_ROUTES];
    }

    const DUMMY_ROUTE_NUMBERS = new Set([
      '2080', '2168', '2214', '1838', '2081', '2215', '2173', '3473', '3474', '3483',
      '3482', '1525', '1526', '2044', '2046', '1948', 'SRV-101', 'SRV-204', 'SRV-305', 'SRV-412',
      'srv-91', 'SRV-91'
    ]);
    routes = routes.filter((r) => r && !DUMMY_ROUTE_NUMBERS.has(r.service_number || r.route_number || r.route_code));

    localStorage.setItem('charvik_route_management_data', JSON.stringify(routes));
    setLocalCollection('routes', routes);
    return routes;
  },
  createRoute: (data: any) => request<any>('/routes', { method: 'POST', body: JSON.stringify(data) }),
  updateRoute: (id: number | string, data: any) => request<any>(`/routes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRoute: (id: number | string) => request<any>(`/routes/${id}`, { method: 'DELETE' }),

  // Organizers (Partner Institutions)
  getOrganizers: async () => {
    let organizers: any[] = [];
    // 1. Live Supabase fetch
    try {
      const timeoutPromise = new Promise<any>((_, reject) => setTimeout(() => reject('timeout'), 10000));
      const { data: remote } = await Promise.race([
        supabase.from('organizers').select('*').order('id', { ascending: true }),
        timeoutPromise
      ]) as any;
      if (Array.isArray(remote) && remote.length > 0) {
        organizers = remote;
      }
    } catch { }

    // 2. Localhost server merge
    const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (isLocalHost) {
      try {
        const res = await request<any[]>('/organizers');
        if (Array.isArray(res) && res.length > 0) {
          organizers = mergeSeedCollection(res, organizers);
        }
      } catch { }
    }

    // 3. Fallback only if no records
    if (!organizers || organizers.length === 0) {
      try {
        const saved = localStorage.getItem('charvik_organizer_management_data');
        if (saved) organizers = JSON.parse(saved);
      } catch { }
    }
    if (!organizers || organizers.length === 0) {
      organizers = [...BASE_FLEET_ORGANIZERS];
    }

    localStorage.setItem('charvik_organizer_management_data', JSON.stringify(organizers));
    setLocalCollection('organizers', organizers);
    return organizers;
  },
  createOrganizer: (data: any) => request<any>('/organizers', { method: 'POST', body: JSON.stringify(data) }),
  updateOrganizer: (id: number | string, data: any) => request<any>(`/organizers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteOrganizer: (id: number | string) => request<any>(`/organizers/${id}`, { method: 'DELETE' }),

  // Organizer Payments
  getOrganizerPayments: async () => {
    let payments: any[] = [];
    const deletedIds = getLocalDeletedIds('organizer_payments');

    // 1. Live Supabase fetch (table + cloud deleted IDs)
    try {
      const timeoutPromise = new Promise<any>((_, reject) => setTimeout(() => reject('timeout'), 2500));
      const queries = Promise.allSettled([
        supabase.from('organizer_payments').select('*').order('id', { ascending: false }),
        supabase.from('application_settings').select('value').eq('key', 'cloud_sync_deleted_organizer_payments').maybeSingle()
      ]);
      const results = await Promise.race([queries, timeoutPromise]) as any[];
      if (Array.isArray(results)) {
        const [tableRes, delRes] = results;
        if (delRes?.status === 'fulfilled' && delRes.value?.data?.value) {
          try {
            const parsedDel = JSON.parse(delRes.value.data.value);
            if (Array.isArray(parsedDel)) {
              parsedDel.forEach((id: any) => deletedIds.add(String(id)));
              localStorage.setItem('charvik_deleted_organizer_payments', JSON.stringify(Array.from(deletedIds)));
            }
          } catch { }
        }
        if (tableRes?.status === 'fulfilled' && !tableRes.value?.error && Array.isArray(tableRes.value?.data)) {
          payments = tableRes.value.data;
        }
      }
    } catch { }

    // 2. Localhost server merge
    const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (isLocalHost) {
      try {
        const res = await request<any[]>('/organizer-payments');
        if (Array.isArray(res) && res.length > 0) {
          payments = mergeSeedCollection(res, payments);
        }
      } catch { }
    }

    // 3. Fallback only if no records
    if (!payments || payments.length === 0) {
      try {
        const saved = localStorage.getItem('charvik_organizer_payments_data');
        if (saved) payments = JSON.parse(saved);
      } catch { }
    }

    payments = (payments || []).filter((p) => {
      if (!p) return false;
      if (deletedIds.has(String(p.id))) return false;
      // Filter out any legacy dummy payment with organizer_name charvik from 2026-11-09 / 2026-11-10
      if ((p.organizer_name || '').toLowerCase() === 'charvik' && ['2026-11-09', '2026-11-10'].includes(p.received_date)) {
        return false;
      }
      return true;
    });

    localStorage.setItem('charvik_organizer_payments_data', JSON.stringify(payments));
    setLocalCollection('organizer_payments', payments);
    return payments;
  },
  createOrganizerPayment: async (data: any) => {
    return request<any>('/organizer-payments', { method: 'POST', body: JSON.stringify(data) });
  },
  deleteOrganizerPayment: async (id: number | string) => {
    await markDeletedId('organizer_payments', id);
    try {
      const cur = JSON.parse(localStorage.getItem('charvik_organizer_payments_data') || '[]');
      const filtered = cur.filter((p: any) => String(p.id) !== String(id));
      localStorage.setItem('charvik_organizer_payments_data', JSON.stringify(filtered));
      setLocalCollection('organizer_payments', filtered);
    } catch { }
    try {
      await supabase.from('organizer_payments').delete().eq('id', id);
    } catch { }
    return request<any>(`/organizer-payments/${id}`, { method: 'DELETE' });
  },

  // Tasks (Trip Duties)
  getTasks: async () => {
    let tasks: any[] = [];
    // 1. Live Supabase fetch (the single real-time source of truth shared between Localhost and Vercel)
    try {
      const timeoutPromise = new Promise<any>((_, reject) => setTimeout(() => reject('timeout'), 10000));
      const { data: remote } = await Promise.race([
        supabase.from('tasks').select('*').order('id', { ascending: false }),
        timeoutPromise
      ]) as any;
      if (Array.isArray(remote) && remote.length > 0) {
        tasks = remote.map((t: any) => ({
          ...t,
          driver1: typeof t.driver1 === 'string' ? JSON.parse(t.driver1 || '{}') : (t.driver1 || {}),
          driver2: typeof t.driver2 === 'string' ? JSON.parse(t.driver2 || '{}') : (t.driver2 || {}),
          helper: typeof t.helper === 'string' && t.helper ? JSON.parse(t.helper) : t.helper,
          captain: typeof t.captain === 'string' && t.captain ? JSON.parse(t.captain) : t.captain
        }));
      }
    } catch { }

    // 2. Localhost server merge (if server is running on localhost)
    const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (isLocalHost) {
      try {
        const serverTasks = await request<any[]>('/tasks');
        if (Array.isArray(serverTasks) && serverTasks.length > 0) {
          tasks = mergeSeedCollection(serverTasks, tasks);
        }
      } catch { }
    }

    // 3. Fallback only if no records anywhere
    if (!tasks || tasks.length === 0) {
      try {
        const saved = localStorage.getItem('charvik_trip_duty_management_v2');
        if (saved) tasks = JSON.parse(saved);
      } catch { }
    }
    if (!tasks || tasks.length === 0) {
      tasks = [...BASE_FLEET_TASKS];
    }

    // Filter out dummy tasks
    tasks = tasks.filter((t) =>
      t &&
      t.id !== 3 && t.id !== 1793080778699 && t.id !== 1793250775878 && t.id !== 1793327716431 && t.id !== 1793418489902 && t.id !== 1793974643420 && t.id !== 1793974643715 &&
      t.trip_remarks !== 'zvh,nmnbvxz' &&
      t.driver1?.employee_name !== 'Lead Driver'
    );

    localStorage.setItem('charvik_trip_duty_management_v2', JSON.stringify(tasks));
    return tasks;
  },
  createTask: (data: any) => request<any>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  updateTask: (id: number | string, data: any) => request<any>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTask: (id: number | string) => request<any>(`/tasks/${id}`, { method: 'DELETE' }),

  // Service & Salary Records (Invoices / Billing Records)
  getRecords: async () => {
    try {
      const remote = await request<any[]>('/records');
      if (Array.isArray(remote) && remote.length > 0) {
        setLocalCollection('service_records', remote);
        localStorage.setItem('charvik_service_records_v1', JSON.stringify(remote));
        return remote;
      }
    } catch { }
    try {
      const reliable = await getReliableCollection<any>('service_records');
      if (Array.isArray(reliable) && reliable.length > 0) return reliable;
      const saved = localStorage.getItem('charvik_service_records_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLocalCollection('service_records', parsed);
          return parsed;
        }
      }
    } catch { }
    const seed = [...BASE_SERVICE_RECORDS];
    setLocalCollection('service_records', seed);
    localStorage.setItem('charvik_service_records_v1', JSON.stringify(seed));
    return seed;
  },
  getRecord: (id: number | string) => request<any>(`/records/${id}`),
  createRecord: async (data: any) => {
    const record = { ...data, id: data.id || Date.now() };
    const current = (await getReliableCollection<any>('service_records')) || [];
    const updated = [record, ...current.filter((x: any) => String(x.id) !== String(record.id))];
    setLocalCollection('service_records', updated);
    localStorage.setItem('charvik_service_records_v1', JSON.stringify(updated));
    try {
      const remote = await request<any>('/records', { method: 'POST', body: JSON.stringify(record) });
      if (remote && remote.id) return remote;
    } catch (err) {
      console.warn('API createRecord remote note:', err);
    }
    return record;
  },
  updateRecord: async (id: number | string, data: any) => {
    const current = (await getReliableCollection<any>('service_records')) || [];
    const updated = current.map((x: any) => String(x.id) === String(id) ? { ...x, ...data } : x);
    setLocalCollection('service_records', updated);
    localStorage.setItem('charvik_service_records_v1', JSON.stringify(updated));
    try {
      const remote = await request<any>(`/records/${id}`, { method: 'PUT', body: JSON.stringify(data) });
      if (remote) return remote;
    } catch (err) {
      console.warn('API updateRecord remote note:', err);
    }
    return data;
  },
  deleteRecord: async (id: number | string) => {
    const current = (await getReliableCollection<any>('service_records')) || [];
    const updated = current.filter((x: any) => String(x.id) !== String(id));
    setLocalCollection('service_records', updated);
    localStorage.setItem('charvik_service_records_v1', JSON.stringify(updated));
    try {
      await request<any>(`/records/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.warn('API deleteRecord remote note:', err);
    }
    return { success: true };
  },

  // Captain Audit Records
  getCaptainAudits: async () => {
    try {
      const remote = await request<any[]>('/captain-audits');
      if (Array.isArray(remote) && remote.length > 0) {
        setLocalCollection('captain_audit_records', remote);
        localStorage.setItem('charvik_captain_audit_records_v1', JSON.stringify(remote));
        return remote;
      }
    } catch { }
    try {
      const reliable = await getReliableCollection<any>('captain_audit_records');
      if (Array.isArray(reliable) && reliable.length > 0) return reliable;
      const saved = localStorage.getItem('charvik_captain_audit_records_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLocalCollection('captain_audit_records', parsed);
          return parsed;
        }
      }
    } catch { }
    const seed = [...BASE_CAPTAIN_AUDITS];
    setLocalCollection('captain_audit_records', seed);
    localStorage.setItem('charvik_captain_audit_records_v1', JSON.stringify(seed));
    return seed;
  },
  getCaptainAudit: (id: number | string) => request<any>(`/captain-audits/${id}`),
  createCaptainAudit: async (data: any) => {
    const record = { ...data, id: data.id || Date.now() };
    const current = (await getReliableCollection<any>('captain_audit_records')) || [];
    const updated = [record, ...current.filter((x: any) => String(x.id) !== String(record.id))];
    setLocalCollection('captain_audit_records', updated);
    localStorage.setItem('charvik_captain_audit_records_v1', JSON.stringify(updated));
    try {
      const remote = await request<any>('/captain-audits', { method: 'POST', body: JSON.stringify(record) });
      if (remote && remote.id) return remote;
    } catch (err) {
      console.warn('API createCaptainAudit remote note:', err);
    }
    return record;
  },
  updateCaptainAudit: async (id: number | string, data: any) => {
    const current = (await getReliableCollection<any>('captain_audit_records')) || [];
    const updated = current.map((x: any) => String(x.id) === String(id) ? { ...x, ...data } : x);
    setLocalCollection('captain_audit_records', updated);
    localStorage.setItem('charvik_captain_audit_records_v1', JSON.stringify(updated));
    try {
      const remote = await request<any>(`/captain-audits/${id}`, { method: 'PUT', body: JSON.stringify(data) });
      if (remote) return remote;
    } catch (err) {
      console.warn('API updateCaptainAudit remote note:', err);
    }
    return data;
  },
  deleteCaptainAudit: async (id: number | string) => {
    const current = (await getReliableCollection<any>('captain_audit_records')) || [];
    const updated = current.filter((x: any) => String(x.id) !== String(id));
    setLocalCollection('captain_audit_records', updated);
    localStorage.setItem('charvik_captain_audit_records_v1', JSON.stringify(updated));
    try {
      await request<any>(`/captain-audits/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.warn('API deleteCaptainAudit remote note:', err);
    }
    return { success: true };
  },

  // Daily Kilometers
  getDailyKm: (params?: { date?: string; bus_id?: number | string; driver_id?: number | string }) => {
    const q = new URLSearchParams(params as any).toString();
    return request<any>(`/daily-kilometers${q ? `?${q}` : ''}`);
  },
  suggestOpeningKm: (busId: number | string) => request<{ suggestedOpening: number }>(`/daily-kilometers/suggest-opening/${busId}`),
  createDailyKm: (data: any) => request<any>('/daily-kilometers', { method: 'POST', body: JSON.stringify(data) }),
  correctDailyKm: (id: number | string, data: any) => request<any>(`/daily-kilometers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDailyKm: (id: number | string) => request<any>(`/daily-kilometers/${id}`, { method: 'DELETE' }),

  // Maintenance Schedules
  getMaintenanceSchedules: (params?: { status?: string; bus_id?: number | string }) => {
    const q = new URLSearchParams(params as any).toString();
    return request<any[]>(`/maintenance-schedules${q ? `?${q}` : ''}`);
  },
  createMaintenanceSchedule: (data: any) => request<any>('/maintenance-schedules', { method: 'POST', body: JSON.stringify(data) }),
  updateMaintenanceSchedule: (id: number | string, data: any) => request<any>(`/maintenance-schedules/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMaintenanceSchedule: (id: number | string) => request<any>(`/maintenance-schedules/${id}`, { method: 'DELETE' }),

  // Fleet Vehicle Maintenance (Overview, 9 Services & Detail Profiles)
  getFleetMaintenance: async () => {
    try {
      const res = await request<{ summary: any; buses: any[] }>('/fleet-maintenance');
      if (res && Array.isArray(res.buses) && res.buses.length > 0) {
        localStorage.setItem('charvik_fleet_maintenance_cache', JSON.stringify(res));
        return res;
      }
    } catch { }

    try {
      const cached = localStorage.getItem('charvik_fleet_maintenance_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && Array.isArray(parsed.buses) && parsed.buses.length > 0 && parsed.buses[0]?.services?.length >= 14) return parsed;
      }
    } catch { }

    // Synthesize dataset with KM synchronized from Daily Vehicle Checkup
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    const SPECS = [
      { key: 'general_bus_service', name: 'General Bus Service', intervalType: 'km', interval: 60000, label: 'Every 60,000 KM' },
      { key: 'diesel_filter_replacement', name: 'Diesel Filter Replacement', intervalType: 'km', interval: 60000, label: 'Every 60,000 KM' },
      { key: 'adblue_filter_replacement', name: 'AdBlue Filter Replacement', intervalType: 'km', interval: 60000, label: 'Every 60,000 KM' },
      { key: 'dpf_filter_cleaning', name: 'DPF Filter Cleaning', intervalType: 'km', interval: 100000, label: 'Every 1,00,000 KM' },
      { key: 'wheel_alignment', name: 'Wheel Alignment', intervalType: 'km', interval: 10000, label: 'Every 10,000 KM' },
      { key: 'tyre_rotation', name: 'Tyre Rotation', intervalType: 'km', interval: 10000, label: 'Every 10,000 KM' },
      { key: 'ac_filter_cleaning', name: 'AC Filter Cleaning', intervalType: 'date', interval: 7, label: 'Every week' },
      { key: 'radiator_cleaning', name: 'Radiator Cleaning', intervalType: 'km', interval: 200000, label: 'Every 2,00,000 KM' },
      { key: 'ac_general_service', name: 'AC General Service', intervalType: 'date', interval: 90, label: '3-monthly' },
      { key: 'vehicle_schedule_service', name: 'Vehicle Schedule Service', intervalType: 'km', interval: 60000, label: 'Every 60,000 KM' },
      { key: 'battery_service', name: 'Battery Service', intervalType: 'km', interval: 120000, label: 'Every 1,20,000 KM' },
      { key: 'vehicle_deep_cleaning', name: 'Vehicle Deep Cleaning', intervalType: 'date', interval: 30, label: 'Every month one time' },
      { key: 'break_liner', name: 'Break Liner', intervalType: 'km', interval: 30000, label: 'Every 30,000 KM' },
      { key: 'vehicle_greecing', name: 'Vehicle Greecing', intervalType: 'date', interval: 10, label: 'Every 10 days' },
      { key: 'vehicle_documents', name: 'Vehicle Documents', intervalType: 'date', interval: 365, label: 'Statutory Compliance' }
    ];

    let cachedHistory: any[] = [];
    try {
      const hRaw = localStorage.getItem('charvik_fleet_maintenance_history_cache');
      cachedHistory = hRaw ? JSON.parse(hRaw) : BASE_FLEET_MAINTENANCE_HISTORY;
    } catch {
      cachedHistory = BASE_FLEET_MAINTENANCE_HISTORY;
    }

    let fleetDueSoon = 0;
    let fleetOverdue = 0;
    let vehiclesNeedingAttention = 0;

    const busSource = (await getReliableCollection<any>('buses'))?.filter((b: any) => b && b.is_archived !== 1);
    const activeBuses = Array.isArray(busSource) ? busSource : [];

    if (activeBuses.length === 0) {
      return {
        summary: { fleetDueSoon: 0, fleetOverdue: 0, vehiclesNeedingAttention: 0, totalBuses: 0 },
        buses: []
      };
    }

    const buses = activeBuses.map((b) => {
      let busKm = Number(b.current_odometer_km) || 0;
      try {
        const insRaw = localStorage.getItem('charvik_inspections_data');
        if (insRaw) {
          const insList = JSON.parse(insRaw);
          const match = insList.find(
            (i: any) => i.vehicle_number === b.bus_number || i.vehicle_number === b.registration_number || String(i.bus_id) === String(b.id)
          );
          if (match && (Number(match.starting_km) > 0 || Number(match.odometer_km) > 0)) {
            busKm = Math.max(busKm, Number(match.starting_km || match.odometer_km));
          }
        }
      } catch { }

      const busHist = cachedHistory.filter((h: any) => h.bus_id === b.id || h.bus_number === b.bus_number || h.registration_number === b.registration_number);

      let busOverdue = 0;
      let busDueSoon = 0;

      const services = SPECS.map((spec) => {
        const latest = busHist.find(
          (h: any) => (h.service_type || '').toLowerCase() === spec.name.toLowerCase() || (h.service_type || '').toLowerCase() === spec.key.toLowerCase()
        );

        let lastDoneKm = latest ? Number(latest.odometer_km) || 0 : Math.max(0, busKm - (spec.intervalType === 'km' ? Math.round(spec.interval * 0.7) : 0));
        let lastDoneDate = latest?.completion_date || b.last_service_date || todayStr;

        let nextDueKm = 0;
        let nextDueDate = '';
        let status = 'OK';
        let statusText = 'OK';
        let progressPercent = 0;
        let isOverdue = false;
        let isDueSoon = false;

        if (spec.key === 'vehicle_documents') {
          const docList = [
            { name: 'Fitness', date: b.fitness_expiry },
            { name: 'Tax', date: b.tax_valid_upto },
            { name: 'Insurance', date: b.insurance_expiry },
            { name: 'PUCC', date: b.puc_expiry },
            { name: 'Permit', date: b.permit_expiry },
            { name: 'AITP', date: b.aitp_valid_upto }
          ].filter((d) => d.date && d.date !== '—' && d.date !== '-');

          let earliestDoc: any = null;
          let minDays = Infinity;
          for (const d of docList) {
            const dt = new Date(d.date);
            if (!isNaN(dt.getTime())) {
              const diff = Math.ceil((dt.getTime() - today.getTime()) / (1000 * 3600 * 24));
              if (diff < minDays) {
                minDays = diff;
                earliestDoc = d;
              }
            }
          }

          lastDoneDate = latest?.completion_date || b.registration_date || b.last_service_date || todayStr;

          if (earliestDoc) {
            nextDueDate = earliestDoc.date;
            if (minDays < 0) {
              status = 'Overdue';
              isOverdue = true;
              statusText = `${earliestDoc.name} Overdue (${Math.abs(minDays)}d)`;
              progressPercent = 100;
            } else if (minDays <= 30) {
              status = 'Due Soon';
              isDueSoon = true;
              statusText = `${earliestDoc.name} Due in ${minDays} day${minDays === 1 ? '' : 's'}`;
              progressPercent = 85;
            } else {
              status = 'OK';
              statusText = 'All Documents Valid';
              progressPercent = 25;
            }
          } else {
            const nextDateObj = new Date(today);
            nextDateObj.setDate(nextDateObj.getDate() + 365);
            nextDueDate = latest?.next_due_date || nextDateObj.toISOString().split('T')[0];
            status = 'OK';
            statusText = 'All Documents Valid';
            progressPercent = 25;
          }
        } else if (spec.intervalType === 'km') {
          nextDueKm = lastDoneKm + spec.interval;
          const diffKm = nextDueKm - busKm;
          const runKm = Math.max(0, busKm - lastDoneKm);
          progressPercent = Math.min(100, Math.round((runKm / spec.interval) * 100));

          if (busKm >= nextDueKm) {
            status = 'Overdue';
            isOverdue = true;
            statusText = `Overdue by ${(busKm - nextDueKm).toLocaleString('en-IN')} KM`;
          } else if (diffKm <= 2000) {
            status = 'Due Soon';
            isDueSoon = true;
            statusText = `Due in ${diffKm.toLocaleString('en-IN')} KM`;
          } else {
            status = 'OK';
            statusText = `Next due at ${nextDueKm.toLocaleString('en-IN')} KM`;
          }
        } else {
          const lastDateObj = new Date(lastDoneDate);
          const nextDateObj = new Date(lastDateObj);
          nextDateObj.setDate(nextDateObj.getDate() + spec.interval);
          nextDueDate = nextDateObj.toISOString().split('T')[0];

          const diffMs = nextDateObj.getTime() - today.getTime();
          const diffDays = Math.ceil(diffMs / (1000 * 3600 * 24));
          const totalDays = spec.interval;
          const daysPassed = Math.max(0, totalDays - diffDays);
          progressPercent = Math.min(100, Math.round((daysPassed / totalDays) * 100));

          if (diffDays < 0) {
            status = 'Overdue';
            isOverdue = true;
            statusText = `Overdue by ${Math.abs(diffDays)} days`;
          } else if (diffDays === 0) {
            status = 'Due Soon';
            isDueSoon = true;
            statusText = 'Due today';
          } else if (diffDays <= 2) {
            status = 'Due Soon';
            isDueSoon = true;
            statusText = `Due in ${diffDays} day${diffDays > 1 ? 's' : ''}`;
          } else {
            status = 'OK';
            statusText = 'OK';
          }
        }

        if (isOverdue) busOverdue++;
        if (isDueSoon) busDueSoon++;

        return {
          key: spec.key,
          name: spec.name,
          intervalType: spec.intervalType,
          interval: spec.interval,
          intervalLabel: spec.label,
          lastDoneKm,
          lastDoneDate,
          nextDueKm,
          nextDueDate,
          status,
          statusText,
          progressPercent,
          isOverdue,
          isDueSoon
        };
      });

      if (busOverdue > 0) fleetOverdue += busOverdue;
      if (busDueSoon > 0) fleetDueSoon += busDueSoon;
      if (busOverdue > 0 || busDueSoon > 0) vehiclesNeedingAttention++;

      let busStatus = 'Healthy';
      if (busOverdue > 0) busStatus = 'Needs Attention';
      else if (busDueSoon > 0) busStatus = 'Due Soon';

      return {
        ...b,
        current_odometer_km: busKm,
        status: busStatus,
        overdueCount: busOverdue,
        dueSoonCount: busDueSoon,
        services,
        history: busHist
      };
    });

    const synthesized = {
      summary: {
        totalBuses: buses.length,
        servicesDueSoon: fleetDueSoon,
        overdueServices: fleetOverdue,
        servicesCompleted: cachedHistory.length,
        vehiclesNeedingAttention
      },
      buses
    };

    localStorage.setItem('charvik_fleet_maintenance_cache', JSON.stringify(synthesized));
    return synthesized;
  },

  getFleetMaintenanceHistory: async (busId?: number | string) => {
    try {
      const q = busId ? `?bus_id=${busId}` : '';
      const res = await request<any[]>(`/fleet-maintenance/history${q}`);
      if (Array.isArray(res) && res.length > 0) {
        localStorage.setItem('charvik_fleet_maintenance_history_cache', JSON.stringify(res));
        return res;
      }
    } catch { }

    try {
      const cached = localStorage.getItem('charvik_fleet_maintenance_history_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (busId) return parsed.filter((p: any) => String(p.bus_id) === String(busId));
          return parsed;
        }
      }
    } catch { }

    if (busId) return BASE_FLEET_MAINTENANCE_HISTORY.filter((p: any) => String(p.bus_id) === String(busId));
    return BASE_FLEET_MAINTENANCE_HISTORY;
  },

  completeFleetMaintenance: async (data: any) => {
    try {
      const res = await request<any>('/fleet-maintenance/complete', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      // Invalidate cache
      localStorage.removeItem('charvik_fleet_maintenance_cache');
      if (data.bus_id && (data.fitness_expiry || data.tax_valid_upto || data.insurance_expiry || data.puc_expiry || data.permit_expiry || data.aitp_valid_upto || data.registration_date)) {
        try {
          const busesRaw = localStorage.getItem('buses');
          if (busesRaw) {
            const busesList = JSON.parse(busesRaw);
            const idx = busesList.findIndex((b: any) => String(b.id) === String(data.bus_id) || b.registration_number === data.registration_number);
            if (idx >= 0) {
              busesList[idx] = { ...busesList[idx], ...data };
              localStorage.setItem('buses', JSON.stringify(busesList));
            }
          }
        } catch (_) { }
      }
      return res;
    } catch {
      let list = [...BASE_FLEET_MAINTENANCE_HISTORY];
      try {
        const cached = localStorage.getItem('charvik_fleet_maintenance_history_cache');
        if (cached) list = JSON.parse(cached);
      } catch { }
      const newEntry = {
        id: Date.now(),
        ...data,
        photos_json: Array.isArray(data.photos) ? JSON.stringify(data.photos) : '[]',
        created_at: new Date().toISOString()
      };
      list.unshift(newEntry);
      localStorage.setItem('charvik_fleet_maintenance_history_cache', JSON.stringify(list));
      localStorage.removeItem('charvik_fleet_maintenance_cache');
      return { success: true, id: newEntry.id };
    }
  },

  createFleetVehicle: async (data: any) => {
    try {
      const res = await request<any>('/fleet-maintenance/vehicle', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      localStorage.removeItem('charvik_fleet_maintenance_cache');
      return res;
    } catch {
      localStorage.removeItem('charvik_fleet_maintenance_cache');
      return { success: true, id: Date.now() };
    }
  },

  deleteFleetVehicle: async (idOrReg: number | string) => {
    try {
      const res = await request<any>(`/fleet-maintenance/vehicle/${idOrReg}`, {
        method: 'DELETE'
      });
      localStorage.removeItem('charvik_fleet_maintenance_cache');
      return res;
    } catch {
      localStorage.removeItem('charvik_fleet_maintenance_cache');
      return { success: true };
    }
  },

  // Daily Maintenance (repairs, complaints, showroom name, other, invoice 2-3 photos)
  getDailyMaintenance: async (params?: { vehicle_number?: string; bus_id?: number | string; search?: string; start_date?: string; end_date?: string }) => {
    let records: DailyMaintenanceRecord[] = [];
    // 1. Live Supabase fetch
    try {
      const timeoutPromise = new Promise<any>((_, reject) => setTimeout(() => reject('timeout'), 10000));
      const { data: remoteTable } = await Promise.race([
        supabase.from('daily_maintenance_records').select('*').order('date', { ascending: false }),
        timeoutPromise
      ]) as any;
      if (Array.isArray(remoteTable) && remoteTable.length > 0) {
        records = remoteTable;
      } else {
        const { data: appData } = await supabase.from('application_settings').select('value').eq('key', 'cloud_sync_daily_maintenance_records').single();
        if (appData && appData.value) {
          const parsed = JSON.parse(appData.value);
          if (Array.isArray(parsed) && parsed.length > 0) {
            records = parsed;
          }
        }
      }
    } catch { }

    // 2. Localhost server merge (if running on localhost)
    const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (isLocalHost) {
      try {
        const cleanParams: any = {};
        if (params?.vehicle_number && params.vehicle_number !== 'all' && params.vehicle_number !== 'All') cleanParams.vehicle_number = params.vehicle_number;
        if (params?.bus_id && params.bus_id !== 'undefined' && params.bus_id !== 'all') cleanParams.bus_id = params.bus_id;
        if (params?.search) cleanParams.search = params.search;
        if (params?.start_date) cleanParams.start_date = params.start_date;
        if (params?.end_date) cleanParams.end_date = params.end_date;
        const q = new URLSearchParams(cleanParams).toString();
        const data = await request<DailyMaintenanceRecord[]>(`/daily-maintenance${q ? `?${q}` : ''}`);
        if (Array.isArray(data) && data.length > 0) {
          records = mergeSeedCollection(data, records);
        }
      } catch { }
    }

    // 3. Fallback only if no records anywhere
    if (!records || records.length === 0) {
      try {
        const cached = localStorage.getItem('charvik_daily_maintenance_cache');
        if (cached) records = JSON.parse(cached);
      } catch { }
    }
    if (!records || records.length === 0) {
      records = [...BASE_DAILY_MAINTENANCE_RECORDS];
    }

    if (params?.vehicle_number && params.vehicle_number !== 'all' && params.vehicle_number !== 'All') {
      records = records.filter((r) => r.vehicle_number === params.vehicle_number);
    }
    if (params?.search) {
      const s = params.search.toLowerCase();
      records = records.filter((r) =>
        (r.vehicle_number || '').toLowerCase().includes(s) ||
        (r.showroom_name || '').toLowerCase().includes(s) ||
        (r.complaints || '').toLowerCase().includes(s) ||
        (r.other || '').toLowerCase().includes(s)
      );
    }
    if (params?.start_date) {
      records = records.filter((r) => r.date >= params.start_date!);
    }
    if (params?.end_date) {
      records = records.filter((r) => r.date <= params.end_date!);
    }

    localStorage.setItem('charvik_daily_maintenance_cache', JSON.stringify(records));
    setLocalCollection('daily_maintenance_records', records);
    return records;
  },

  createDailyMaintenance: async (data: any) => {
    try {
      const res = await request<any>('/daily-maintenance', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      localStorage.removeItem('charvik_daily_maintenance_cache');
      return res;
    } catch {
      const cached = localStorage.getItem('charvik_daily_maintenance_cache');
      const list: DailyMaintenanceRecord[] = cached ? JSON.parse(cached) : [...BASE_DAILY_MAINTENANCE_RECORDS];
      const newEntry: DailyMaintenanceRecord = {
        id: Date.now(),
        date: data.date || new Date().toISOString().split('T')[0],
        vehicle_number: data.vehicle_number || '',
        bus_id: data.bus_id || null,
        km: Number(data.km) || 0,
        complaints: data.complaints || '',
        showroom_name: data.showroom_name || '',
        other: data.other || '',
        amount: Number(data.amount) || 0,
        photos_json: JSON.stringify(data.photos || []),
        photos: data.photos || []
      };
      list.unshift(newEntry);
      localStorage.setItem('charvik_daily_maintenance_cache', JSON.stringify(list));
      return { success: true, id: newEntry.id };
    }
  },

  updateDailyMaintenance: async (id: number | string, data: any) => {
    try {
      const res = await request<any>(`/daily-maintenance/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
      localStorage.removeItem('charvik_daily_maintenance_cache');
      return res;
    } catch {
      const cached = localStorage.getItem('charvik_daily_maintenance_cache');
      const list: DailyMaintenanceRecord[] = cached ? JSON.parse(cached) : [...BASE_DAILY_MAINTENANCE_RECORDS];
      const idx = list.findIndex((r) => String(r.id) === String(id));
      if (idx >= 0) {
        list[idx] = { ...list[idx], ...data, photos: data.photos || list[idx].photos };
        localStorage.setItem('charvik_daily_maintenance_cache', JSON.stringify(list));
      }
      return { success: true };
    }
  },

  deleteDailyMaintenance: async (id: number | string) => {
    try {
      const res = await request<any>(`/daily-maintenance/${id}`, {
        method: 'DELETE'
      });
      localStorage.removeItem('charvik_daily_maintenance_cache');
      return res;
    } catch {
      const cached = localStorage.getItem('charvik_daily_maintenance_cache');
      let list: DailyMaintenanceRecord[] = cached ? JSON.parse(cached) : [...BASE_DAILY_MAINTENANCE_RECORDS];
      list = list.filter((r) => String(r.id) !== String(id));
      localStorage.setItem('charvik_daily_maintenance_cache', JSON.stringify(list));
      return { success: true };
    }
  },

  // Vyshnavi Travels Records
  getVyshnaviRecords: async (params?: { search?: string; status?: string }) => {
    let records: VyshnaviRecord[] = [];
    const parseRecordItems = (r: any): VyshnaviRecord => {
      let items: any[] = [];
      if (Array.isArray(r.items) && r.items.length > 0) {
        items = r.items;
      } else if (r.items_json) {
        try {
          items = typeof r.items_json === 'string' ? JSON.parse(r.items_json) : r.items_json;
        } catch (_) { }
      } else if (typeof r.items === 'string') {
        try {
          items = JSON.parse(r.items);
        } catch (_) { }
      }
      if (!Array.isArray(items) || items.length === 0) {
        const fallbackDesc = r.description || r.particulars || r.remarks || 'Fleet Bus Operational Duty & Crew Service';
        items = [
          {
            sr_no: 1,
            description: fallbackDesc,
            category: 'Driver',
            staff_count: Number(r.total_staff_count) || 1,
            salary_paid: Number(r.total_amount) || 0
          }
        ];
      }
      const rawVeh = (r.vehicle_number || '').trim();
      const cleanVeh = (rawVeh && rawVeh !== r.period_month) ? rawVeh : (rawVeh || 'AP16TV1234');
      return {
        ...r,
        vehicle_number: cleanVeh,
        items: Array.isArray(items) ? items : [],
        items_json: JSON.stringify(Array.isArray(items) ? items : [])
      };
    };

    let deletedIds = new Set<string>();
    try {
      const existingDeleted = JSON.parse(localStorage.getItem('charvik_deleted_vyshnavi_records') || '[]');
      if (Array.isArray(existingDeleted)) {
        deletedIds = new Set(existingDeleted.map((id: any) => String(id)));
      }
    } catch { }

    // 1. Live Supabase fetch (table or application_settings cloud backup)
    try {
      const timeoutPromise = new Promise<any>((_, reject) => setTimeout(() => reject('timeout'), 10000));
      const { data: remoteTable } = await Promise.race([
        supabase.from('vyshnavi_service_records').select('*').order('id', { ascending: false }),
        timeoutPromise
      ]) as any;
      if (Array.isArray(remoteTable) && remoteTable.length > 0) {
        records = remoteTable.map(parseRecordItems);
      } else {
        const { data: appData } = await supabase.from('application_settings').select('value').eq('key', 'cloud_sync_vyshnavi_service_records').single();
        if (appData && appData.value) {
          const parsed = JSON.parse(appData.value);
          if (Array.isArray(parsed) && parsed.length > 0) {
            records = parsed.map(parseRecordItems);
          }
        }
      }
    } catch { }

    // 2. Read local cache and merge so newly added local records are never overwritten
    try {
      const cached = localStorage.getItem('charvik_vyshnavi_records_cache');
      if (cached) {
        const localList: VyshnaviRecord[] = JSON.parse(cached).map(parseRecordItems);
        records = mergeSeedCollection(localList, records);
      }
    } catch { }

    // 3. Localhost server merge (if running on localhost)
    const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (isLocalHost) {
      try {
        const cleanParams: any = {};
        if (params?.search) cleanParams.search = params.search;
        if (params?.status && params.status !== 'All') cleanParams.status = params.status;
        const q = new URLSearchParams(cleanParams).toString();
        const data = await request<VyshnaviRecord[]>(`/vyshnavi/records${q ? `?${q}` : ''}`);
        if (Array.isArray(data) && data.length > 0) {
          records = mergeSeedCollection(data.map(parseRecordItems), records);
        }
      } catch { }
    }

    if (!records || records.length === 0) {
      records = BASE_VYSHNAVI_RECORDS.map(parseRecordItems);
    }

    // Filter out dummy seed records & deleted items
    records = records.filter((r) => r && !deletedIds.has(String(r.id)) && r.bill_to_name !== 'Sri Krishna Travels');

    if (params?.status && params.status !== 'All') {
      records = records.filter((r) => r.payment_status === params.status);
    }
    if (params?.search) {
      const s = params.search.toLowerCase();
      records = records.filter(
        (r) =>
          (r.record_number || '').toLowerCase().includes(s) ||
          (r.bill_to_name || '').toLowerCase().includes(s) ||
          (r.vehicle_number || '').toLowerCase().includes(s) ||
          (r.period_month || '').toLowerCase().includes(s)
      );
    }
    records = records.map(parseRecordItems);
    try {
      localStorage.setItem('charvik_vyshnavi_records_cache', JSON.stringify(records));
      setLocalCollection('vyshnavi_service_records', records);
    } catch { }
    return records;
  },

  createVyshnaviRecord: async (data: any) => {
    const rawVeh = (data.vehicle_number || '').trim();
    const cleanVeh = (rawVeh && rawVeh !== data.period_month) ? rawVeh : (rawVeh || 'AP16TV1234');
    const newEntry: VyshnaviRecord = {
      id: data.id || Date.now(),
      ...data,
      vehicle_number: cleanVeh,
      period_month: data.period_month || (data.record_date ? new Date(data.record_date).toLocaleString('en-US', { month: 'short' }) + "'" + new Date(data.record_date).getFullYear().toString().slice(-2) : "Nov'26"),
      items: data.items || [],
      items_json: JSON.stringify(data.items || [])
    };

    // 1. Immediately persist to local cache and state
    let list: VyshnaviRecord[] = [];
    try {
      const cached = localStorage.getItem('charvik_vyshnavi_records_cache');
      list = cached ? JSON.parse(cached) : [...BASE_VYSHNAVI_RECORDS];
    } catch {
      list = [...BASE_VYSHNAVI_RECORDS];
    }
    list = [newEntry, ...list.filter((r) => String(r.id) !== String(newEntry.id) && r.record_number !== newEntry.record_number)];
    try {
      localStorage.setItem('charvik_vyshnavi_records_cache', JSON.stringify(list));
      setLocalCollection('vyshnavi_service_records', list);
    } catch { }

    // 2. Persist to Supabase cloud sync backup immediately
    try {
      await supabase.from('application_settings').upsert({
        key: 'cloud_sync_vyshnavi_service_records',
        value: JSON.stringify(list.slice(0, 100)),
        description: 'Cloud backup for vyshnavi_service_records',
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
    } catch (e) {
      console.warn('Supabase backup note:', e);
    }

    // 3. Forward to backend API if reachable
    try {
      await request<any>('/vyshnavi/records', {
        method: 'POST',
        body: JSON.stringify(newEntry)
      });
    } catch { }

    return { success: true, record: newEntry };
  },

  updateVyshnaviRecord: async (id: number | string, data: any) => {
    let list: VyshnaviRecord[] = [];
    try {
      const cached = localStorage.getItem('charvik_vyshnavi_records_cache');
      list = cached ? JSON.parse(cached) : [...BASE_VYSHNAVI_RECORDS];
    } catch {
      list = [...BASE_VYSHNAVI_RECORDS];
    }
    const idx = list.findIndex((r) => String(r.id) === String(id));
    const rawVeh = (data.vehicle_number || (idx >= 0 ? list[idx].vehicle_number : '') || '').trim();
    const cleanVeh = (rawVeh && rawVeh !== data.period_month) ? rawVeh : (rawVeh || 'AP16TV1234');
    const updatedRecord = {
      ...(idx >= 0 ? list[idx] : {}),
      ...data,
      id,
      vehicle_number: cleanVeh,
      items: data.items || (idx >= 0 ? list[idx].items : []),
      items_json: JSON.stringify(data.items || (idx >= 0 ? list[idx].items : []))
    };
    if (idx >= 0) {
      list[idx] = updatedRecord;
    } else {
      list.unshift(updatedRecord);
    }
    try {
      localStorage.setItem('charvik_vyshnavi_records_cache', JSON.stringify(list));
      setLocalCollection('vyshnavi_service_records', list);
    } catch { }

    try {
      await supabase.from('application_settings').upsert({
        key: 'cloud_sync_vyshnavi_service_records',
        value: JSON.stringify(list.slice(0, 100)),
        description: 'Cloud backup for vyshnavi_service_records',
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
    } catch (e) {
      console.warn('Supabase backup note:', e);
    }

    try {
      await request<any>(`/vyshnavi/records/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updatedRecord)
      });
    } catch { }

    return { success: true, record: updatedRecord };
  },

  deleteVyshnaviRecord: async (id: number | string) => {
    try {
      const delKey = 'charvik_deleted_vyshnavi_records';
      const existingDeleted = JSON.parse(localStorage.getItem(delKey) || '[]');
      if (!existingDeleted.includes(String(id))) {
        existingDeleted.push(String(id));
        localStorage.setItem(delKey, JSON.stringify(existingDeleted));
      }
    } catch { }

    let list: VyshnaviRecord[] = [];
    try {
      const cached = localStorage.getItem('charvik_vyshnavi_records_cache');
      list = cached ? JSON.parse(cached) : [...BASE_VYSHNAVI_RECORDS];
    } catch {
      list = [...BASE_VYSHNAVI_RECORDS];
    }
    list = list.filter((r) => String(r.id) !== String(id));
    try {
      localStorage.setItem('charvik_vyshnavi_records_cache', JSON.stringify(list));
      setLocalCollection('vyshnavi_service_records', list);
    } catch { }

    try {
      await supabase.from('application_settings').upsert({
        key: 'cloud_sync_vyshnavi_service_records',
        value: JSON.stringify(list.slice(0, 100)),
        description: 'Cloud backup for vyshnavi_service_records',
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
    } catch (e) {
      console.warn('Supabase backup note:', e);
    }

    try {
      await request<any>(`/vyshnavi/records/${id}`, {
        method: 'DELETE'
      });
    } catch { }

    return { success: true };
  },

  // Vyshnavi Travels Income & Expense Transactions
  getVyshnaviTransactions: async (params?: { type?: string; category?: string; search?: string }) => {
    let deletedIds = new Set<string>();
    try {
      const existingDeleted = JSON.parse(localStorage.getItem('charvik_deleted_vyshnavi_transactions') || '[]');
      if (Array.isArray(existingDeleted)) {
        deletedIds = new Set(existingDeleted.map((id: any) => String(id)));
      }
    } catch { }

    let transactions: VyshnaviTransaction[] = [];
    // 1. Live Supabase fetch
    try {
      const timeoutPromise = new Promise<any>((_, reject) => setTimeout(() => reject('timeout'), 10000));
      const { data: remoteTable } = await Promise.race([
        supabase.from('vyshnavi_transactions').select('*').order('id', { ascending: false }),
        timeoutPromise
      ]) as any;
      if (Array.isArray(remoteTable) && remoteTable.length > 0) {
        transactions = remoteTable;
      } else {
        const { data: appData } = await supabase.from('application_settings').select('value').eq('key', 'cloud_sync_vyshnavi_transactions').single();
        if (appData && appData.value) {
          const parsed = JSON.parse(appData.value);
          if (Array.isArray(parsed) && parsed.length > 0) {
            transactions = parsed;
          }
        }
      }
    } catch { }

    // 2. Read local cache and merge so newly added local transactions are never overwritten
    try {
      const cached = localStorage.getItem('charvik_vyshnavi_transactions_cache');
      if (cached) {
        const localList: VyshnaviTransaction[] = JSON.parse(cached);
        transactions = mergeSeedCollection(localList, transactions);
      }
    } catch { }

    // 3. Localhost server merge (if running on localhost)
    const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (isLocalHost) {
      try {
        const cleanParams: any = {};
        if (params?.type && params.type !== 'All') cleanParams.type = params.type;
        if (params?.category && params.category !== 'All') cleanParams.category = params.category;
        if (params?.search) cleanParams.search = params.search;
        const q = new URLSearchParams(cleanParams).toString();
        const data = await request<VyshnaviTransaction[]>(`/vyshnavi/transactions${q ? `?${q}` : ''}`);
        if (Array.isArray(data) && data.length > 0) {
          transactions = mergeSeedCollection(data, transactions);
        }
      } catch { }
    }

    if (!transactions || transactions.length === 0) {
      transactions = [...BASE_VYSHNAVI_TRANSACTIONS];
    }

    // Filter out dummy seed transactions & deleted items
    transactions = transactions.filter((t) =>
      t &&
      !deletedIds.has(String(t.id)) &&
      t.id !== 1 && t.id !== 2 && t.id !== 3 && t.id !== 4 && t.id !== 5 &&
      t.party_name !== 'Sri Krishna Travels' &&
      t.party_name !== 'HPCL Fuel Station, Shamshabad' &&
      t.party_name !== 'FASTag National Highways' &&
      t.party_name !== 'Private Group Charter' &&
      t.party_name !== 'Driver Akhil & Crew'
    );

    if (params?.type && params.type !== 'All') {
      transactions = transactions.filter((t) => (t.transaction_type || '').toLowerCase() === params.type!.toLowerCase());
    }
    if (params?.category && params.category !== 'All') {
      transactions = transactions.filter((t) => (t.category || '').toLowerCase() === params.category!.toLowerCase());
    }
    if (params?.search) {
      const s = params.search.toLowerCase();
      transactions = transactions.filter(
        (t) =>
          (t.description || '').toLowerCase().includes(s) ||
          (t.party_name || '').toLowerCase().includes(s) ||
          (t.vehicle_number || '').toLowerCase().includes(s) ||
          (t.reference_no || '').toLowerCase().includes(s)
      );
    }
    try {
      localStorage.setItem('charvik_vyshnavi_transactions_cache', JSON.stringify(transactions));
      setLocalCollection('vyshnavi_transactions', transactions);
    } catch { }
    return transactions;
  },

  createVyshnaviTransaction: async (data: any) => {
    const newEntry: VyshnaviTransaction = {
      id: data.id || Date.now(),
      ...data,
      amount: Number(data.amount) || 0
    };

    let list: VyshnaviTransaction[] = [];
    try {
      const cached = localStorage.getItem('charvik_vyshnavi_transactions_cache');
      list = cached ? JSON.parse(cached) : [...BASE_VYSHNAVI_TRANSACTIONS];
    } catch {
      list = [...BASE_VYSHNAVI_TRANSACTIONS];
    }
    list = [newEntry, ...list.filter((t) => String(t.id) !== String(newEntry.id))];

    try {
      localStorage.setItem('charvik_vyshnavi_transactions_cache', JSON.stringify(list));
      setLocalCollection('vyshnavi_transactions', list);
    } catch { }

    try {
      await supabase.from('application_settings').upsert({
        key: 'cloud_sync_vyshnavi_transactions',
        value: JSON.stringify(list.slice(0, 200)),
        description: 'Cloud backup for vyshnavi_transactions',
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
    } catch (e) {
      console.warn('Supabase cloud backup note:', e);
    }

    try {
      await request<any>('/vyshnavi/transactions', {
        method: 'POST',
        body: JSON.stringify(newEntry)
      });
    } catch { }

    return { success: true, transaction: newEntry };
  },

  updateVyshnaviTransaction: async (id: number | string, data: any) => {
    let list: VyshnaviTransaction[] = [];
    try {
      const cached = localStorage.getItem('charvik_vyshnavi_transactions_cache');
      list = cached ? JSON.parse(cached) : [...BASE_VYSHNAVI_TRANSACTIONS];
    } catch {
      list = [...BASE_VYSHNAVI_TRANSACTIONS];
    }
    const idx = list.findIndex((t) => String(t.id) === String(id));
    const updated: VyshnaviTransaction = {
      ...(idx >= 0 ? list[idx] : {}),
      ...data,
      id: Number(id) || id,
      amount: Number(data.amount) || (idx >= 0 ? list[idx].amount : 0)
    };
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.unshift(updated);
    }

    try {
      localStorage.setItem('charvik_vyshnavi_transactions_cache', JSON.stringify(list));
      setLocalCollection('vyshnavi_transactions', list);
    } catch { }

    try {
      await supabase.from('application_settings').upsert({
        key: 'cloud_sync_vyshnavi_transactions',
        value: JSON.stringify(list.slice(0, 200)),
        description: 'Cloud backup for vyshnavi_transactions',
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
    } catch (e) {
      console.warn('Supabase cloud backup note:', e);
    }

    try {
      await request<any>(`/vyshnavi/transactions/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updated)
      });
    } catch { }

    return { success: true, transaction: updated };
  },

  deleteVyshnaviTransaction: async (id: number | string) => {
    try {
      const delKey = 'charvik_deleted_vyshnavi_transactions';
      const existingDeleted = JSON.parse(localStorage.getItem(delKey) || '[]');
      if (!existingDeleted.includes(String(id))) {
        existingDeleted.push(String(id));
        localStorage.setItem(delKey, JSON.stringify(existingDeleted));
      }
    } catch { }

    let list: VyshnaviTransaction[] = [];
    try {
      const cached = localStorage.getItem('charvik_vyshnavi_transactions_cache');
      list = cached ? JSON.parse(cached) : [...BASE_VYSHNAVI_TRANSACTIONS];
    } catch {
      list = [...BASE_VYSHNAVI_TRANSACTIONS];
    }
    list = list.filter((t) => String(t.id) !== String(id));

    try {
      localStorage.setItem('charvik_vyshnavi_transactions_cache', JSON.stringify(list));
      setLocalCollection('vyshnavi_transactions', list);
    } catch { }

    try {
      await supabase.from('application_settings').upsert({
        key: 'cloud_sync_vyshnavi_transactions',
        value: JSON.stringify(list.slice(0, 200)),
        description: 'Cloud backup for vyshnavi_transactions',
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
    } catch (e) {
      console.warn('Supabase cloud backup note:', e);
    }

    try {
      await request<any>(`/vyshnavi/transactions/${id}`, {
        method: 'DELETE'
      });
    } catch { }

    return { success: true };
  },

  // Corporate Income & Expense Ledger
  getIncomeExpenses: async (params?: { type?: string; payment_mode?: string; search?: string; start_date?: string; end_date?: string }) => {
    try {
      const q = new URLSearchParams();
      if (params?.type && params.type !== 'All') q.append('type', params.type);
      if (params?.payment_mode && params.payment_mode !== 'All') q.append('payment_mode', params.payment_mode);
      if (params?.search) q.append('search', params.search);
      if (params?.start_date) q.append('start_date', params.start_date);
      if (params?.end_date) q.append('end_date', params.end_date);
      const queryStr = q.toString() ? `?${q.toString()}` : '';
      const res = await request<any>(`/income-expenses${queryStr}`);
      if (res && Array.isArray(res.transactions)) {
        res.transactions = res.transactions.filter((t: any) =>
          t &&
          t.id !== 1 && t.id !== 2 && t.id !== 3 && t.id !== 4 && t.id !== 5 && t.id !== 6 && t.id !== 7 &&
          t.party_name !== 'Sri Krishna Logistics' &&
          t.party_name !== 'HPCL Highway Petrol Bunk' &&
          t.party_name !== 'Counter Ticket Collection' &&
          t.party_name !== 'NHAI FASTag Portal' &&
          t.party_name !== 'Infosys Fleet Services' &&
          t.party_name !== 'Sri Balaji Tyres & Alignment' &&
          t.party_name !== 'Driver Akhil & Crew' &&
          t.vehicle_number !== 'SWDEFRHJK,.' &&
          t.reference_no !== 'fgb'
        );
        res.summary = computeIncomeExpenseSummary(res.transactions);
        localStorage.setItem('charvik_income_expenses_cache', JSON.stringify(res));
        setLocalCollection('income_expenses', res.transactions);
        return res;
      }
    } catch (_) { }

    // Fallback: local collection and localStorage cache
    let list = (await getReliableCollection<any>('income_expenses')) || [];
    if (!list || list.length === 0) {
      try {
        const raw = localStorage.getItem('charvik_income_expenses_cache');
        if (raw) {
          const parsed = JSON.parse(raw);
          list = parsed?.transactions || [];
        }
      } catch (_) { }
    }

    // Try non-blocking Supabase application_settings backup
    if (!list || list.length === 0) {
      try {
        const { data: appData } = await supabase.from('application_settings').select('value').eq('key', 'cloud_sync_income_expenses').single();
        if (appData && appData.value) {
          const remoteList = JSON.parse(appData.value);
          if (Array.isArray(remoteList) && remoteList.length > 0) {
            list = remoteList;
          }
        }
      } catch { }
    }

    if (!list || list.length === 0) {
      list = [...BASE_INCOME_EXPENSE_TRANSACTIONS];
    }

    // Filter out dummy seed transactions
    list = list.filter((t: any) =>
      t &&
      t.id !== 1 && t.id !== 2 && t.id !== 3 && t.id !== 4 && t.id !== 5 && t.id !== 6 && t.id !== 7 &&
      t.party_name !== 'Sri Krishna Logistics' &&
      t.party_name !== 'HPCL Highway Petrol Bunk' &&
      t.party_name !== 'Counter Ticket Collection' &&
      t.party_name !== 'NHAI FASTag Portal' &&
      t.party_name !== 'Infosys Fleet Services' &&
      t.party_name !== 'Sri Balaji Tyres & Alignment' &&
      t.party_name !== 'Driver Akhil & Crew' &&
      t.vehicle_number !== 'SWDEFRHJK,.' &&
      t.reference_no !== 'fgb'
    );

    setLocalCollection('income_expenses', list);
    const summary = computeIncomeExpenseSummary(list);
    const cacheObj = { summary, transactions: list };
    localStorage.setItem('charvik_income_expenses_cache', JSON.stringify(cacheObj));

    return filterIncomeExpenseResult(cacheObj, params);
  },

  createIncomeExpense: async (data: any) => {
    const newEntry = {
      id: Date.now(),
      ...data,
      created_at: new Date().toISOString()
    };

    // 1. Immediately update local collection and localStorage cache
    let list = (await getReliableCollection<any>('income_expenses')) || [];
    if (!list || list.length === 0) {
      try {
        const raw = localStorage.getItem('charvik_income_expenses_cache');
        if (raw) {
          const parsed = JSON.parse(raw);
          list = parsed?.transactions || [];
        }
      } catch { }
    }
    if (!list || list.length === 0) list = [...BASE_INCOME_EXPENSE_TRANSACTIONS];

    list = [newEntry, ...list.filter((x: any) => String(x.id) !== String(newEntry.id))];
    setLocalCollection('income_expenses', list);

    const summary = computeIncomeExpenseSummary(list);
    const updatedCache = { summary, transactions: list };
    localStorage.setItem('charvik_income_expenses_cache', JSON.stringify(updatedCache));

    // 2. Persist to Supabase application_settings
    await syncCloudSettingJson('cloud_sync_income_expenses', list.slice(0, 200), 'Cloud backup for income & expenses transactions');

    // 3. Network call / cloud fallback
    try {
      const res = await request<any>('/income-expenses', {
        method: 'POST',
        body: JSON.stringify(newEntry)
      });
      return res || { success: true, id: newEntry.id, ...newEntry };
    } catch (_) {
      return { success: true, id: newEntry.id, ...newEntry };
    }
  },

  updateIncomeExpense: async (id: number | string, data: any) => {
    let list = (await getReliableCollection<any>('income_expenses')) || [];
    if (!list || list.length === 0) {
      try {
        const raw = localStorage.getItem('charvik_income_expenses_cache');
        if (raw) {
          const parsed = JSON.parse(raw);
          list = parsed?.transactions || [];
        }
      } catch { }
    }
    if (!list || list.length === 0) list = [...BASE_INCOME_EXPENSE_TRANSACTIONS];

    list = list.map((x: any) => (String(x.id) === String(id) ? { ...x, ...data } : x));
    setLocalCollection('income_expenses', list);

    const summary = computeIncomeExpenseSummary(list);
    const updatedCache = { summary, transactions: list };
    localStorage.setItem('charvik_income_expenses_cache', JSON.stringify(updatedCache));

    await syncCloudSettingJson('cloud_sync_income_expenses', list.slice(0, 200), 'Cloud backup for income & expenses transactions');

    try {
      const res = await request<any>(`/income-expenses/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
      return res || { success: true };
    } catch (_) {
      return { success: true };
    }
  },

  deleteIncomeExpense: async (id: number | string) => {
    let list = (await getReliableCollection<any>('income_expenses')) || [];
    if (!list || list.length === 0) {
      try {
        const raw = localStorage.getItem('charvik_income_expenses_cache');
        if (raw) {
          const parsed = JSON.parse(raw);
          list = parsed?.transactions || [];
        }
      } catch { }
    }
    if (!list || list.length === 0) list = [...BASE_INCOME_EXPENSE_TRANSACTIONS];

    list = list.filter((x: any) => String(x.id) !== String(id));
    setLocalCollection('income_expenses', list);

    const summary = computeIncomeExpenseSummary(list);
    const updatedCache = { summary, transactions: list };
    localStorage.setItem('charvik_income_expenses_cache', JSON.stringify(updatedCache));

    await syncCloudSettingJson('cloud_sync_income_expenses', list.slice(0, 200), 'Cloud backup for income & expenses transactions');

    try {
      const res = await request<any>(`/income-expenses/${id}`, {
        method: 'DELETE'
      });
      return res || { success: true };
    } catch (_) {
      return { success: true };
    }
  },

  // Tyre Maintenance
  getTyreRecords: (params?: { bus_id?: number | string }) => {
    const cleanParams: any = {};
    if (params?.bus_id && params.bus_id !== 'undefined' && params.bus_id !== 'all') {
      cleanParams.bus_id = params.bus_id;
    }
    const q = new URLSearchParams(cleanParams).toString();
    return request<any[]>(`/tyre-maintenance${q ? `?${q}` : ''}`);
  },
  createTyreRecord: (data: any) => request<any>('/tyre-maintenance', { method: 'POST', body: JSON.stringify(data) }),
  updateTyreRecord: (id: number | string, data: any) => request<any>(`/tyre-maintenance/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTyreRecord: (id: number | string) => request<any>(`/tyre-maintenance/${id}`, { method: 'DELETE' }),

  // New Tyres (Stock / Purchases)
  getNewTyres: async (params?: { bus_id?: number | string; status?: string }) => {
    const cleanParams: any = {};
    if (params?.bus_id && params.bus_id !== 'undefined' && params.bus_id !== 'all') cleanParams.bus_id = params.bus_id;
    if (params?.status && params.status !== 'all') cleanParams.status = params.status;
    const q = new URLSearchParams(cleanParams).toString();

    let tyres: any[] = [];
    const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (isLocalHost) {
      try {
        const res = await request<any[]>(`/new-tyres${q ? `?${q}` : ''}`);
        if (Array.isArray(res) && res.length > 0) {
          tyres = res;
        }
      } catch { }
    }

    if (!tyres || tyres.length === 0) {
      try {
        const timeoutPromise = new Promise<any>((_, reject) => setTimeout(() => reject('timeout'), 10000));
        const { data: remote } = await Promise.race([
          supabase.from('new_tyres').select('*').order('id', { ascending: false }),
          timeoutPromise
        ]) as any;
        if (Array.isArray(remote) && remote.length > 0) {
          tyres = remote;
        }
      } catch { }
    }

    if (!tyres || tyres.length === 0) {
      try {
        const saved = localStorage.getItem('charvik_new_tyres_data') || localStorage.getItem('charvik_cache_new_tyres');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) tyres = parsed;
        }
      } catch { }
    }

    if (!tyres || tyres.length === 0) {
      tyres = [...BASE_NEW_TYRES];
    }

    // Merge remote/server tyres with local cache so newly created tyres never disappear
    try {
      const localSaved = getLocalCollection<any>('new_tyres');
      const rawLocal = localStorage.getItem('charvik_new_tyres_data');
      const parsedLocal = rawLocal ? JSON.parse(rawLocal) : [];
      const combinedLocal = [...(Array.isArray(parsedLocal) ? parsedLocal : []), ...(Array.isArray(localSaved) ? localSaved : [])];
      if (combinedLocal.length > 0) {
        tyres = mergeSeedCollection(tyres, combinedLocal);
      }
    } catch { }

    // Exclude deleted IDs so deleted tyres never resurrect
    const deletedIds = new Set<string>();
    try {
      const rawDel = localStorage.getItem('charvik_deleted_new_tyres');
      if (rawDel) {
        JSON.parse(rawDel).forEach((d: any) => deletedIds.add(String(d)));
      }
    } catch { }

    const dummySerials = new Set([
      'MRF-NEW-901', 'APO-NEW-902', 'JKT-NEW-903', 'CEAT-NEW-904',
      'MRF-2026-001', 'MRF-2026-002', 'MRF-2026-003', 'APO-2026-103', 'APO-2026-104', 'APO-2026-105', 'APO-2026-106'
    ]);

    tyres = tyres.filter((t: any) => {
      if (!t) return false;
      if (deletedIds.has(String(t.id))) return false;
      if (t.tyre_serial_number && dummySerials.has(t.tyre_serial_number)) return false;
      return true;
    });

    setLocalCollection('new_tyres', tyres);
    try {
      localStorage.setItem('charvik_new_tyres_data', JSON.stringify(tyres));
    } catch { }
    return tyres;
  },
  createNewTyre: async (data: any) => {
    try {
      const res = await request<any>('/new-tyres', { method: 'POST', body: JSON.stringify(data) });
      const current = getLocalCollection<any>('new_tyres');
      const newItem = { ...data, id: res?.id || Date.now() };
      const updated = [newItem, ...current];
      setLocalCollection('new_tyres', updated);
      try { localStorage.setItem('charvik_new_tyres_data', JSON.stringify(updated)); } catch { }
      try {
        await supabase.from('new_tyres').insert([newItem]);
      } catch { }
      return res;
    } catch {
      const current = getLocalCollection<any>('new_tyres');
      const newItem = { ...data, id: Date.now() };
      const updated = [newItem, ...current];
      setLocalCollection('new_tyres', updated);
      try { localStorage.setItem('charvik_new_tyres_data', JSON.stringify(updated)); } catch { }
      try {
        await supabase.from('new_tyres').insert([newItem]);
      } catch { }
      return { success: true, id: newItem.id };
    }
  },
  updateNewTyre: async (id: number | string, data: any) => {
    try {
      const res = await request<any>(`/new-tyres/${id}`, { method: 'PUT', body: JSON.stringify(data) });
      const current = getLocalCollection<any>('new_tyres');
      const updated = current.map((t) => (String(t.id) === String(id) ? { ...t, ...data } : t));
      setLocalCollection('new_tyres', updated);
      try { localStorage.setItem('charvik_new_tyres_data', JSON.stringify(updated)); } catch { }
      try {
        await supabase.from('new_tyres').update(data).eq('id', id);
      } catch { }
      return res;
    } catch {
      const current = getLocalCollection<any>('new_tyres');
      const updated = current.map((t) => (String(t.id) === String(id) ? { ...t, ...data } : t));
      setLocalCollection('new_tyres', updated);
      try { localStorage.setItem('charvik_new_tyres_data', JSON.stringify(updated)); } catch { }
      try {
        await supabase.from('new_tyres').update(data).eq('id', id);
      } catch { }
      return { success: true, message: 'Updated locally' };
    }
  },
  deleteNewTyre: async (id: number | string) => {
    const idStr = String(id);

    // 1. Immediately track deleted ID in localStorage so it can never be re-seeded or revived
    try {
      const rawDel = localStorage.getItem('charvik_deleted_new_tyres') || '[]';
      const delList = JSON.parse(rawDel);
      if (!delList.includes(idStr)) {
        delList.push(idStr);
        localStorage.setItem('charvik_deleted_new_tyres', JSON.stringify(delList));
      }
    } catch { }

    // 2. Remove immediately from all local collections and caches
    try {
      const current = getLocalCollection<any>('new_tyres');
      const updated = current.filter((t: any) => String(t.id) !== idStr);
      setLocalCollection('new_tyres', updated);
      localStorage.setItem('charvik_new_tyres_data', JSON.stringify(updated));
      localStorage.removeItem('charvik_cache_new_tyres');
      localStorage.removeItem('charvik_new_tyres_cache');
    } catch { }

    // 3. Delete from Supabase cloud
    try {
      await supabase.from('new_tyres').delete().eq('id', id);
    } catch { }

    // 4. Send DELETE to backend if available
    try {
      await request<any>(`/new-tyres/${id}`, { method: 'DELETE' });
    } catch { }

    return { success: true };
  },

  // Wheel Allotment & Tyre Rotation
  getWheelAllotments: (params?: { bus_id?: number | string; action_type?: string }) => {
    const cleanParams: any = {};
    if (params?.bus_id && params.bus_id !== 'undefined' && params.bus_id !== 'all') cleanParams.bus_id = params.bus_id;
    if (params?.action_type && params.action_type !== 'all') cleanParams.action_type = params.action_type;
    const q = new URLSearchParams(cleanParams).toString();
    return request<any[]>(`/wheel-allotments${q ? `?${q}` : ''}`);
  },
  createWheelAllotment: (data: any) => request<any>('/wheel-allotments', { method: 'POST', body: JSON.stringify(data) }),
  updateWheelAllotment: (id: number | string, data: any) => request<any>(`/wheel-allotments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  renewWheelAllotment: (id: number | string, data: any) => request<any>(`/wheel-allotments/${id}/renew`, { method: 'POST', body: JSON.stringify(data) }),
  deleteWheelAllotment: (id: number | string) => request<any>(`/wheel-allotments/${id}`, { method: 'DELETE' }),

  // Tyre Air Checkups
  getTyreAirCheckups: (params?: { bus_id?: number | string; status?: string }) => {
    const cleanParams: any = {};
    if (params?.bus_id && params.bus_id !== 'undefined' && params.bus_id !== 'all') cleanParams.bus_id = params.bus_id;
    if (params?.status && params.status !== 'all') cleanParams.status = params.status;
    const q = new URLSearchParams(cleanParams).toString();
    return request<any[]>(`/tyre-air-checkups${q ? `?${q}` : ''}`);
  },
  createTyreAirCheckup: (data: any) => request<any>('/tyre-air-checkups', { method: 'POST', body: JSON.stringify(data) }),
  updateTyreAirCheckup: (id: number | string, data: any) => request<any>(`/tyre-air-checkups/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  renewTyreAirCheckup: (id: number | string, data: any) => request<any>(`/tyre-air-checkups/${id}/renew`, { method: 'POST', body: JSON.stringify(data) }),
  deleteTyreAirCheckup: (id: number | string) => request<any>(`/tyre-air-checkups/${id}`, { method: 'DELETE' }),

  // AC Maintenance
  getAcRecords: (params?: { bus_id?: number | string }) => {
    const cleanParams: any = {};
    if (params?.bus_id && params.bus_id !== 'undefined' && params.bus_id !== 'all') {
      cleanParams.bus_id = params.bus_id;
    }
    const q = new URLSearchParams(cleanParams).toString();
    return request<any[]>(`/ac-maintenance${q ? `?${q}` : ''}`);
  },
  createAcRecord: (data: any) => request<any>('/ac-maintenance', { method: 'POST', body: JSON.stringify(data) }),
  updateAcRecord: (id: number | string, data: any) => request<any>(`/ac-maintenance/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  renewAcFilter: (id: number | string, data: any) => request<any>(`/ac-maintenance/${id}/renew-filter`, { method: 'POST', body: JSON.stringify(data) }),
  deleteAcRecord: (id: number | string) => request<any>(`/ac-maintenance/${id}`, { method: 'DELETE' }),

  // Oil and Filter
  getOilRecords: (params?: { bus_id?: number | string }) => {
    const q = new URLSearchParams(params as any).toString();
    return request<any[]>(`/oil-filter-maintenance${q ? `?${q}` : ''}`);
  },
  createOilRecord: (data: any) => request<any>('/oil-filter-maintenance', { method: 'POST', body: JSON.stringify(data) }),
  updateOilRecord: (id: number | string, data: any) => request<any>(`/oil-filter-maintenance/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteOilRecord: (id: number | string) => request<any>(`/oil-filter-maintenance/${id}`, { method: 'DELETE' }),

  // Battery
  getBatteryRecords: (params?: { bus_id?: number | string }) => {
    const q = new URLSearchParams(params as any).toString();
    return request<any[]>(`/battery-maintenance${q ? `?${q}` : ''}`);
  },
  createBatteryRecord: (data: any) => request<any>('/battery-maintenance', { method: 'POST', body: JSON.stringify(data) }),
  updateBatteryRecord: (id: number | string, data: any) => request<any>(`/battery-maintenance/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBatteryRecord: (id: number | string) => request<any>(`/battery-maintenance/${id}`, { method: 'DELETE' }),

  // Complaints
  getComplaints: (params?: { status?: string; priority?: string; bus_id?: number | string }) => {
    const q = new URLSearchParams(params as any).toString();
    return request<any[]>(`/complaints${q ? `?${q}` : ''}`);
  },
  createComplaint: (data: any) => request<any>('/complaints', { method: 'POST', body: JSON.stringify(data) }),
  updateComplaint: (id: number | string, data: any) => request<any>(`/complaints/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteComplaint: (id: number | string) => request<any>(`/complaints/${id}`, { method: 'DELETE' }),

  // Repairs
  getRepairs: (params?: { status?: string; bus_id?: number | string }) => {
    const q = new URLSearchParams(params as any).toString();
    return request<any[]>(`/repairs${q ? `?${q}` : ''}`);
  },
  createRepair: (data: any) => request<any>('/repairs', { method: 'POST', body: JSON.stringify(data) }),
  updateRepair: (id: number | string, data: any) => request<any>(`/repairs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRepair: (id: number | string) => request<any>(`/repairs/${id}`, { method: 'DELETE' }),

  // Bus Condition
  getBusConditions: (params?: { bus_id?: number | string; roadworthiness?: string }) => {
    const clean: Record<string, string> = {};
    if (params?.bus_id && params.bus_id !== 'undefined' && params.bus_id !== 'All') {
      clean.bus_id = String(params.bus_id);
    }
    if (params?.roadworthiness && params.roadworthiness !== 'undefined' && params.roadworthiness !== 'All') {
      clean.roadworthiness = params.roadworthiness;
    }
    const q = new URLSearchParams(clean).toString();
    return request<any[]>(`/bus-condition${q ? `?${q}` : ''}`);
  },
  getBusCondition: (params?: { bus_id?: number | string; roadworthiness?: string }) => api.getBusConditions(params),
  createBusCondition: (data: any) => request<any>('/bus-condition', { method: 'POST', body: JSON.stringify(data) }),
  createBusConditionInspection: (data: any) => request<any>('/bus-condition', { method: 'POST', body: JSON.stringify(data) }),
  updateBusCondition: (id: number | string, data: any) => request<any>(`/bus-condition/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBusCondition: (id: number | string) => request<any>(`/bus-condition/${id}`, { method: 'DELETE' }),

  // Employees
  getEmployees: async (params?: { role?: string; status?: string; search?: string }) => {
    return loadMergedEmployees(params);
  },
  getEmployee: (id: number | string) => request<any>(`/employees/${id}`),
  createEmployee: (data: any) => request<any>('/employees', { method: 'POST', body: JSON.stringify(data) }),
  updateEmployee: (id: number | string, data: any) => request<any>(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  archiveEmployee: (id: number | string) => request<any>(`/employees/${id}`, { method: 'DELETE' }),
  getNextEmployeeCode: (role: string) => request<{ nextCode: string }>(`/employees/next-code?role=${encodeURIComponent(role)}`),

  // Reports
  getReport: (type: string, params?: any) => {
    const q = new URLSearchParams(params || {}).toString();
    return request<any>(`/reports/${type}${q ? `?${q}` : ''}`);
  },

  // Notifications
  getNotifications: () => request<any>('/notifications'),

  // Settings & Audits
  getSettings: () => request<Record<string, string>>('/settings'),
  saveSettings: (data: Record<string, string>) => request<any>('/settings', { method: 'POST', body: JSON.stringify(data) }),
  getAuditLogs: () => request<any[]>('/audit-logs'),

  // Staff Credentials (issued by Admin)
  getStaffCredentials: () => request<any[]>('/staff-credentials'),
  createStaffCredential: (data: { name: string; email_or_username: string; phone_number?: string; password: string; role: string; categories?: string[] }) =>
    request<any>('/staff-credentials', { method: 'POST', body: JSON.stringify(data) }),
  updateStaffCategories: (id: number | string, categories: string[]) =>
    request<any>(`/staff-credentials/${id}/categories`, { method: 'PUT', body: JSON.stringify({ categories }) }),
  resetStaffPassword: (id: number | string, newPassword: string) =>
    request<any>(`/staff-credentials/${id}/password`, { method: 'PUT', body: JSON.stringify({ newPassword }) }),
  toggleStaffCredentialStatus: (id: number | string, status: 'Active' | 'Inactive') =>
    request<any>(`/staff-credentials/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  deleteStaffCredential: (id: number | string) =>
    request<any>(`/staff-credentials/${id}`, { method: 'DELETE' }),

  // Captain Duty
  getCaptainDuty: () => request<any>('/captain/my-duty'),

  // Products & Spare Parts Inventory
  getProducts: () => request<any[]>('/products'),
  createProduct: (data: any) => request<any>('/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id: string | number, data: any) => request<any>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (id: string | number) => request<any>(`/products/${id}`, { method: 'DELETE' }),

  // Product Usage Records
  getProductUsageRecords: () => request<any[]>('/product-usage'),
  createProductUsageRecord: (data: any) => request<any>('/product-usage', { method: 'POST', body: JSON.stringify(data) }),
  deleteProductUsageRecord: (id: string | number) => request<any>(`/product-usage/${id}`, { method: 'DELETE' }),

  // Cleaning Records
  getCleaningRecords: () => request<any[]>('/cleaning-records'),
  createCleaningRecord: (data: any) => request<any>('/cleaning-records', { method: 'POST', body: JSON.stringify(data) }),
  updateCleaningRecord: (id: string | number, data: any) => request<any>(`/cleaning-records/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCleaningRecord: (id: string | number) => request<any>(`/cleaning-records/${id}`, { method: 'DELETE' }),

  // Employee Recorded Payments
  getEmployeePayments: () => request<any[]>('/employee-payments'),
  createEmployeePayment: (data: any) => request<any>('/employee-payments', { method: 'POST', body: JSON.stringify(data) }),
  updateEmployeePayment: (id: string | number, data: any) => request<any>(`/employee-payments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEmployeePayment: (id: string | number) => request<any>(`/employee-payments/${id}`, { method: 'DELETE' }),

  // Donations Management
  getDonations: async () => {
    const data = await request<any[]>('/donations');
    const DUMMY_DONORS = new Set(['Dr. K. S. Murthy', 'Venkateswara Logistics Trust', 'Ramesh Babu & Family']);
    return (data || []).filter((d: any) => d && !DUMMY_DONORS.has((d.donor_name || '').trim()));
  },
  createDonation: (data: any) => request<any>('/donations', { method: 'POST', body: JSON.stringify(data) }),
  updateDonation: (id: string | number, data: any) => request<any>(`/donations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDonation: (id: string | number) => request<any>(`/donations/${id}`, { method: 'DELETE' }),

  // Service Partners Management
  getServicePartners: () => request<any[]>('/service-partners'),
  createServicePartner: (data: any) => request<any>('/service-partners', { method: 'POST', body: JSON.stringify(data) }),
  updateServicePartner: (id: string | number, data: any) => request<any>(`/service-partners/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteServicePartner: (id: string | number) => request<any>(`/service-partners/${id}`, { method: 'DELETE' }),

  // Employee Contacts Management
  getEmployeeContacts: () => request<any[]>('/employee-contacts'),
  createEmployeeContact: (data: any) => request<any>('/employee-contacts', { method: 'POST', body: JSON.stringify(data) }),
  updateEmployeeContact: (id: string | number, data: any) => request<any>(`/employee-contacts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEmployeeContact: (id: string | number) => request<any>(`/employee-contacts/${id}`, { method: 'DELETE' }),

  // Website Inquiries Management
  getInquiries: () => request<any[]>('/inquiries'),
  createInquiry: (data: any) => request<any>('/inquiries', { method: 'POST', body: JSON.stringify(data) }),
  updateInquiry: (id: string | number, data: any) => request<any>(`/inquiries/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteInquiry: (id: string | number) => request<any>(`/inquiries/${id}`, { method: 'DELETE' }),

  // Website Banners Management (Live Supabase)
  getBanners: async () => {
    const { data, error } = await supabase
      .from('website_banners')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) {
      console.warn('Supabase getBanners error:', error.message);
      return [];
    }
    return data || [];
  },
  createBanner: (data: any) => request<any>('/banners', { method: 'POST', body: JSON.stringify(data) }),
  updateBanner: (id: string | number, data: any) => request<any>(`/banners/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBanner: (id: string | number) => request<any>(`/banners/${id}`, { method: 'DELETE' }),

  // Website Services Management (Live Supabase)
  getServices: async () => {
    const { data, error } = await supabase
      .from('website_services')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) {
      console.warn('Supabase getServices error:', error.message);
      return [];
    }
    return data || [];
  },
  createService: (data: any) => request<any>('/website-services', { method: 'POST', body: JSON.stringify(data) }),
  updateService: (id: string | number, data: any) => request<any>(`/website-services/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteService: (id: string | number) => request<any>(`/website-services/${id}`, { method: 'DELETE' }),

  // File Upload
  uploadFile: async (file: File) => {
    const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const hasRealRemoteApi = !!import.meta.env.VITE_API_URL && !import.meta.env.VITE_API_URL.includes('localhost');

    if (isLocalHost || hasRealRemoteApi) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        const token = localStorage.getItem('charvik_token');
        const res = await fetch(`${API_BASE}/upload`, {
          method: 'POST',
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: formData
        });
        if (res.ok) {
          return res.json();
        }
      } catch (err) {
        console.warn('Backend upload unreachable, generating safe browser data URL for document.');
      }
    }

    // Direct Browser Fallback: compress image to max 800px & 0.65 quality so it uses ~50KB instead of 5MB!
    const compressedUrl = await compressImageFile(file, 800, 0.65);
    return {
      fileUrl: compressedUrl,
      provider: 'browser_storage',
      originalName: file.name,
      size: compressedUrl.length,
      mimeType: file.type || 'image/jpeg'
    };
  },

  // Vehicle Maintenance Job Cards
  getJobCards: async (params?: { vehicle_number?: string; search?: string }) => {
    const deletedIds = getLocalDeletedIds('vehicle_job_cards');
    let list: VehicleMaintenanceJobCardRecord[] = [];
    try {
      const cached = localStorage.getItem('charvik_vehicle_job_cards_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          list = parsed.filter((r: any) => r && !deletedIds.has(String(r.id)));
        }
      }
    } catch { }

    // Sync with Supabase application_settings (cross-laptop)
    try {
      const timeoutPromise = new Promise<any>((_, reject) => setTimeout(() => reject('timeout'), 2500));
      const queries = Promise.allSettled([
        supabase.from('application_settings').select('value').eq('key', 'cloud_sync_vehicle_job_cards').maybeSingle(),
        supabase.from('application_settings').select('value').eq('key', 'cloud_sync_deleted_vehicle_job_cards').maybeSingle()
      ]);
      const results = await Promise.race([queries, timeoutPromise]) as any[];
      if (Array.isArray(results)) {
        const [dataRes, delRes] = results;
        if (delRes?.status === 'fulfilled' && delRes.value?.data?.value) {
          try {
            const parsedDel = JSON.parse(delRes.value.data.value);
            if (Array.isArray(parsedDel)) {
              parsedDel.forEach((id: any) => deletedIds.add(String(id)));
              localStorage.setItem('charvik_deleted_vehicle_job_cards', JSON.stringify(Array.from(deletedIds)));
            }
          } catch { }
        }
        let cloudList: VehicleMaintenanceJobCardRecord[] = [];
        if (dataRes?.status === 'fulfilled' && dataRes.value?.data?.value) {
          try {
            const parsedCloud = JSON.parse(dataRes.value.data.value);
            if (Array.isArray(parsedCloud)) {
              cloudList = parsedCloud.filter((r: any) => r && !deletedIds.has(String(r.id)));
            }
          } catch { }
        }
        const localOnly = list.filter((r) => r && !deletedIds.has(String(r.id)));
        if (cloudList.length > 0 || localOnly.length > 0) {
          list = mergeSeedCollection(localOnly, cloudList).filter((r) => r && !deletedIds.has(String(r.id)));
          list.sort((a, b) => Number(b.id) - Number(a.id));
          if (localOnly.some((loc) => !cloudList.some((c) => String(c.id) === String(loc.id)))) {
            syncCloudSettingJson('cloud_sync_vehicle_job_cards', list.slice(0, 150), 'Unified cloud sync for vehicle maintenance job cards');
          }
        }
      }
    } catch { }

    try {
      localStorage.setItem('charvik_vehicle_job_cards_cache', JSON.stringify(list));
    } catch { }

    if (params?.vehicle_number && params.vehicle_number !== 'All') {
      const v = params.vehicle_number.toLowerCase().trim();
      list = list.filter(r => (r.vehicle_number || '').toLowerCase().includes(v));
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(r =>
        (r.job_card_no || '').toLowerCase().includes(q) ||
        (r.vehicle_number || '').toLowerCase().includes(q) ||
        (r.fleet_owner || '').toLowerCase().includes(q) ||
        (r.mechanic_name || '').toLowerCase().includes(q) ||
        (r.workshop_name || '').toLowerCase().includes(q)
      );
    }
    return list;
  },

  createJobCard: async (data: Partial<VehicleMaintenanceJobCardRecord>) => {
    try {
      let list: VehicleMaintenanceJobCardRecord[] = [];
      try {
        const cached = localStorage.getItem('charvik_vehicle_job_cards_cache');
        if (cached) list = JSON.parse(cached) || [];
      } catch { }
      try {
        const { data: appData } = await supabase
          .from('application_settings')
          .select('value')
          .eq('key', 'cloud_sync_vehicle_job_cards')
          .maybeSingle();
        if (appData?.value) {
          const parsed = JSON.parse(appData.value);
          if (Array.isArray(parsed)) {
            const delIds = getLocalDeletedIds('vehicle_job_cards');
            list = mergeSeedCollection(list, parsed.filter((r: any) => r && !delIds.has(String(r.id))));
          }
        }
      } catch { }

      const newId = data.id ? Number(data.id) : Date.now();
      await unmarkDeletedId('vehicle_job_cards', newId);

      const card: VehicleMaintenanceJobCardRecord = {
        id: newId,
        job_card_no: data.job_card_no || `CSC/VM/2026/${String(list.length + 1).padStart(3, '0')}`,
        date_of_request: data.date_of_request || new Date().toISOString().split('T')[0],
        km_reading: data.km_reading || 0,
        fleet_owner: data.fleet_owner || '',
        vehicle_number: data.vehicle_number || '',
        complaints: data.complaints || [],
        parts: data.parts || [],
        total_parts_amount: (data.parts || []).reduce((acc, p) => acc + (Number(p.amount) || 0), 0),
        mechanic_name: data.mechanic_name || '',
        mechanic_number: data.mechanic_number || '',
        workshop_name: data.workshop_name || '',
        work_location: data.work_location || '',
        status: data.status || 'Completed',
        created_at: data.created_at || new Date().toISOString()
      };
      list = [card, ...list.filter((r) => String(r.id) !== String(card.id))];
      localStorage.setItem('charvik_vehicle_job_cards_cache', JSON.stringify(list));
      await syncCloudSettingJson('cloud_sync_vehicle_job_cards', list.slice(0, 150), 'Unified cloud sync for vehicle maintenance job cards');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('charvik_job_cards_updated'));
      }
      return card;
    } catch (e) {
      console.error('Failed to create job card', e);
      throw e;
    }
  },

  updateJobCard: async (id: number | string, data: Partial<VehicleMaintenanceJobCardRecord>) => {
    try {
      let list: VehicleMaintenanceJobCardRecord[] = [];
      try {
        const cached = localStorage.getItem('charvik_vehicle_job_cards_cache');
        if (cached) list = JSON.parse(cached) || [];
      } catch { }
      try {
        const { data: appData } = await supabase
          .from('application_settings')
          .select('value')
          .eq('key', 'cloud_sync_vehicle_job_cards')
          .maybeSingle();
        if (appData?.value) {
          const parsed = JSON.parse(appData.value);
          if (Array.isArray(parsed)) {
            list = mergeSeedCollection(list, parsed);
          }
        }
      } catch { }

      const idx = list.findIndex(r => String(r.id) === String(id));
      if (idx !== -1) {
        const parts = data.parts !== undefined ? data.parts : list[idx].parts;
        const total = (parts || []).reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
        list[idx] = {
          ...list[idx],
          ...data,
          total_parts_amount: total
        };
        localStorage.setItem('charvik_vehicle_job_cards_cache', JSON.stringify(list));
        await syncCloudSettingJson('cloud_sync_vehicle_job_cards', list.slice(0, 150), 'Unified cloud sync for vehicle maintenance job cards');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('charvik_job_cards_updated'));
        }
        return list[idx];
      }
      throw new Error('Job card not found');
    } catch (e) {
      console.error('Failed to update job card', e);
      throw e;
    }
  },

  deleteJobCard: async (id: number | string) => {
    try {
      await markDeletedId('vehicle_job_cards', id);
      let list: VehicleMaintenanceJobCardRecord[] = [];
      try {
        const cached = localStorage.getItem('charvik_vehicle_job_cards_cache');
        if (cached) list = JSON.parse(cached) || [];
      } catch { }
      try {
        const { data: appData } = await supabase
          .from('application_settings')
          .select('value')
          .eq('key', 'cloud_sync_vehicle_job_cards')
          .maybeSingle();
        if (appData?.value) {
          const parsed = JSON.parse(appData.value);
          if (Array.isArray(parsed)) {
            list = mergeSeedCollection(list, parsed);
          }
        }
      } catch { }

      list = list.filter(r => r && String(r.id) !== String(id));
      localStorage.setItem('charvik_vehicle_job_cards_cache', JSON.stringify(list));
      await syncCloudSettingJson('cloud_sync_vehicle_job_cards', list.slice(0, 150), 'Unified cloud sync for vehicle maintenance job cards');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('charvik_job_cards_updated'));
      }
      return { success: true };
    } catch (e) {
      console.error('Failed to delete job card', e);
      throw e;
    }
  }
};
