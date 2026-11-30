// Audit Logger Service for Charvik Fleet Admin Panel
// Automatically tracks and persists all admin actions, tab switches, and maintenance updates.

export interface AuditLogEntry {
  id: string;
  timestamp: string; // ISO string
  formatted_time: string; // Formatted readable time
  user: string;
  module: string;
  action_type: 'Navigation' | 'Tab Switch' | 'Renewal' | 'Create' | 'Update' | 'Delete' | 'Inspection';
  description: string;
  details?: any;
}

const STORAGE_KEY = 'charvik_admin_audit_logs';

const defaultSeedLogs: AuditLogEntry[] = [];

export const auditLogger = {
  getLogs(): AuditLogEntry[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to parse audit logs from storage', e);
    }
    return [];
  },

  log(entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'formatted_time'>): AuditLogEntry {
    const now = new Date();
    const formatted_time = now.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });

    const newEntry: AuditLogEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: now.toISOString(),
      formatted_time,
      user: entry.user || 'Admin',
      module: entry.module || 'System',
      action_type: entry.action_type || 'Update',
      description: entry.description,
      details: entry.details
    };

    const currentLogs = this.getLogs();
    // Keep up to 500 recent entries
    const updated = [newEntry, ...currentLogs].slice(0, 500);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to save audit log', e);
    }

    // Trigger window event so listeners immediately re-render
    try {
      window.dispatchEvent(new CustomEvent('charvik_audit_log_added', { detail: newEntry }));
    } catch {}

    return newEntry;
  },

  clearLogs(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      window.dispatchEvent(new CustomEvent('charvik_audit_log_added', { detail: null }));
    } catch (e) {
      console.warn('Failed to clear audit logs', e);
    }
  }
};
