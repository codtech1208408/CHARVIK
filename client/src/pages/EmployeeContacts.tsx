import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Plus,
  Search,
  MapPin,
  Phone,
  Edit,
  Trash2,
  FileSpreadsheet,
  Printer,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { useToast } from '../components/common/Toast';
import { printSheet } from '../utils/printSheet';
import { exportTableToExcel } from '../utils/exportToExcel';
import { api } from '../services/api';

export interface EmployeeContact {
  id: string;
  name: string;
  mobile: string;
  alternateMobile?: string;
  category: 'Driver' | 'Helper' | 'Captain';
  location: string;
  status: 'Active' | 'Inactive';
  notes?: string;
  createdAt: string;
}

const CATEGORIES: Array<'Driver' | 'Helper' | 'Captain'> = ['Driver', 'Helper', 'Captain'];

export const EmployeeContacts: React.FC = () => {
  const { success, error } = useToast();

  const [contacts, setContacts] = useState<EmployeeContact[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [locationFilter, setLocationFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('Active');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<EmployeeContact | null>(null);
  const [formData, setFormData] = useState<Partial<EmployeeContact>>({
    name: '',
    mobile: '',
    alternateMobile: '',
    category: 'Driver',
    location: 'Hyderabad',
    status: 'Active',
    notes: ''
  });

  const loadContacts = async () => {
    try {
      const remote = await api.getEmployeeContacts();
      setContacts(Array.isArray(remote) ? remote : []);
    } catch {
      setContacts([]);
    }
  };

  useEffect(() => {
    loadContacts();
  }, []);

  const uniqueLocations = useMemo(() => {
    const set = new Set<string>();
    contacts.forEach((c) => {
      if (c.location) set.add(c.location.trim());
    });
    return Array.from(set).sort();
  }, [contacts]);

  const filteredContacts = useMemo(() => {
    return contacts.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.mobile || '').toLowerCase().includes(q) ||
        (c.alternateMobile || '').toLowerCase().includes(q) ||
        (c.location || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q) ||
        (c.notes || '').toLowerCase().includes(q);

      if (!matchSearch) return false;
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (locationFilter !== 'All' && (c.location || '').toLowerCase() !== locationFilter.toLowerCase()) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      return true;
    });
  }, [contacts, searchQuery, categoryFilter, locationFilter, statusFilter]);

  const handleOpenAdd = () => {
    setEditingContact(null);
    setFormData({
      name: '',
      mobile: '',
      alternateMobile: '',
      category: 'Driver',
      location: 'Hyderabad',
      status: 'Active',
      notes: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: EmployeeContact) => {
    setEditingContact(c);
    setFormData({ ...c });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      error('Please enter Employee Name');
      return;
    }
    if (!formData.mobile?.trim()) {
      error('Please enter Mobile Number');
      return;
    }

    try {
      if (editingContact) {
        const updated: EmployeeContact = {
          ...editingContact,
          ...formData,
          name: formData.name.trim(),
          mobile: formData.mobile.trim(),
          alternateMobile: formData.alternateMobile?.trim() || '',
          category: (formData.category as any) || 'Driver',
          location: formData.location?.trim() || 'Hyderabad',
          status: (formData.status as any) || 'Active',
          notes: formData.notes?.trim() || ''
        };
        await api.updateEmployeeContact(editingContact.id, updated);
        setContacts((prev) => prev.map((c) => (c.id === editingContact.id ? updated : c)));
        success(`"${updated.name}" updated successfully.`);
      } else {
        const newContact: EmployeeContact = {
          id: `EC-${Date.now()}`,
          name: formData.name.trim(),
          mobile: formData.mobile.trim(),
          alternateMobile: formData.alternateMobile?.trim() || '',
          category: (formData.category as any) || 'Driver',
          location: formData.location?.trim() || 'Hyderabad',
          status: (formData.status as any) || 'Active',
          notes: formData.notes?.trim() || '',
          createdAt: new Date().toISOString()
        };
        const saved = await api.createEmployeeContact(newContact);
        setContacts((prev) => [saved || newContact, ...prev]);
        success(`"${newContact.name}" added to Employee Contacts.`);
      }
      setIsModalOpen(false);
    } catch {
      error('Failed to save employee contact');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove "${name}"?`)) return;
    try {
      await api.deleteEmployeeContact(id);
      setContacts((prev) => prev.filter((c) => c.id !== id));
      success(`"${name}" removed.`);
    } catch {
      error('Failed to delete employee contact');
    }
  };

  const handleExportExcel = () => {
    const headers = ['S.No', 'Employee Name', 'Mobile Number', 'Alternate Mobile', 'Category', 'Location / Area', 'Notes', 'Status'];
    const rows = filteredContacts.map((c, idx) => [
      idx + 1,
      c.name,
      c.mobile,
      c.alternateMobile || '-',
      c.category,
      c.location,
      c.notes || '-',
      c.status
    ]);
    exportTableToExcel({
      title: 'Employee Contacts Directory',
      subtitle: `Total Records: ${filteredContacts.length}`,
      filename: 'Charvik_Employee_Contacts',
      headers,
      rows
    });
  };

  const handlePrint = () => {
    printSheet({
      title: 'Employee Contacts Directory',
      subtitle: `Drivers, Helpers & Captains (${filteredContacts.length} records)`,
      elementId: 'employee-contacts-table-container',
      orientation: 'landscape'
    });
  };

  const getCategoryBadge = (cat: string) => {
    if (cat === 'Driver') return 'bg-blue-100 text-blue-800 border-blue-200';
    if (cat === 'Helper') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    return 'bg-purple-100 text-purple-800 border-purple-200';
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="bg-gradient-to-r from-[#0B2545] via-[#133C6C] to-[#1D4ED8] rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-blue-100 text-xs font-bold uppercase tracking-wider mb-2">
              <Users className="w-3.5 h-3.5" />
              Staff Contact Directory
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Employee Contacts</h1>
            <p className="text-blue-100 text-xs sm:text-sm mt-1">
              Quick contact directory for Drivers, Helpers, and Captains with location &amp; notes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Excel</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs border border-white/25 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Sheet</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-black text-xs shadow-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Employee</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Name, Mobile, Location, Category, Notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <option value="All">Category (All)</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <option value="All">Location (All)</option>
            {uniqueLocations.map((loc) => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="All">All Status</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div id="employee-contacts-table-container" className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#0E52A5] text-white uppercase text-[11px] font-black tracking-wider">
              <tr>
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Employee Name</th>
                <th className="py-3 px-4">Mobile &amp; Alternate</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Location / Area</th>
                <th className="py-3 px-4">Notes</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredContacts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 font-semibold">
                    No employee contacts found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredContacts.map((c, idx) => (
                  <tr key={c.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{c.name}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 font-mono font-bold text-slate-800">
                        <Phone className="w-3.5 h-3.5 text-blue-600" />
                        <span>{c.mobile}</span>
                      </div>
                      {c.alternateMobile && (
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          Alt: {c.alternateMobile}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getCategoryBadge(c.category)}`}>
                        {c.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-rose-500" />
                        {c.location}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-[240px] truncate">{c.notes || '—'}</td>
                    <td className="py-3 px-4">
                      {c.status === 'Active' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                          <XCircle className="w-3 h-3" /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right no-print">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(c)}
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 cursor-pointer"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id, c.name)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingContact ? 'Edit Employee Contact' : 'Add Employee Contact'}
        subtitle="Maintain contact details, category, location/area, and notes."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Employee Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Rakesh"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.category || 'Driver'}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white cursor-pointer"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.mobile || ''}
                onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                placeholder="e.g. +91 98765 43210"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Alternate Phone Number
              </label>
              <input
                type="text"
                value={formData.alternateMobile || ''}
                onChange={(e) => setFormData({ ...formData, alternateMobile: e.target.value })}
                placeholder="e.g. +91 98765 43211"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Location / Area <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.location || ''}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. LB Nagar, Hyderabad"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={formData.status || 'Active'}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white cursor-pointer"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Notes
              </label>
              <textarea
                rows={3}
                value={formData.notes || ''}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Add any notes..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-sm cursor-pointer"
            >
              Save Contact
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default EmployeeContacts;
