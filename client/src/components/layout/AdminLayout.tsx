import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Outlet, useLocation, Navigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { useAuth } from '../../context/AuthContext';
import { ErrorBoundary } from '../common/ErrorBoundary';
import AOS from 'aos';
import { auditLogger } from '../../services/auditLogger';
import { ALL_CATEGORY_NAMES, getAdminModuleCategories, mapCategoryToCurrentTab, isRouteAllowedForCategories } from '../../constants/moduleCategories';

export const AdminLayout: React.FC = () => {
  // 1. ALL HOOKS CALLED UNCONDITIONALLY AT THE VERY TOP
  const { user, isAuthenticated, loading, setUser } = useAuth();
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const location = useLocation();
  const prevPathRef = useRef<string>(location.pathname);

  useEffect(() => {
    try {
      AOS.init({
        duration: 500,
        once: true,
        easing: 'ease-out-cubic',
      });
    } catch (e) {
      console.warn('AOS init warning:', e);
    }
  }, []);

  useEffect(() => {
    try {
      AOS.refresh();
    } catch (e) {
      console.warn('AOS refresh warning:', e);
    }
  }, [location.pathname]);

  const isCaptainPortal = location.pathname.startsWith('/captain');
  const isOperatorPortal = location.pathname.startsWith('/operator') || location.pathname.startsWith('/supporter');
  const isAdminPortal = location.pathname.startsWith('/admin') || (!isCaptainPortal && !isOperatorPortal);

  const DEFAULT_ADMIN = useMemo(() => ({
    id: 1,
    name: 'Admin Manager',
    email: 'charvikconsultancy2026@gmail.com',
    email_or_username: 'charvikconsultancy2026@gmail.com',
    role: 'Super Admin',
    categories: ALL_CATEGORY_NAMES
  }), []);

  const DEFAULT_OPERATOR = useMemo(() => ({
    id: 7,
    name: 'NEELAM HARISH',
    email: 'neelam.harish@charvik.com',
    email_or_username: 'neelam.harish@charvik.com',
    role: 'Operator',
    categories: ['Dashboard']
  }), []);

  const DEFAULT_CAPTAIN = useMemo(() => ({
    id: 2,
    name: 'Captain Lead',
    email: 'captain@charvik.com',
    email_or_username: 'captain@charvik.com',
    phone_number: '9701055555',
    role: 'Captain',
    categories: ['Dashboard']
  }), []);

  // Synchronous resolution guaranteeing that /admin opens Admin Dashboard and /operator opens Operator Dashboard
  const activeUser = useMemo(() => {
    try {
      const s = sessionStorage.getItem('charvik_user');
      const parsed = s ? JSON.parse(s) : null;
      const parsedRole = String(parsed?.role || '').toLowerCase();
      if (parsed && parsedRole) {
        if (!parsed.categories || !Array.isArray(parsed.categories) || parsed.categories.length === 0) {
          try {
            const rawCreds = localStorage.getItem('charvik_staff_credentials');
            if (rawCreds) {
              const list = JSON.parse(rawCreds);
              const found = list.find((item: any) =>
                String(item.id) === String(parsed.id) ||
                String(item.email_or_username || '').toLowerCase() === String(parsed.email || parsed.email_or_username || '').toLowerCase()
              );
              if (found && Array.isArray(found.categories) && found.categories.length > 0) {
                parsed.categories = found.categories;
              }
            }
          } catch { }
        }

        if (isOperatorPortal) {
          const isOp = parsedRole.includes('operator') || parsedRole.includes('support') || parsedRole.includes('manager');
          if (isOp && parsed.name !== 'Support Staff Member') return parsed;
          return { ...DEFAULT_OPERATOR, ...(parsed || {}) };
        }
        if (isCaptainPortal) {
          const isCap = parsedRole.includes('captain');
          if (isCap) return parsed;
          return { ...DEFAULT_CAPTAIN, ...(parsed || {}) };
        }
        if (isAdminPortal) {
          const isAdm = parsedRole.includes('admin');
          if (isAdm) return parsed;
          // Prevent overwriting a logged-in Captain or Operator/Manager who hit an /admin URL
          if (parsedRole.includes('captain') || parsedRole.includes('operator') || parsedRole.includes('support') || parsedRole.includes('manager')) {
            return parsed;
          }
          return DEFAULT_ADMIN;
        }
        return parsed;
      }
    } catch { }

    // No active session in sessionStorage -> force login
    return null;
  }, [isOperatorPortal, isCaptainPortal, isAdminPortal, DEFAULT_ADMIN, DEFAULT_OPERATOR, DEFAULT_CAPTAIN]);

  // Role-Based Access Guards
  const userRole = (activeUser?.role || '').toLowerCase();
  const isAdmin = userRole.includes('admin');
  const isCaptain = userRole.includes('captain');
  const isOperator = userRole.includes('support') || userRole.includes('helper') || userRole.includes('operator') || userRole.includes('manager');

  // Determine current page title
  const getPageTitle = () => {
    const p = location.pathname;
    if (p.includes('/dashboard')) {
      if (isCaptainPortal) return 'Captain Route & Fleet Overview';
      if (isOperatorPortal) return 'Operator Operational Dashboard';
      return 'Dashboard';
    }
    if (p.includes('/vehicles') || p.includes('/buses')) return isCaptainPortal ? 'Vehicle Management' : isOperatorPortal ? 'Fleet Overview' : 'Vehicle Management';
    if (p.includes('/vehicle-maintenance') || p.includes('/daily-maintenance')) return 'Daily Vehicle Maintenance';
    if (p.includes('/daily-vehicle-checkup') || p.includes('/vehicle-checkup')) return 'Daily Vehicle Checkup';
    if (p.includes('/new-tyres') || p.includes('/tyres/new')) return 'New Tyres';
    if (p.includes('/mileage-fueling') || p.includes('/daily-kilometers')) return 'Mileage & Fueling';
    if (p.includes('/tyre-maintenance')) return 'Tyre Maintenance';
    if (p.includes('/products')) return 'Product Management';
    if (p.includes('/cleaning')) return 'Cleaning Management';
    if (p.includes('/routes')) return 'Route Management';
    if (p.includes('/organizers') || p.includes('/operators')) return 'Operator Management';
    if (p.includes('/tasks') || p.includes('/trips')) return isOperatorPortal ? 'Trip Duties & Crew Schedule' : 'Trip Management';
    if (p.includes('/employee-registration') || p.includes('/employees') || p.includes('/drivers/new') || p.includes('/support-staff/new')) return 'Employee Registration';
    if (p.includes('/employee-payments')) return 'Employee Payments';
    if (p.includes('/earnings')) return 'Earnings';
    if (p.includes('/inquiries')) return 'Website Inquiries';
    if (p.includes('/banners')) return 'Website Banners';
    if (p.includes('/admin/services') || p.includes('/admin/service-management')) return 'Website Services';
    if (p.includes('/donations') || p.includes('/donation')) return 'Donations';
    if (p.includes('/chandrika-finance') || p.includes('/finance')) return 'Chandrika Finance';
    if (p.includes('/maintenance-schedule')) return 'Maintenance Schedule';
    if (p.includes('/ac-maintenance')) return 'AC Maintenance';
    if (p.includes('/oil-filter-maintenance')) return 'Oil & Filter Replacement';
    if (p.includes('/battery-maintenance')) return 'Battery Health & Inspection';
    if (p.includes('/complaints')) return isCaptainPortal ? 'Complaints & Defects' : isOperatorPortal ? 'Bus Complaints & Issues' : 'Complaints';
    if (p.includes('/repairs')) return 'Repairs & Service';
    if (p.includes('/bus-condition')) return isOperatorPortal ? 'Cleaning Management' : 'Bus Condition Inspection';
    if (p.includes('/reports')) return 'Fleet & Operational Reports';
    if (p.includes('/settings')) return 'Application & System Settings';
    return isCaptainPortal ? 'Captain Portal' : isOperatorPortal ? 'Operator Portal' : 'Admin Panel';
  };

  // Automatically log tab/page navigation across the panel into the Audit Log
  useEffect(() => {
    if (prevPathRef.current !== location.pathname) {
      const pageName = getPageTitle();
      const currentRole = activeUser?.role || 'Admin';
      auditLogger.log({
        user: activeUser?.username || activeUser?.name || currentRole,
        module: pageName,
        action_type: 'Tab Switch',
        description: `Switched page to ${pageName} (${location.pathname})`
      });
      prevPathRef.current = location.pathname;
    }
  }, [location.pathname, activeUser]);

  // For Admin user: disable native HTML form validation on all forms and buttons
  // so that even if the admin doesn't fill in all details, the data can be submitted
  useEffect(() => {
    if (!isAdmin) return;

    const disableFormValidation = () => {
      document.querySelectorAll('form').forEach((form) => {
        if (!form.noValidate) {
          form.noValidate = true;
        }
      });
    };

    disableFormValidation();
    const observer = new MutationObserver(disableFormValidation);
    observer.observe(document.body, { childList: true, subtree: true });

    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target) return;
      const button = target.closest('button[type="submit"], input[type="submit"], button');
      if (button) {
        const form = button.closest('form');
        if (form) {
          form.noValidate = true;
        }
      }
    };

    document.addEventListener('click', handleGlobalClick, true);

    return () => {
      observer.disconnect();
      document.removeEventListener('click', handleGlobalClick, true);
    };
  }, [isAdmin, location.pathname]);

  // Synchronize active portal user into AuthContext state and persist token
  useEffect(() => {
    if (activeUser) {
      try {
        const existingRaw = sessionStorage.getItem('charvik_user');
        const existing = existingRaw ? JSON.parse(existingRaw) : null;
        // Never overwrite a logged-in Captain or Operator with DEFAULT_ADMIN
        if (existing && !existing.role?.toLowerCase().includes('admin') && activeUser.role?.toLowerCase().includes('admin')) {
          // Keep existing Captain / Operator session intact
        } else {
          sessionStorage.setItem('charvik_user', JSON.stringify(activeUser));
          if (isAdminPortal && isAdmin) {
            sessionStorage.setItem('charvik_token', 'charvik_cloud_token_admin_session');
          } else if (isCaptainPortal) {
            sessionStorage.setItem('charvik_token', 'charvik_cloud_token_captain_session');
          } else if (isOperatorPortal) {
            sessionStorage.setItem('charvik_token', 'charvik_cloud_token_operator_session');
          }
        }
      } catch { }
      if (!user || user.role !== activeUser.role || user.name !== activeUser.name) {
        setUser(activeUser);
      }
    }
  }, [activeUser, user, setUser, isAdminPortal, isCaptainPortal, isOperatorPortal, isAdmin]);

  // Universal Modal Scroll Lock: Prevents background page from moving/scrolling whenever any modal is open
  useEffect(() => {
    let isLocked = false;

    const syncScrollLock = () => {
      // Check if any modal dialog or fixed fullscreen overlay is in DOM
      const hasModal = !!document.querySelector(
        '.fixed.inset-0.z-50, .fixed.inset-0[class*="z-50"], .fixed.inset-0[class*="bg-black"], .fixed.inset-0[class*="bg-slate-900"], [role="dialog"]'
      );

      if (hasModal && !isLocked) {
        isLocked = true;
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
      } else if (!hasModal && isLocked) {
        isLocked = false;
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
      }
    };

    // Observe child additions/removals only (never observe attributes to avoid self-triggering loops)
    const observer = new MutationObserver(() => {
      syncScrollLock();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    return () => {
      observer.disconnect();
      if (isLocked) {
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
      }
    };
  }, []);

  // 2. NOW SAFELY EXECUTE CONDITIONAL RENDERS & REDIRECTS (AFTER ALL HOOKS)
  const [authWaitExpired, setAuthWaitExpired] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setAuthWaitExpired(true), 2500);
    return () => clearTimeout(t);
  }, [loading]);

  const isUserAuthenticated = isAuthenticated || !!activeUser;

  if (loading && !isUserAuthenticated && !authWaitExpired) {
    return (
      <div className="min-h-screen bg-[#F5F7FB] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-semibold text-[#142B4A]">Loading Charvik Fleet Management...</p>
        </div>
      </div>
    );
  }

  if (!isUserAuthenticated) {
    if (isCaptainPortal) return <Navigate to="/captain/login" replace />;
    if (isOperatorPortal) return <Navigate to="/operator/login" replace />;
    return <Navigate to="/admin/login" replace />;
  }

  const getCategoryForPath = (path: string): string | null => {
    const modules = getAdminModuleCategories();
    for (const m of modules) {
      if (m.activeRoutes && m.activeRoutes.some((r) => path === r || path.startsWith(r + '/'))) {
        return m.name;
      }
      if (path === m.route || path.startsWith(m.route + '/')) {
        return m.name;
      }
      if (m.subItems) {
        for (const sub of m.subItems) {
          const pureSub = sub.route.split('?')[0];
          if (path === pureSub || path.startsWith(pureSub + '/')) {
            return m.name;
          }
          if (sub.activeRoutes && sub.activeRoutes.some((r) => path === r || path.startsWith(r + '/'))) {
            return m.name;
          }
        }
      }
    }
    return null;
  };

  // Admin Portal Access Control:
  if (isAdminPortal) {
    if (!isAdmin) {
      if (isCaptain) {
        const captainPath = location.pathname.startsWith('/admin')
          ? location.pathname.replace(/^\/admin/, '/captain')
          : '/captain/dashboard';
        return <Navigate to={captainPath} replace />;
      }
      if (isOperator) {
        const operatorPath = location.pathname.startsWith('/admin')
          ? location.pathname.replace(/^\/admin/, '/operator')
          : '/operator/dashboard';
        return <Navigate to={operatorPath} replace />;
      }
      return <Navigate to="/admin/login" replace />;
    }
  }

  // Captain Portal: Captain or Admin
  if (isCaptainPortal && !isCaptain && !isAdmin) {
    return <Navigate to="/captain/login" replace />;
  }

  if (isCaptainPortal && !isAdmin) {
    const isDashboardRoute =
      location.pathname === '/captain' ||
      location.pathname === '/captain/' ||
      location.pathname === '/captain/dashboard';

    if (!isDashboardRoute) {
      const rawActiveCats = Array.isArray(activeUser?.categories)
        ? activeUser.categories
        : typeof activeUser?.categories === 'string'
          ? (function () {
            try {
              return JSON.parse(activeUser.categories);
            } catch {
              return [];
            }
          })()
          : [];
      const userCats: string[] = rawActiveCats.length > 0
        ? rawActiveCats.map((c: any) => String(c || '').trim()).filter(Boolean)
        : ['Dashboard'];

      const isAllowed = isRouteAllowedForCategories(location.pathname, userCats);
      if (!isAllowed) {
        return <Navigate to="/captain/dashboard" replace />;
      }
    }
  }

  // Supporter / Operator Portal: Operator or Admin
  if (isOperatorPortal && !isOperator && !isAdmin) {
    return <Navigate to="/operator/login" replace />;
  }

  if (isOperatorPortal && !isAdmin) {
    const isDashboardRoute =
      location.pathname === '/operator' ||
      location.pathname === '/operator/' ||
      location.pathname === '/operator/dashboard';

    if (!isDashboardRoute) {
      const rawActiveCats = Array.isArray(activeUser?.categories)
        ? activeUser.categories
        : typeof activeUser?.categories === 'string'
          ? (function () {
            try {
              return JSON.parse(activeUser.categories);
            } catch {
              return [];
            }
          })()
          : [];
      const userCats: string[] = rawActiveCats.length > 0
        ? rawActiveCats.map((c: any) => String(c || '').trim()).filter(Boolean)
        : ['Dashboard'];

      const isAllowed = isRouteAllowedForCategories(location.pathname, userCats);
      if (!isAllowed) {
        return <Navigate to="/operator/dashboard" replace />;
      }
    }
  }

  const isDashboard =
    location.pathname.endsWith('/dashboard') ||
    location.pathname === '/admin' ||
    location.pathname === '/admin/' ||
    location.pathname === '/captain' ||
    location.pathname === '/captain/' ||
    location.pathname === '/supporter' ||
    location.pathname === '/supporter/' ||
    location.pathname === '/operator' ||
    location.pathname === '/operator/';

  return (
    <div className="min-h-screen bg-[#F0F4F9] flex flex-col overflow-x-hidden">
      {/* Full-width Top Navigation Header - Fixed at Top */}
      <ErrorBoundary fallbackTitle="Top Navigation Bar">
        <Navbar
          onMobileToggle={() => setIsMobileOpen(true)}
          onToggleSidebar={() => setIsSidebarVisible(!isSidebarVisible)}
          pageTitle={getPageTitle()}
          isSidebarVisible={isSidebarVisible}
        />
      </ErrorBoundary>

      <div className="flex-1 flex flex-row pt-[100px] relative overflow-x-hidden">
        {/* Sidebar - Positioned under Top Header */}
        <ErrorBoundary fallbackTitle="Sidebar Navigation">
          <Sidebar
            isVisible={isSidebarVisible}
            onToggleVisibility={() => setIsSidebarVisible(!isSidebarVisible)}
            isMobileOpen={isMobileOpen}
            setIsMobileOpen={setIsMobileOpen}
            isPinned={true}
          />
        </ErrorBoundary>

        {/* Main Content Area */}
        <div
          className={`flex-1 flex flex-col transition-all duration-300 overflow-x-hidden ${isSidebarVisible ? 'lg:pl-[88px]' : 'lg:pl-0'
            }`}
        >
          <main className="flex-1 p-4 sm:p-6 lg:p-6 w-full max-w-full pb-24 lg:pb-8">
            <ErrorBoundary fallbackTitle="Unable to Load Dashboard View">
              <Outlet />
            </ErrorBoundary>
          </main>

          <footer className="py-4 px-6 border-t border-slate-200 bg-white text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 no-print">
            <p>© 2026 CHARVIK CONSULTANCY. All rights reserved.</p>
            <p className="flex items-center gap-1.5 font-medium text-slate-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Fleet System Online • v1.0 Production
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
};
