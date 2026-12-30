import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/common/Toast';
import { AdminLayout } from './components/layout/AdminLayout';
import { PublicLayout } from './components/public/PublicLayout';

// Public Pages (Lazy Loaded)
const Home = lazy(() => import('./pages/public/Home').then((m) => ({ default: m.Home })));
const About = lazy(() => import('./pages/public/About').then((m) => ({ default: m.About })));
const Services = lazy(() => import('./pages/public/Services').then((m) => ({ default: m.Services })));
const Contact = lazy(() => import('./pages/public/Contact').then((m) => ({ default: m.Contact })));
const Donations = lazy(() => import('./pages/public/Donations').then((m) => ({ default: m.Donations })));

// Admin Pages (Lazy Loaded)
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const DonationManagement = lazy(() => import('./pages/DonationManagement').then((m) => ({ default: m.DonationManagement })));
const ChandrikaFinance = lazy(() => import('./pages/ChandrikaFinance').then((m) => ({ default: m.ChandrikaFinance })));
const SupportDashboard = lazy(() => import('./pages/SupportDashboard').then((m) => ({ default: m.SupportDashboard })));
const CaptainDashboard = lazy(() => import('./pages/CaptainDashboard').then((m) => ({ default: m.CaptainDashboard })));
const BusMaster = lazy(() => import('./pages/BusMaster').then((m) => ({ default: m.BusMaster })));
const DailyKilometers = lazy(() => import('./pages/DailyKilometers').then((m) => ({ default: m.DailyKilometers })));
const MaintenanceSchedule = lazy(() => import('./pages/MaintenanceSchedule').then((m) => ({ default: m.MaintenanceSchedule })));
const TyreMaintenance = lazy(() => import('./pages/TyreMaintenance').then((m) => ({ default: m.TyreMaintenance })));
const NewTyres = lazy(() => import('./pages/NewTyres').then((m) => ({ default: m.NewTyres })));
const VehicleMaintenance = lazy(() => import('./pages/VehicleMaintenance').then((m) => ({ default: m.VehicleMaintenance })));
const VehicleMaintenanceJobCard = lazy(() => import('./pages/VehicleMaintenanceJobCard').then((m) => ({ default: m.VehicleMaintenanceJobCard })));
const AcMaintenance = lazy(() => import('./pages/AcMaintenance').then((m) => ({ default: m.AcMaintenance })));
const OilFilterMaintenance = lazy(() => import('./pages/OilFilterMaintenance').then((m) => ({ default: m.OilFilterMaintenance })));
const BatteryMaintenance = lazy(() => import('./pages/BatteryMaintenance').then((m) => ({ default: m.BatteryMaintenance })));
const Complaints = lazy(() => import('./pages/Complaints').then((m) => ({ default: m.Complaints })));
const Repairs = lazy(() => import('./pages/Repairs').then((m) => ({ default: m.Repairs })));
const BusCondition = lazy(() => import('./pages/BusCondition').then((m) => ({ default: m.BusCondition })));
const DriverRegistration = lazy(() => import('./pages/DriverRegistration').then((m) => ({ default: m.DriverRegistration })));
const SupportStaffRegistration = lazy(() => import('./pages/SupportStaffRegistration').then((m) => ({ default: m.SupportStaffRegistration })));
const EmployeeManagement = lazy(() => import('./pages/EmployeeManagement').then((m) => ({ default: m.EmployeeManagement })));
const EmployeeRegistration = lazy(() => import('./pages/EmployeeRegistration').then((m) => ({ default: m.EmployeeRegistration })));
const ProductManagement = lazy(() => import('./pages/ProductManagement').then((m) => ({ default: m.ProductManagement })));
const CleaningManagement = lazy(() => import('./pages/CleaningManagement').then((m) => ({ default: m.CleaningManagement })));
const RouteManagement = lazy(() => import('./pages/RouteManagement').then((m) => ({ default: m.RouteManagement })));
const OrganizerManagement = lazy(() => import('./pages/OrganizerManagement').then((m) => ({ default: m.OrganizerManagement })));
const TaskManagement = lazy(() => import('./pages/TaskManagement').then((m) => ({ default: m.TaskManagement })));
const Earnings = lazy(() => import('./pages/Earnings').then((m) => ({ default: m.Earnings })));
const EmployeePayments = lazy(() => import('./pages/EmployeePayments').then((m) => ({ default: m.EmployeePayments })));
const WebsiteInquiries = lazy(() => import('./pages/WebsiteInquiries').then((m) => ({ default: m.WebsiteInquiries })));
const RecordManagement = lazy(() => import('./pages/RecordManagement').then((m) => ({ default: m.RecordManagement })));
const CaptainAuditRecord = lazy(() => import('./pages/CaptainAuditRecord').then((m) => ({ default: m.CaptainAuditRecord })));
const VyshnaviTravels = lazy(() => import('./pages/VyshnaviTravels').then((m) => ({ default: m.VyshnaviTravels })));
const VyshnaviCargo = lazy(() => import('./pages/VyshnaviCargo').then((m) => ({ default: m.VyshnaviCargo })));
const VyshnaviLaundry = lazy(() => import('./pages/VyshnaviLaundry').then((m) => ({ default: m.VyshnaviLaundry })));
const VyshnaviStock = lazy(() => import('./pages/VyshnaviStock').then((m) => ({ default: m.VyshnaviStock })));
const InventoryStockReport = lazy(() => import('./pages/InventoryStockReport').then((m) => ({ default: m.InventoryStockReport })));
const SupporterTasks = lazy(() => import('./pages/SupporterTasks').then((m) => ({ default: m.SupporterTasks })));
const Reports = lazy(() => import('./pages/Reports').then((m) => ({ default: m.Reports })));
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));
const IncomeExpense = lazy(() => import('./pages/IncomeExpense').then((m) => ({ default: m.IncomeExpense })));
const ServicePartners = lazy(() => import('./pages/ServicePartners').then((m) => ({ default: m.ServicePartners })));
const EmployeeContacts = lazy(() => import('./pages/EmployeeContacts').then((m) => ({ default: m.EmployeeContacts })));
const BusRating = lazy(() => import('./pages/BusRating').then((m) => ({ default: m.BusRating })));
const LetterPad = lazy(() => import('./pages/LetterPad').then((m) => ({ default: m.LetterPad })));
const BannerManagement = lazy(() => import('./pages/BannerManagement').then((m) => ({ default: m.BannerManagement })));
const ServiceManagement = lazy(() => import('./pages/ServiceManagement').then((m) => ({ default: m.ServiceManagement })));

export function App() {
  // Global automatic sanitizer: purges all dummy / seed mock records across all tabs
  useEffect(() => {
    try {
      const CURRENT_CLEAN_VERSION = 'v2026_11_30_clean_hardcoded_v6';
      if (localStorage.getItem('charvik_clean_version') !== CURRENT_CLEAN_VERSION) {
        // Complete one-time purge of all cached data across all tabs to present a 100% fresh, clean system
        const dataKeys = [
          'charvik_route_management_data',
          'charvik_bus_ratings',
          'charvik_income_expenses_cache',
          'charvik_service_partners',
          'charvik_chandrika_finance_customers',
          'charvik_chandrika_finance_transactions',
          'charvik_official_letter_records',
          'charvik_trip_duty_management_v2',
          'charvik_supporter_tasks_v2',
          'charvik_vyshnavi_records_cache',
          'charvik_vyshnavi_transactions_cache',
          'vyshnavi_custom_vehicles',
          'vyshnavi_custom_parties',
          'charvik_service_records_v1',
          'charvik_vehicle_job_cards_cache',
          'charvik_website_inquiries_data',
          'charvik_website_inquiries_v1',
          'charvik_organizers_cache',
          'charvik_organizer_management_data',
          'charvik_organizer_payments_data',
          'charvik_mileage_fueling_records_v2',
          'charvik_bus_condition_inspections_cache',
          'charvik_tyre_records_cache',
          'charvik_cache_employees',
          'charvik_fleet_employees',
          'charvik_daily_maintenance_cache',
          'charvik_wheel_allotments',
          'charvik_new_tyres_cache',
          'charvik_new_tyres_data',
          'charvik_ac_maintenance_records',
          'charvik_captain_audit_records_v1',
          'charvik_products',
          'charvik_maintenance_schedules',
          'charvik_daily_km_entries',
          'charvik_donations',
          'charvik_admin_audit_logs',
          'charvik_catalog_products',
          'charvik_buses_data',
          'charvik_cache_buses',
          'charvik_inspections_data',
          'charvik_employee_recorded_payments'
        ];
        dataKeys.forEach((key) => localStorage.removeItem(key));
        localStorage.setItem('charvik_clean_version', CURRENT_CLEAN_VERSION);
      }

      if (localStorage.getItem('charvik_cleanup_v20261211_2') !== '1') {
        localStorage.removeItem('charvik_income_expenses_cache');
        localStorage.removeItem('charvik_cloud_income_expenses');
        localStorage.removeItem('charvik_cloud_tasks');
        localStorage.removeItem('charvik_trip_duty_management_v2');
        localStorage.setItem('charvik_cleanup_v20261211_2', '1');
      }

      // 1. Purge dummy Chandrika Finance customers
      const cfCust = localStorage.getItem('charvik_chandrika_finance_customers');
      if (cfCust) {
        const parsed = JSON.parse(cfCust);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((c: any) =>
            c.customerCode !== 'CF-1001' &&
            c.customerCode !== 'CF-1002' &&
            c.customerCode !== 'CF-1003' &&
            c.customerCode !== 'CF 0049' &&
            c.customerCode !== 'CF-0049' &&
            c.name !== 'Ramesh Kumar' &&
            c.name !== 'Suresh Reddy' &&
            c.name !== 'Anil Verma' &&
            c.name !== 'NEELAM HARISH'
          );
          localStorage.setItem('charvik_chandrika_finance_customers', JSON.stringify(cleaned));
        }
      }

      // 2. Purge dummy Chandrika Finance transactions
      const cfTx = localStorage.getItem('charvik_chandrika_finance_transactions');
      if (cfTx) {
        const parsed = JSON.parse(cfTx);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((t: any) =>
            !String(t.id).startsWith('tx-') &&
            t.customerName !== 'Ramesh Kumar' &&
            t.customerName !== 'Suresh Reddy' &&
            t.customerName !== 'Anil Verma' &&
            t.customerName !== 'NEELAM HARISH' &&
            t.id !== 1 && t.id !== 2 && t.id !== 3
          );
          localStorage.setItem('charvik_chandrika_finance_transactions', JSON.stringify(cleaned));
        }
      }

      // 3. Purge dummy Vyshnavi service records (Sri Krishna Travels)
      const vyshRec = localStorage.getItem('charvik_vyshnavi_records_cache');
      if (vyshRec) {
        const parsed = JSON.parse(vyshRec);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((r: any) =>
            r && r.record_number !== 'VT-REC-2026-001' &&
            r.record_number !== 'VT-REC-2026-002' &&
            r.bill_to_name !== 'Sri Krishna Travels'
          );
          localStorage.setItem('charvik_vyshnavi_records_cache', JSON.stringify(cleaned));
        }
      }

      // 4. Purge dummy Vyshnavi transactions
      const vyshTx = localStorage.getItem('charvik_vyshnavi_transactions_cache');
      if (vyshTx) {
        const parsed = JSON.parse(vyshTx);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((t: any) =>
            t && t.id !== 1 && t.id !== 2 && t.id !== 3 && t.id !== 4 && t.id !== 5 &&
            t.party_name !== 'Sri Krishna Travels' &&
            t.party_name !== 'HPCL Fuel Station, Shamshabad' &&
            t.party_name !== 'FASTag National Highways' &&
            t.party_name !== 'Private Group Charter' &&
            t.party_name !== 'Driver Akhil & Crew'
          );
          localStorage.setItem('charvik_vyshnavi_transactions_cache', JSON.stringify(cleaned));
        }
      }

      // 5. Purge dummy Fleet-wide Income/Expense transactions
      const incExp = localStorage.getItem('charvik_income_expenses_cache');
      if (incExp) {
        const parsed = JSON.parse(incExp);
        if (parsed && Array.isArray(parsed.transactions)) {
          const cleaned = parsed.transactions.filter((t: any) =>
            t && t.id !== 1 && t.id !== 2 && t.id !== 3 && t.id !== 4 && t.id !== 5 && t.id !== 6 && t.id !== 7 &&
            t.party_name !== 'Sri Krishna Logistics' &&
            t.party_name !== 'HPCL Highway Petrol Bunk' &&
            t.party_name !== 'Counter Ticket Collection' &&
            t.party_name !== 'NHAI FASTag Portal' &&
            t.party_name !== 'Infosys Fleet Services' &&
            t.party_name !== 'Sri Balaji Tyres & Alignment' &&
            t.party_name !== 'Driver Akhil & Crew'
          );
          localStorage.setItem('charvik_income_expenses_cache', JSON.stringify({
            transactions: cleaned,
            summary: {
              totalIncome: cleaned.reduce((s: number, x: any) => x.transaction_type === 'Income' ? s + (Number(x.amount) || 0) : s, 0),
              totalExpense: cleaned.reduce((s: number, x: any) => x.transaction_type !== 'Income' ? s + (Number(x.amount) || 0) : s, 0),
              netBalance: cleaned.reduce((s: number, x: any) => x.transaction_type === 'Income' ? s + (Number(x.amount) || 0) : s - (Number(x.amount) || 0), 0),
              count: cleaned.length
            }
          }));
        }
      }

      // 6. Purge dummy official letter records
      const letters = localStorage.getItem('charvik_official_letter_records');
      if (letters) {
        const parsed = JSON.parse(letters);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((l: any) =>
            l.id !== 'LET-1001' && l.id !== 'LET-1002' && l.id !== 'LET-1003' && !String(l.id).startsWith('demo-') &&
            l.subject !== 'dfcgvbhnjkm,l' &&
            l.recipient !== 'vbhjkjuhygtf' &&
            l.serialNumber !== 'CF/2026/0002'
          );
          localStorage.setItem('charvik_official_letter_records', JSON.stringify(cleaned));
        }
      }

      // 7. Purge dummy bus ratings
      const ratings = localStorage.getItem('charvik_bus_ratings');
      if (ratings) {
        const parsed = JSON.parse(ratings);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((r: any) =>
            !String(r.id).startsWith('BR-10') &&
            r.pnrNumber !== 'PNR471470' &&
            r.complaintsRemarks !== 'zxcf vbhnjm' &&
            r.pnrNumber !== 'PNR659321' &&
            r.pnrNumber !== 'PNR784562' &&
            r.pnrNumber !== 'PNR472189' &&
            r.pnrNumber !== 'PNR336780' &&
            r.pnrNumber !== 'PNR998221'
          );
          localStorage.setItem('charvik_bus_ratings', JSON.stringify(cleaned));
        }
      }

      // Purge dummy transit routes
      const routes = localStorage.getItem('charvik_route_management_data');
      if (routes) {
        const parsed = JSON.parse(routes);
        if (Array.isArray(parsed)) {
          const dummyRouteNums = new Set(['2080', '2168', '2214', '1838', '2081', '2215', '2173', '3473', '3474', '3483', '3482', '1525', '1526', '2044', '2046', '1948', 'SRV-101', 'SRV-204', 'SRV-305', 'SRV-412', 'srv-91', 'SRV-91']);
          const cleaned = parsed.filter((r: any) => !dummyRouteNums.has(r.service_number || r.route_number || r.route_code));
          localStorage.setItem('charvik_route_management_data', JSON.stringify(cleaned));
        }
      }

      // Purge dummy trip duties (fleet tasks)
      const tasks = localStorage.getItem('charvik_trip_duty_management_v2');
      if (tasks) {
        const parsed = JSON.parse(tasks);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((t: any) =>
            t &&
            t.id !== 3 && t.id !== 1793080778699 && t.id !== 1793250775878 && t.id !== 1793327716431 && t.id !== 1793418489902 && t.id !== 1793974643420 && t.id !== 1793974643715 &&
            t.trip_remarks !== 'zvh,nmnbvxz' &&
            t.driver1?.employee_name !== 'Lead Driver'
          );
          localStorage.setItem('charvik_trip_duty_management_v2', JSON.stringify(cleaned));
        }
      }

      // 8. Purge dummy service partners
      const partners = localStorage.getItem('charvik_service_partners');
      if (partners) {
        const parsed = JSON.parse(partners);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((p: any) =>
            !String(p.id).startsWith('SP-10') &&
            p.name !== 'kavya' &&
            p.contactPerson !== 'NEELAM HARISH' &&
            p.mobile !== '+918074194666'
          );
          localStorage.setItem('charvik_service_partners', JSON.stringify(cleaned));
        }
      }

      // 9. Purge dummy mileage & fueling records
      const fuels = localStorage.getItem('charvik_mileage_fueling_records_v2');
      if (fuels) {
        const parsed = JSON.parse(fuels);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((e: any) => e.id !== 'fuel-1' && e.id !== 'fuel-2');
          localStorage.setItem('charvik_mileage_fueling_records_v2', JSON.stringify(cleaned));
        }
      }

      // 11. Purge dummy website inquiries
      const inq = localStorage.getItem('charvik_website_inquiries_v1');
      if (inq) {
        const parsed = JSON.parse(inq);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((w: any) => w && w.name !== 'Raghavendra Rao' && w.name !== 'Priyanka Sharma');
          localStorage.setItem('charvik_website_inquiries_v1', JSON.stringify(cleaned));
        }
      }

      // 12. Purge dummy new tyres
      const dummyTyreSerials = new Set([
        'MRF-NEW-901', 'APO-NEW-902', 'JKT-NEW-903', 'CEAT-NEW-904',
        'MRF-2026-001', 'MRF-2026-002', 'MRF-2026-003',
        'APO-2026-103', 'APO-2026-104', 'APO-2026-105', 'APO-2026-106'
      ]);
      const rawTyres = localStorage.getItem('charvik_new_tyres_data');
      if (rawTyres) {
        const parsed = JSON.parse(rawTyres);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((t: any) => t && !dummyTyreSerials.has((t.tyre_serial_number || '').trim()));
          localStorage.setItem('charvik_new_tyres_data', JSON.stringify(cleaned));
        }
      }

      // 13. Purge dummy organizer payments
      const rawPayments = localStorage.getItem('charvik_organizer_payments_data');
      if (rawPayments) {
        const parsed = JSON.parse(rawPayments);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((p: any) => p && !((p.organizer_name || '').toLowerCase() === 'charvik' && ['2026-11-09', '2026-11-10'].includes(p.received_date)));
          localStorage.setItem('charvik_organizer_payments_data', JSON.stringify(cleaned));
        }
      }

      // 14. Purge dummy buses
      const dummyBusRegs = new Set([
        'DL01A1024', 'HR55X1200', 'MH12Q8811', 'UP16T9988', 'KA01F4492', 'NL01B3309',
        'AP16TV1234', 'AP16TC4567', 'AP16TC2080', 'TS09UB6734', 'KA01AB4567', 'TN07CD7890', 'AP39EF1122'
      ]);
      const rawBuses = localStorage.getItem('charvik_buses_data');
      if (rawBuses) {
        const parsed = JSON.parse(rawBuses);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((b: any) => {
            const reg = (b?.registration_number || b?.bus_number || '').replace(/[\s-]/g, '').toUpperCase();
            return !dummyBusRegs.has(reg);
          });
          localStorage.setItem('charvik_buses_data', JSON.stringify(cleaned));
        }
      }

      // Purge dummy donations
      const donationsLocal = localStorage.getItem('charvik_donations');
      if (donationsLocal) {
        try {
          const parsed = JSON.parse(donationsLocal);
          if (Array.isArray(parsed)) {
            const DUMMY_DONORS = new Set(['Dr. K. S. Murthy', 'Venkateswara Logistics Trust', 'Ramesh Babu & Family']);
            const cleaned = parsed.filter((d: any) => d && !DUMMY_DONORS.has((d.donor_name || '').trim()));
            localStorage.setItem('charvik_donations', JSON.stringify(cleaned));
          }
        } catch { }
      }
    } catch { }
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          }>
          <Routes>
            {/* Public Website Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/services" element={<Services />} />
              <Route path="/donations" element={<Donations />} />
              <Route path="/contact" element={<Contact />} />
            </Route>

            {/* Public Login Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/admin/login" element={<Login defaultRole="Admin" />} />
            <Route path="/captain/login" element={<Login defaultRole="Captain" />} />
            <Route path="/manager/login" element={<Navigate to="/operator/login?role=captain" replace />} />
            <Route path="/operator/login" element={<Login defaultRole="Operator" />} />
            <Route path="/supporter/login" element={<Navigate to="/operator/login" replace />} />

            {/* Protected Admin Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="vehicles" element={<BusMaster />} />
              <Route path="buses" element={<BusMaster />} />
              <Route path="vehicle-registration" element={<Navigate to="/admin/vehicles" replace />} />
              <Route path="vehicle-management" element={<Navigate to="/admin/vehicles" replace />} />
              <Route path="vehicle-maintenance" element={<VehicleMaintenance />} />
              <Route path="vehicle-maintenance-card" element={<VehicleMaintenanceJobCard />} />
              <Route path="job-card" element={<Navigate to="/admin/vehicle-maintenance-card" replace />} />
              <Route path="daily-maintenance" element={<Navigate to="/admin/vehicle-maintenance-card" replace />} />
              <Route path="new-tyres" element={<NewTyres />} />
              <Route path="tyres/new" element={<Navigate to="/admin/new-tyres" replace />} />
              <Route path="mileage-fueling" element={<DailyKilometers />} />
              <Route path="daily-kilometers" element={<DailyKilometers />} />
              <Route path="tyre-maintenance" element={<TyreMaintenance />} />
              <Route path="products" element={<ProductManagement />} />
              <Route path="product-management" element={<Navigate to="/admin/products" replace />} />
              <Route path="cleaning" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="routes" element={<RouteManagement />} />
              <Route path="organizers" element={<OrganizerManagement />} />
              <Route path="operators" element={<OrganizerManagement />} />
              <Route path="operator-management" element={<Navigate to="/admin/operators" replace />} />
              <Route path="tasks" element={<TaskManagement />} />
              <Route path="trips" element={<TaskManagement />} />
              <Route path="trip-management" element={<Navigate to="/admin/trips" replace />} />
              <Route path="task-management" element={<Navigate to="/admin/trips" replace />} />
              <Route path="employee-registration" element={<EmployeeRegistration />} />
              <Route path="operator-registration" element={<EmployeeRegistration />} />
              <Route path="captain-manager-registration" element={<EmployeeRegistration />} />
              <Route path="employees" element={<EmployeeRegistration />} />
              <Route path="earnings" element={<Earnings />} />
              <Route path="employee-payments" element={<EmployeePayments />} />
              <Route path="records" element={<RecordManagement />} />
              <Route path="inventory-stock-report" element={<InventoryStockReport />} />
              <Route path="record" element={<Navigate to="/admin/records" replace />} />
              <Route path="record-management" element={<Navigate to="/admin/records" replace />} />
              <Route path="captain-audit" element={<CaptainAuditRecord />} />
              <Route path="captain-audit-record" element={<Navigate to="/admin/captain-audit" replace />} />
              <Route path="vyshnavi-travels" element={<VyshnaviTravels />} />
              <Route path="vyshnavi-cargo" element={<VyshnaviCargo />} />
              <Route path="vyshnavi-laundry" element={<VyshnaviLaundry />} />
              <Route path="vyshnavi-stock" element={<VyshnaviStock />} />
              <Route path="vyshnavi" element={<Navigate to="/admin/vyshnavi-travels" replace />} />
              <Route path="service-partners" element={<ServicePartners />} />
              <Route path="employee-contacts" element={<EmployeeContacts />} />
              <Route path="bus-rating" element={<BusRating />} />
              <Route path="inquiries" element={<WebsiteInquiries />} />
              <Route path="banners" element={<BannerManagement />} />
              <Route path="banner-management" element={<Navigate to="/admin/banners" replace />} />
              <Route path="website-banners" element={<Navigate to="/admin/banners" replace />} />
              <Route path="services" element={<ServiceManagement />} />
              <Route path="service-management" element={<Navigate to="/admin/services" replace />} />
              <Route path="website-services" element={<Navigate to="/admin/services" replace />} />
              <Route path="donations" element={<DonationManagement />} />
              <Route path="donation" element={<Navigate to="/admin/donations" replace />} />
              <Route path="chandrika-finance" element={<ChandrikaFinance />} />
              <Route path="finance" element={<Navigate to="/admin/chandrika-finance" replace />} />
              <Route path="letter-pad" element={<LetterPad />} />
              <Route path="official-letter-pad" element={<Navigate to="/admin/letter-pad" replace />} />
              <Route path="letterhead" element={<Navigate to="/admin/letter-pad" replace />} />

              {/* Specific Submodules & Secondary Views */}
              <Route path="maintenance-schedule" element={<MaintenanceSchedule />} />
              <Route path="ac-maintenance" element={<AcMaintenance />} />
              <Route path="oil-filter-maintenance" element={<OilFilterMaintenance />} />
              <Route path="battery-maintenance" element={<BatteryMaintenance />} />
              <Route path="complaints" element={<Complaints />} />
              <Route path="repairs" element={<Repairs />} />
              <Route path="bus-condition" element={<BusCondition />} />
              <Route path="daily-vehicle-checkup" element={<BusCondition />} />
              <Route path="vehicle-checkup" element={<BusCondition />} />
              <Route path="drivers/new" element={<DriverRegistration />} />
              <Route path="support-staff/new" element={<SupportStaffRegistration />} />
              <Route path="reports" element={<Reports />} />
              <Route path="audit-log" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="income-expense" element={<IncomeExpense />} />
              <Route path="vehicle-income-expense" element={<IncomeExpense />} />
              <Route path="income-and-expense" element={<IncomeExpense />} />
              <Route path="settings" element={<Settings />} />
            </Route>

            {/* Protected Captain Routes */}
            <Route path="/captain" element={<AdminLayout />}>
              <Route index element={<Navigate to="/captain/dashboard" replace />} />
              <Route path="dashboard" element={<CaptainDashboard />} />
              <Route path="audit-record" element={<CaptainAuditRecord />} />
              <Route path="captain-audit" element={<Navigate to="/captain/audit-record" replace />} />
              <Route path="buses" element={<BusMaster />} />
              <Route path="daily-kilometers" element={<DailyKilometers />} />
              <Route path="bus-condition" element={<BusCondition />} />
              <Route path="complaints" element={<Complaints />} />
              <Route path="maintenance-schedule" element={<MaintenanceSchedule />} />
              <Route path="tyre-maintenance" element={<TyreMaintenance />} />
              <Route path="battery-maintenance" element={<BatteryMaintenance />} />
              <Route path="service-partners" element={<ServicePartners />} />
              <Route path="employee-contacts" element={<EmployeeContacts />} />
              <Route path="inquiries" element={<WebsiteInquiries />} />
              <Route path="banners" element={<BannerManagement />} />
              <Route path="services" element={<ServiceManagement />} />
              <Route path="donations" element={<DonationManagement />} />
              <Route path="chandrika-finance" element={<ChandrikaFinance />} />
              <Route path="vyshnavi-travels" element={<VyshnaviTravels />} />
              <Route path="vyshnavi-cargo" element={<VyshnaviCargo />} />
              <Route path="vyshnavi-laundry" element={<VyshnaviLaundry />} />
              <Route path="vyshnavi-stock" element={<VyshnaviStock />} />
              <Route path="letter-pad" element={<LetterPad />} />
              <Route path="bus-rating" element={<BusRating />} />
              <Route path="routes" element={<RouteManagement />} />
              <Route path="tasks" element={<TaskManagement />} />
              <Route path="trips" element={<TaskManagement />} />
              <Route path="organizers" element={<OrganizerManagement />} />
              <Route path="operators" element={<OrganizerManagement />} />
              <Route path="records" element={<RecordManagement />} />
              <Route path="inventory-stock-report" element={<InventoryStockReport />} />
              <Route path="earnings" element={<Earnings />} />
              <Route path="employee-payments" element={<EmployeePayments />} />
              <Route path="new-tyres" element={<NewTyres />} />
              <Route path="products" element={<ProductManagement />} />
              <Route path="vehicle-maintenance" element={<VehicleMaintenance />} />
              <Route path="vehicle-maintenance-card" element={<VehicleMaintenanceJobCard />} />
              <Route path="income-expense" element={<IncomeExpense />} />
              <Route path="employees" element={<EmployeeRegistration />} />
              <Route path="employee-registration" element={<EmployeeRegistration />} />
              <Route path="drivers/new" element={<DriverRegistration />} />
              <Route path="support-staff/new" element={<SupportStaffRegistration />} />
            </Route>

            {/* Protected Operator Routes */}
            <Route path="/operator" element={<AdminLayout />}>
              <Route index element={<Navigate to="/operator/dashboard" replace />} />
              <Route path="dashboard" element={<SupportDashboard />} />
              <Route path="captain-audit" element={<CaptainAuditRecord />} />
              <Route path="audit-record" element={<CaptainAuditRecord />} />
              <Route path="employee-registration" element={<EmployeeRegistration />} />
              <Route path="operator-registration" element={<EmployeeRegistration />} />
              <Route path="captain-manager-registration" element={<EmployeeRegistration />} />
              <Route path="employees" element={<EmployeeRegistration />} />
              <Route path="drivers/new" element={<DriverRegistration />} />
              <Route path="support-staff/new" element={<SupportStaffRegistration />} />
              <Route path="bus-condition" element={<BusCondition />} />
              <Route path="complaints" element={<Complaints />} />
              <Route path="repairs" element={<Repairs />} />
              <Route path="tasks" element={<SupporterTasks />} />
              <Route path="daily-kilometers" element={<DailyKilometers />} />
              <Route path="maintenance-schedule" element={<MaintenanceSchedule />} />
              <Route path="buses" element={<BusMaster />} />
              <Route path="service-partners" element={<ServicePartners />} />
              <Route path="employee-contacts" element={<EmployeeContacts />} />
              <Route path="inquiries" element={<WebsiteInquiries />} />
              <Route path="banners" element={<BannerManagement />} />
              <Route path="services" element={<ServiceManagement />} />
              <Route path="donations" element={<DonationManagement />} />
              <Route path="chandrika-finance" element={<ChandrikaFinance />} />
              <Route path="vyshnavi-travels" element={<VyshnaviTravels />} />
              <Route path="vyshnavi-cargo" element={<VyshnaviCargo />} />
              <Route path="vyshnavi-laundry" element={<VyshnaviLaundry />} />
              <Route path="vyshnavi-stock" element={<VyshnaviStock />} />
              <Route path="letter-pad" element={<LetterPad />} />
              <Route path="bus-rating" element={<BusRating />} />
              <Route path="routes" element={<RouteManagement />} />
              <Route path="organizers" element={<OrganizerManagement />} />
              <Route path="records" element={<RecordManagement />} />
              <Route path="inventory-stock-report" element={<InventoryStockReport />} />
              <Route path="earnings" element={<Earnings />} />
              <Route path="employee-payments" element={<EmployeePayments />} />
              <Route path="new-tyres" element={<NewTyres />} />
              <Route path="products" element={<ProductManagement />} />
              <Route path="vehicle-maintenance" element={<VehicleMaintenance />} />
              <Route path="vehicle-maintenance-card" element={<VehicleMaintenanceJobCard />} />
              <Route path="income-expense" element={<IncomeExpense />} />
            </Route>

            {/* Supporter redirect to Operator */}
            <Route path="/supporter/*" element={<Navigate to="/operator/dashboard" replace />} />
            <Route path="/supporter" element={<Navigate to="/operator/dashboard" replace />} />

            {/* Fallback to Public Website Home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

