import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Menu,
  LayoutGrid,
  ArrowLeft,
  Truck,
  Fuel,
  CircleDot,
  Package,
  Droplets,
  Navigation,
  Building2,
  ClipboardList,
  UserPlus,
  TrendingUp,
  Bell,
  ExternalLink,
  ChevronRight,
  LogOut,
  ChevronLeft,
  X,
  Bus,
  ShieldCheck,
  CalendarDays,
  Disc,
  BatteryCharging,
  AlertTriangle,
  Wrench,
  Users,
  IndianRupee,
  Snowflake,
  ClipboardCheck,
  FileText,
  Gauge,
  HeartHandshake,
  Landmark,
  Coins,
  HandCoins,
  CalendarPlus,
  Star
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Modal } from '../common/Modal';
import {
  ALL_MODULE_CATEGORIES,
  ALL_CATEGORY_NAMES,
  getAdminNavItems,
  type NavItemLeaf,
  type NavSubItem
} from '../../constants/moduleCategories';

export type { NavSubItem, NavItemLeaf };

interface SidebarProps {
  isCollapsed?: boolean;
  setIsCollapsed?: (val: boolean) => void;
  isVisible?: boolean;
  onToggleVisibility?: () => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (val: boolean) => void;
  isPinned?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed = true,
  setIsCollapsed,
  isVisible = true,
  onToggleVisibility,
  isMobileOpen,
  setIsMobileOpen,
  isPinned = true,
}) => {
  const { logout, user, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Floating flyout menu state (Shows to the right of clicked tab, matching reference video!)
  const [activeFlyout, setActiveFlyout] = useState<{
    route: string;
    item: NavItemLeaf;
    top: number;
    left: number;
  } | null>(null);

  const [operatorCategories, setOperatorCategories] = useState<string[]>(['Dashboard']);

  useEffect(() => {
    let isMounted = true;
    api.getStaffCredentials().then((list) => {
      if (!isMounted) return;
      const targetUser = user || (function () {
        try {
          const s = localStorage.getItem('charvik_user');
          return s ? JSON.parse(s) : null;
        } catch { return null; }
      })();

      const matched = (list || []).find((s: any) =>
        targetUser && (
          String(s.id) === String(targetUser.id) ||
          String(s.email_or_username || '').toLowerCase() === String(targetUser.email || targetUser.email_or_username || '').toLowerCase()
        )
      );

      if (matched) {
        let cats: string[] = [];
        if (Array.isArray(matched.categories)) {
          cats = matched.categories;
        } else if (typeof matched.categories === 'string') {
          try {
            const parsed = JSON.parse(matched.categories);
            if (Array.isArray(parsed)) cats = parsed;
          } catch { }
        }
        setOperatorCategories(cats.length > 0 ? cats : ['Dashboard']);
      }
    }).catch(() => { });
    return () => {
      isMounted = false;
    };
  }, [location.pathname, user]);

  // Close flyout on global click or Escape key
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-flyout-container]') && !target.closest('[data-nav-item]')) {
        setActiveFlyout(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveFlyout(null);
    };
    window.addEventListener('mousedown', handleGlobalClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handleGlobalClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Close flyout on route change
  useEffect(() => {
    setActiveFlyout(null);
  }, [location.pathname, location.search]);

  const isCaptain = location.pathname.startsWith('/captain');
  const isOperator = location.pathname.startsWith('/operator') || location.pathname.startsWith('/supporter');

  const handleLogout = () => {
    logout();
    if (isCaptain) navigate('/captain/login');
    else if (isOperator) navigate('/operator/login');
    else navigate('/admin/login');
  };

  // Listen for dynamic tab changes (from admin or localStorage)
  const [tabsVersion, setTabsVersion] = useState(0);
  useEffect(() => {
    const handleTabsUpdated = () => {
      setTabsVersion((v) => v + 1);
      // Also reload operator categories from localStorage if present
      try {
        const rawCreds = localStorage.getItem('charvik_staff_credentials');
        if (rawCreds) {
          const list = JSON.parse(rawCreds);
          const target = user || (() => {
            const s = localStorage.getItem('charvik_user');
            return s ? JSON.parse(s) : null;
          })();
          const matched = (list || []).find((s: any) =>
            target && (
              String(s.id) === String(target.id) ||
              String(s.email_or_username || '').toLowerCase() === String(target.email || target.email_or_username || '').toLowerCase()
            )
          );
          if (matched && Array.isArray(matched.categories)) {
            setOperatorCategories(matched.categories.length > 0 ? matched.categories : ['Dashboard']);
          }
        }
      } catch { }
    };
    window.addEventListener('charvik_tabs_updated', handleTabsUpdated);
    window.addEventListener('charvik_permissions_updated', handleTabsUpdated);
    window.addEventListener('storage', handleTabsUpdated);
    return () => {
      window.removeEventListener('charvik_tabs_updated', handleTabsUpdated);
      window.removeEventListener('charvik_permissions_updated', handleTabsUpdated);
      window.removeEventListener('storage', handleTabsUpdated);
    };
  }, [user]);

  // Main Admin Navigation Tabs (single source of truth with moduleCategories.ts)
  const adminNavItems: NavItemLeaf[] = useMemo(() => getAdminNavItems(), [tabsVersion]);

  // Operator Subtabs
  const operatorDutySubItems: NavSubItem[] = [
    { label: 'Trip Management', route: '/operator/tasks', icon: ClipboardList, activeRoutes: ['/operator/tasks', '/admin/tasks', '/admin/trips'] },
    { label: 'Route Operations', route: '/admin/routes', icon: Navigation, activeRoutes: ['/admin/routes'] },
  ];

  const operatorFleetSubItems: NavSubItem[] = [
    { label: 'Daily Vehicle Checkup', route: '/operator/bus-condition', icon: ClipboardCheck, activeRoutes: ['/operator/bus-condition', '/admin/daily-vehicle-checkup', '/admin/bus-condition'] },
    { label: 'Daily Kilometers & Fuel', route: '/operator/daily-kilometers', icon: Fuel, activeRoutes: ['/operator/daily-kilometers', '/admin/daily-kilometers'] },
    { label: 'Maintenance Schedule', route: '/operator/maintenance-schedule', icon: CalendarDays, activeRoutes: ['/operator/maintenance-schedule', '/admin/maintenance-schedule'] },
    { label: 'Complaints & Defects', route: '/operator/complaints', icon: AlertTriangle, activeRoutes: ['/operator/complaints', '/admin/complaints'] },
    { label: 'Repair Work Orders', route: '/operator/repairs', icon: Wrench, activeRoutes: ['/operator/repairs', '/admin/repairs'] },
    { label: 'Registered Buses', route: '/operator/buses', icon: Bus, activeRoutes: ['/operator/buses', '/admin/buses', '/admin/vehicles'] },
  ];

  const operatorStaffSubItems: NavSubItem[] = [
    { label: 'Employee Registration', route: '/operator/employee-registration', icon: UserPlus, activeRoutes: ['/operator/employee-registration', '/operator/employees', '/supporter/employee-registration', '/supporter/employees'] },
    { label: 'Captain Audit Record', route: '/operator/captain-audit', icon: ShieldCheck, activeRoutes: ['/operator/captain-audit', '/operator/audit-record', '/admin/captain-audit'] },
  ];

  // Captain Subtabs
  const captainAuditSubItems: NavSubItem[] = [
    { label: 'Duty Audit Record', route: '/captain/audit-record', icon: ShieldCheck, activeRoutes: ['/captain/audit-record', '/captain/captain-audit'] },
  ];

  const captainFleetSubItems: NavSubItem[] = [
    { label: 'Mileage & Fueling', route: '/captain/daily-kilometers', icon: Fuel, activeRoutes: ['/captain/daily-kilometers'] },
    { label: 'Bus Condition Inspection', route: '/captain/bus-condition', icon: ClipboardCheck, activeRoutes: ['/captain/bus-condition'] },
    { label: 'Fleet Buses', route: '/captain/buses', icon: Bus, activeRoutes: ['/captain/buses'] },
  ];

  const captainMaintenanceSubItems: NavSubItem[] = [
    { label: 'Tyre Maintenance', route: '/captain/tyre-maintenance', icon: CircleDot, activeRoutes: ['/captain/tyre-maintenance'] },
    { label: 'Battery Check', route: '/captain/battery-maintenance', icon: BatteryCharging, activeRoutes: ['/captain/battery-maintenance'] },
    { label: 'Maintenance Schedule', route: '/captain/maintenance-schedule', icon: CalendarDays, activeRoutes: ['/captain/maintenance-schedule'] },
    { label: 'Complaints & Defects', route: '/captain/complaints', icon: AlertTriangle, activeRoutes: ['/captain/complaints'] },
  ];

  const captainNavItems: NavItemLeaf[] = [
    { label: 'Dashboard', route: '/captain/dashboard', icon: LayoutGrid, hasLiveBadge: true, activeRoutes: ['/captain/dashboard'] },
    {
      label: 'Audit Record',
      route: '/captain/audit-record',
      icon: ShieldCheck,
      activeRoutes: ['/captain/audit-record', '/captain/captain-audit'],
      subItems: captainAuditSubItems
    },
    {
      label: 'Vehicle Ops',
      route: '/captain/daily-kilometers',
      icon: Truck,
      activeRoutes: ['/captain/daily-kilometers', '/captain/bus-condition', '/captain/buses'],
      subItems: captainFleetSubItems
    },
    {
      label: 'Maintenance',
      route: '/captain/tyre-maintenance',
      icon: Wrench,
      activeRoutes: ['/captain/tyre-maintenance', '/captain/battery-maintenance', '/captain/maintenance-schedule', '/captain/complaints'],
      subItems: captainMaintenanceSubItems
    }
  ];

  const supporterNavItems: NavItemLeaf[] = [
    { label: 'Dashboard', route: '/operator/dashboard', icon: ShieldCheck, hasLiveBadge: true, activeRoutes: ['/operator/dashboard', '/supporter/dashboard'] },
    {
      label: 'Duty & Tasks',
      route: '/operator/tasks',
      icon: ClipboardList,
      activeRoutes: ['/operator/tasks', '/admin/routes'],
      subItems: operatorDutySubItems
    },
    {
      label: 'Maintenance',
      route: '/operator/bus-condition',
      icon: Truck,
      activeRoutes: ['/operator/bus-condition', '/operator/daily-kilometers', '/operator/maintenance-schedule', '/operator/complaints', '/operator/repairs', '/operator/buses'],
      subItems: operatorFleetSubItems
    },
    {
      label: 'Staff & Audit',
      route: '/operator/employee-registration',
      icon: Users,
      activeRoutes: ['/operator/employee-registration', '/operator/employees', '/operator/captain-audit', '/operator/audit-record'],
      subItems: operatorStaffSubItems
    }
  ];

  const DEFAULT_OPERATOR = {
    id: 7,
    name: 'NEELAM HARISH',
    email: 'harish@charvik.com',
    role: 'Operator',
    categories: ['Dashboard']
  };

  const DEFAULT_ADMIN = {
    id: 1,
    name: 'Admin Manager',
    email: 'admin@charvik.com',
    role: 'Super Admin',
    categories: ALL_CATEGORY_NAMES
  };

  const handleReturnToAdmin = (e?: React.MouseEvent) => {
    e?.preventDefault();
    localStorage.setItem('charvik_user', JSON.stringify(DEFAULT_ADMIN));
    localStorage.setItem('charvik_token', 'charvik_cloud_token_admin_session');
    if (setUser) setUser(DEFAULT_ADMIN);
    navigate('/admin/dashboard');
  };

  const [showOperatorSelectModal, setShowOperatorSelectModal] = useState(false);
  const [availableOperators, setAvailableOperators] = useState<any[]>([]);

  const selectAndLaunchOperator = (found: any) => {
    const opUser = {
      id: found.id || 7,
      name: found.name,
      email: found.email_or_username || 'operator@charvik.com',
      role: 'Operator',
      categories: Array.isArray(found.categories) && found.categories.length > 0 ? found.categories : ['Dashboard']
    };
    localStorage.setItem('charvik_user', JSON.stringify(opUser));
    localStorage.setItem('charvik_token', 'charvik_cloud_token_operator_session');
    if (setUser) setUser(opUser);
    setShowOperatorSelectModal(false);
    navigate('/operator/dashboard');
  };

  const handleOpenOperator = async (e?: React.MouseEvent) => {
    e?.preventDefault();
    try {
      let list: any[] = [];
      const rawCreds = localStorage.getItem('charvik_staff_credentials');
      if (rawCreds) {
        try { list = JSON.parse(rawCreds); } catch { }
      }
      if (!list || list.length === 0) {
        try {
          list = await api.getStaffCredentials();
        } catch { }
      }
      const operatorAccounts = (list || []).filter((s: any) =>
        (s.role === 'Support Staff' || s.role === 'Operator') &&
        s.status === 'Active' &&
        s.name !== 'Support Staff Member' &&
        s.email_or_username !== 'supporter@charvik.com'
      );

      if (operatorAccounts.length === 0) {
        // No operator account created yet - navigate to Employee Registration so Admin can create one
        navigate('/admin/employee-registration?tab=operators');
        return;
      }

      if (operatorAccounts.length === 1) {
        selectAndLaunchOperator(operatorAccounts[0]);
        return;
      }

      // If multiple operator accounts exist, let Admin pick which one to monitor
      setAvailableOperators(operatorAccounts);
      setShowOperatorSelectModal(true);
    } catch {
      navigate('/admin/employee-registration?tab=operators');
    }
  };

  const activeUser = useMemo(() => {
    const userRoleStr = String(user?.role || '').toLowerCase();
    if (isOperator) {
      if (user && (userRoleStr.includes('operator') || userRoleStr.includes('support'))) {
        return user;
      }
      try {
        const s = localStorage.getItem('charvik_user');
        const parsed = s ? JSON.parse(s) : null;
        const parsedRole = String(parsed?.role || '').toLowerCase();
        if (parsed && (parsedRole.includes('operator') || parsedRole.includes('support') || parsedRole.includes('manager'))) {
          if (!parsed.categories || !Array.isArray(parsed.categories) || parsed.categories.length === 0) {
            try {
              const rawCreds = localStorage.getItem('charvik_staff_credentials');
              if (rawCreds) {
                const list = JSON.parse(rawCreds);
                const found = (list || []).find((item: any) =>
                  String(item.id) === String(parsed.id) ||
                  String(item.email_or_username || '').toLowerCase() === String(parsed.email || parsed.email_or_username || '').toLowerCase()
                );
                if (found && Array.isArray(found.categories) && found.categories.length > 0) {
                  parsed.categories = found.categories;
                }
              }
            } catch { }
          }
          return parsed;
        }
      } catch { }
      return DEFAULT_OPERATOR;
    }
    if (isCaptain) {
      if (user && userRoleStr.includes('captain')) {
        return user;
      }
      try {
        const s = localStorage.getItem('charvik_user');
        const parsed = s ? JSON.parse(s) : null;
        const parsedRole = String(parsed?.role || '').toLowerCase();
        if (parsed && parsedRole.includes('captain')) {
          if (!parsed.categories || !Array.isArray(parsed.categories) || parsed.categories.length === 0) {
            try {
              const rawCreds = localStorage.getItem('charvik_staff_credentials');
              if (rawCreds) {
                const list = JSON.parse(rawCreds);
                const found = (list || []).find((item: any) =>
                  String(item.id) === String(parsed.id) ||
                  String(item.email_or_username || '').toLowerCase() === String(parsed.email || parsed.email_or_username || '').toLowerCase()
                );
                if (found && Array.isArray(found.categories) && found.categories.length > 0) {
                  parsed.categories = found.categories;
                }
              }
            } catch { }
          }
          return parsed;
        }
      } catch { }
      return { id: 2, name: 'Captain Lead', email: 'captain@charvik.com', role: 'Captain', categories: ['Dashboard'] };
    }
    if (user && userRoleStr.includes('admin')) {
      return user;
    }
    try {
      const s = localStorage.getItem('charvik_user');
      const parsed = s ? JSON.parse(s) : null;
      const parsedRole = String(parsed?.role || '').toLowerCase();
      if (parsed && parsedRole.includes('admin')) {
        return parsed;
      }
    } catch { }
    return DEFAULT_ADMIN;
  }, [user, isOperator, isCaptain]);

  const userRole = (activeUser?.role || '').toLowerCase();
  const isAdmin = !isOperator && !isCaptain && userRole.includes('admin');
  const isOperatorUser = isOperator || userRole.includes('support') || userRole.includes('operator') || userRole.includes('manager');
  const isCaptainUser = isCaptain || userRole.includes('captain');

  const isOperatorPortal = isOperator;
  const showCaptainNav = isCaptain || (isCaptainUser && !isAdmin && !location.pathname.startsWith('/admin'));

  // Filter adminNavItems by granular category & subtab permissions for non-superadmin users
  const filteredNavItems = useMemo(() => {
    if (isAdmin) {
      return adminNavItems;
    }

    let rawCats: string[] = [];
    if (Array.isArray(activeUser?.categories) && activeUser.categories.length > 0) {
      rawCats = activeUser.categories;
    } else if (typeof activeUser?.categories === 'string') {
      try {
        const parsed = JSON.parse(activeUser.categories);
        if (Array.isArray(parsed) && parsed.length > 0) rawCats = parsed;
      } catch { }
    }
    if (rawCats.length === 0 && Array.isArray(user?.categories) && user.categories.length > 0) {
      rawCats = user.categories;
    }
    if (rawCats.length === 0 && operatorCategories.length > 0) {
      rawCats = operatorCategories;
    }
    if (rawCats.length === 0) {
      rawCats = ['Dashboard'];
    }

    const normalizedCats = rawCats.map((c) => String(c).toLowerCase().trim());

    const mappedItems = adminNavItems
      .map((item) => {
        const itemLabelLower = (item.label || item.name || '').toLowerCase().trim();
        const hasParentDirectAccess = normalizedCats.includes(itemLabelLower);

        // Dashboard tab
        if (itemLabelLower === 'dashboard') {
          if (normalizedCats.includes('dashboard') || normalizedCats.length === 0) {
            return {
              ...item,
              route: isOperatorPortal
                ? '/operator/dashboard'
                : isCaptain
                  ? '/captain/dashboard'
                  : '/admin/dashboard',
              activeRoutes: ['/admin/dashboard', '/operator/dashboard', '/captain/dashboard']
            };
          }
          return null;
        }

        // Top-level categories with sub-items (e.g. Employee Management, Vehicle Maintenance, etc.)
        if (item.subItems && item.subItems.length > 0) {
          const allowedSubs = item.subItems
            .map((sub) => {
              const subLabelLower = sub.label.toLowerCase().trim();
              const isAllowed = normalizedCats.includes(subLabelLower) || hasParentDirectAccess;

              if (!isAllowed) return null;

              let targetRoute = sub.route;
              let targetActiveRoutes = sub.activeRoutes ? [...sub.activeRoutes] : [sub.route];

              if (isCaptain) {
                if (targetRoute === '/admin/captain-manager-registration') {
                  targetRoute = '/captain/dashboard';
                  targetActiveRoutes.push('/captain/dashboard');
                } else if (targetRoute === '/admin/employee-registration' || targetRoute === '/admin/employees') {
                  targetRoute = '/captain/dashboard';
                  targetActiveRoutes.push('/captain/dashboard');
                } else if (targetRoute === '/admin/tasks' || targetRoute === '/admin/trips') {
                  targetRoute = '/captain/dashboard';
                  targetActiveRoutes.push('/captain/dashboard');
                } else if (targetRoute === '/admin/daily-vehicle-checkup' || targetRoute === '/admin/bus-condition') {
                  targetRoute = '/captain/bus-condition';
                  targetActiveRoutes.push('/captain/bus-condition');
                } else if (targetRoute === '/admin/daily-kilometers' || targetRoute === '/admin/mileage-fueling') {
                  targetRoute = '/captain/daily-kilometers';
                  targetActiveRoutes.push('/captain/daily-kilometers');
                } else if (targetRoute === '/admin/maintenance-schedule') {
                  targetRoute = '/captain/maintenance-schedule';
                  targetActiveRoutes.push('/captain/maintenance-schedule');
                } else if (targetRoute === '/admin/complaints') {
                  targetRoute = '/captain/complaints';
                  targetActiveRoutes.push('/captain/complaints');
                } else if (targetRoute === '/admin/repairs') {
                  targetRoute = '/captain/complaints';
                  targetActiveRoutes.push('/captain/complaints');
                } else if (targetRoute === '/admin/buses' || targetRoute === '/admin/vehicles') {
                  targetRoute = '/captain/buses';
                  targetActiveRoutes.push('/captain/buses');
                } else if (targetRoute === '/admin/captain-audit') {
                  targetRoute = '/captain/audit-record';
                  targetActiveRoutes.push('/captain/audit-record');
                } else if (targetRoute.startsWith('/admin/')) {
                  targetRoute = targetRoute.replace(/^\/admin\//, '/captain/');
                  targetActiveRoutes = targetActiveRoutes.map(r => r.replace(/^\/admin\//, '/captain/'));
                }
              } else if (isOperatorPortal) {
                if (targetRoute === '/admin/captain-manager-registration') {
                  targetRoute = '/operator/captain-manager-registration';
                  targetActiveRoutes.push('/operator/captain-manager-registration');
                } else if (targetRoute === '/admin/employee-registration' || targetRoute === '/admin/employees') {
                  targetRoute = '/operator/employee-registration';
                  targetActiveRoutes.push('/operator/employee-registration', '/operator/employees');
                } else if (targetRoute === '/admin/tasks' || targetRoute === '/admin/trips' || targetRoute === '/admin/routes') {
                  targetRoute = '/operator/tasks';
                  targetActiveRoutes.push('/operator/tasks');
                } else if (targetRoute === '/admin/daily-vehicle-checkup' || targetRoute === '/admin/bus-condition') {
                  targetRoute = '/operator/bus-condition';
                  targetActiveRoutes.push('/operator/bus-condition');
                } else if (targetRoute === '/admin/daily-kilometers' || targetRoute === '/admin/mileage-fueling') {
                  targetRoute = '/operator/daily-kilometers';
                  targetActiveRoutes.push('/operator/daily-kilometers');
                } else if (targetRoute === '/admin/maintenance-schedule') {
                  targetRoute = '/operator/maintenance-schedule';
                  targetActiveRoutes.push('/operator/maintenance-schedule');
                } else if (targetRoute === '/admin/complaints') {
                  targetRoute = '/operator/complaints';
                  targetActiveRoutes.push('/operator/complaints');
                } else if (targetRoute === '/admin/repairs') {
                  targetRoute = '/operator/repairs';
                  targetActiveRoutes.push('/operator/repairs');
                } else if (targetRoute === '/admin/buses' || targetRoute === '/admin/vehicles') {
                  targetRoute = '/operator/buses';
                  targetActiveRoutes.push('/operator/buses');
                } else if (targetRoute === '/admin/captain-audit') {
                  targetRoute = '/operator/captain-audit';
                  targetActiveRoutes.push('/operator/captain-audit');
                } else if (targetRoute.startsWith('/admin/')) {
                  targetRoute = targetRoute.replace(/^\/admin\//, '/operator/');
                  targetActiveRoutes = targetActiveRoutes.map(r => r.replace(/^\/admin\//, '/operator/'));
                }
              }

              return {
                ...sub,
                route: targetRoute,
                activeRoutes: targetActiveRoutes
              };
            })
            .filter(Boolean) as NavSubItem[];

          if (allowedSubs.length > 0) {
            let parentRoute = allowedSubs[0].route;
            let parentActiveRoutes = item.activeRoutes ? [...item.activeRoutes] : [item.route];

            if (isCaptain) {
              parentRoute = allowedSubs[0].route;
              parentActiveRoutes = parentActiveRoutes.map(r => r.replace(/^\/admin\//, '/captain/'));
            } else if (isOperatorPortal) {
              parentRoute = allowedSubs[0].route;
              parentActiveRoutes = parentActiveRoutes.map(r => r.replace(/^\/admin\//, '/operator/'));
            }

            return {
              ...item,
              route: parentRoute,
              activeRoutes: parentActiveRoutes,
              subItems: allowedSubs
            };
          }
          return null;
        }

        // Single modules without sub-items (Service Partners, Website Inquiries, Donations, Chandrika Finance, Vyshnavi Travels)
        if (hasParentDirectAccess) {
          let targetRoute = item.route;
          let targetActive = item.activeRoutes ? [...item.activeRoutes] : [item.route];
          if (isCaptain) {
            targetRoute = targetRoute.replace(/^\/admin\//, '/captain/');
            targetActive = targetActive.map(r => r.replace(/^\/admin\//, '/captain/'));
          } else if (isOperatorPortal) {
            targetRoute = targetRoute.replace(/^\/admin\//, '/operator/');
            targetActive = targetActive.map(r => r.replace(/^\/admin\//, '/operator/'));
          }
          return {
            ...item,
            route: targetRoute,
            activeRoutes: targetActive
          };
        }

        return null;
      })
      .filter(Boolean) as NavItemLeaf[];

    return mappedItems;
  }, [adminNavItems, isAdmin, activeUser, user, operatorCategories, isOperatorPortal, isCaptain]);

  const navItems = filteredNavItems;

  // Active status helper
  const isTabActive = (item: NavItemLeaf) => {
    if (item.activeRoutes && item.activeRoutes.some((r) => location.pathname === r || location.pathname.startsWith(r + '/'))) {
      return true;
    }
    if (location.pathname === item.route || location.pathname.startsWith(item.route + '/')) {
      return true;
    }
    if (item.subItems) {
      return item.subItems.some((sub) => {
        if (sub.activeRoutes && sub.activeRoutes.some((r) => location.pathname === r || location.pathname.startsWith(r + '/'))) {
          return true;
        }
        const pureSub = sub.route.split('?')[0];
        return location.pathname === pureSub;
      });
    }
    return false;
  };

  const isSubActive = (sub: NavSubItem) => {
    if (sub.route.includes('?')) {
      const pureRoute = sub.route.split('?')[0];
      const query = sub.route.split('?')[1];
      return location.pathname === pureRoute && location.search.includes(query);
    }
    if (location.search && location.search !== '') {
      return false;
    }
    if (sub.activeRoutes && sub.activeRoutes.some((r) => {
      const pureR = r.split('?')[0];
      return location.pathname === pureR || location.pathname.startsWith(pureR + '/');
    })) {
      return true;
    }
    return location.pathname === sub.route;
  };

  // Click handler: opens subtabs flyout panel (NO inline pushing down!)
  const handleTabClick = (e: React.MouseEvent, item: NavItemLeaf) => {
    const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
    if (!hasSubItems) {
      setActiveFlyout(null);
      setIsMobileOpen(false);
      navigate(item.route);
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    // Toggle flyout popover menu to the right (exact match to video reference!)
    if (activeFlyout?.route === item.route) {
      setActiveFlyout(null);
    } else {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const popupHeight = Math.min((item.subItems?.length || 1) * 44 + 65, 520);
      const calculatedTop = Math.max(92, Math.min(rect.top - 6, window.innerHeight - popupHeight - 16));
      setActiveFlyout({
        route: item.route,
        item,
        top: calculatedTop,
        left: 88
      });
    }
  };

  const handleTabHover = (e: React.MouseEvent, item: NavItemLeaf) => {
    const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
    if (!hasSubItems) {
      setActiveFlyout(null);
      return;
    }
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const popupHeight = Math.min((item.subItems?.length || 1) * 44 + 65, 520);
    const calculatedTop = Math.max(92, Math.min(rect.top - 6, window.innerHeight - popupHeight - 16));
    setActiveFlyout({
      route: item.route,
      item,
      top: calculatedTop,
      left: 88
    });
  };

  return (
    <>
      {/* Mobile/Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className={`fixed inset-0 bg-slate-900/60 z-40 ${isPinned ? 'lg:hidden' : 'block'} backdrop-blur-xs transition-opacity`}
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar Drawer - Deep Navy background with vibrant colorful tabs matching user reference images */}
      <aside
        className={`fixed bottom-0 left-0 bg-[#0B1E3B] text-white flex flex-col transition-all duration-300 border-r border-[#152B4D] shadow-2xl w-[88px] ${isMobileOpen
          ? 'top-0 z-50 translate-x-0 shadow-2xl'
          : isVisible
            ? 'top-[100px] z-30 -translate-x-full lg:translate-x-0'
            : 'top-[100px] z-30 -translate-x-full'
          }`}
      >
        {/* Mobile Close Button (shown only on mobile drawer) */}
        {isMobileOpen && (
          <div className="lg:hidden p-2.5 border-b border-white/10 flex items-center justify-end">
            <button
              onClick={() => setIsMobileOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Close Menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Items List with generous top padding so Dashboard button is never covered */}
        <div className="flex-1 overflow-y-auto pt-4 pb-3 px-2 space-y-2 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isTabActive(item);
            const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
            const isFlyoutOpen = activeFlyout?.route === item.route;
            const activeGradient = item.activeGradient || 'bg-gradient-to-r from-blue-600 to-indigo-600';

            return (
              <div
                key={item.route}
                data-nav-item
                onClick={(e) => handleTabClick(e, item)}
                onMouseEnter={(e) => handleTabHover(e, item)}
                className={`w-full flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl transition-all cursor-pointer group relative ${active || isFlyoutOpen
                  ? `${activeGradient} text-white shadow-lg shadow-black/30 scale-[1.02]`
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
              >
                {item.imageSrc ? (
                  <div className="h-6 max-w-[72px] flex items-center justify-center mb-1">
                    <img
                      src={item.imageSrc}
                      alt={item.label}
                      className="max-h-6 max-w-[70px] object-contain rounded bg-white/95 px-1 py-0.5 transition-transform group-hover:scale-105 shadow-2xs"
                    />
                  </div>
                ) : (
                  <Icon
                    className={`w-5 h-5 mb-1 transition-transform group-hover:scale-110 ${active || isFlyoutOpen ? 'text-white' : item.iconColor || 'text-sky-400'
                      }`}
                  />
                )}
                <span className={`text-[10px] font-bold text-center leading-tight line-clamp-2 max-w-[76px] ${active || isFlyoutOpen ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                  {item.label}
                </span>
                {hasSubItems && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-1 ${active || isFlyoutOpen ? 'bg-white shadow-xs' : 'bg-sky-400'
                      }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Area: Actions (Deep Navy Rail Footer) */}
        <div className="p-1.5 border-t border-[#152B4D] bg-[#07152B] shrink-0 flex flex-col items-center space-y-1.5">
          {/* Operator Mode: Return to Admin Dashboard */}
          {isOperator ? (
            <button
              onClick={handleReturnToAdmin}
              className="w-full flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-sm transition-all cursor-pointer group"
              title="Return to Admin Dashboard"
            >
              <ArrowLeft className="w-5 h-5 mb-1 text-white group-hover:-translate-x-0.5 transition-transform" />
              <span className="text-[10px] font-extrabold text-center leading-tight text-white">
                Admin Dash
              </span>
            </button>
          ) : !isCaptain ? (
            /* Admin Mode: View Operator Dashboard */
            <button
              onClick={handleOpenOperator}
              className="w-full flex flex-col items-center justify-center py-2 px-1 rounded-xl border border-white/10 bg-white/5 hover:bg-white/15 text-slate-200 shadow-xs transition-all cursor-pointer group"
              title="View Operator Dashboard"
            >
              <ShieldCheck className="w-5 h-5 mb-1 text-sky-400 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold text-center leading-tight text-slate-200">
                Operator
              </span>
            </button>
          ) : null}

          {/* View Public Website (Always accessible) */}
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex flex-col items-center justify-center py-2 px-1 rounded-xl border border-white/10 bg-white/5 hover:bg-white/15 text-slate-200 shadow-xs transition-all cursor-pointer group"
            title="View Public Website"
          >
            <ExternalLink className="w-5 h-5 mb-1 text-emerald-400 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold text-center leading-tight text-slate-200">
              Public Site
            </span>
          </Link>

          {/* Sign Out (Vibrant Red Pill matching screenshots) */}
          <button
            onClick={handleLogout}
            className="w-full flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white shadow-md shadow-red-900/40 transition-all cursor-pointer group"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4 mb-0.5 text-white group-hover:scale-110 transition-transform" />
            <span className="text-[9px] font-black text-center leading-tight text-white">
              Sign Out
            </span>
          </button>
        </div>
      </aside>

      {/* Subtabs Menu - Clean rounded white card with left triangle arrow matching Image 7 & 8 */}
      {activeFlyout && (
        <div
          data-flyout-container
          style={{ top: `${activeFlyout.top}px`, left: '96px' }}
          className="fixed z-[9999] bg-white text-slate-800 py-2.5 px-2 min-w-[220px] max-w-[280px] rounded-2xl shadow-2xl border border-slate-100 animate-fadeIn before:content-[''] before:absolute before:top-4 before:-left-2 before:w-0 before:h-0 before:border-y-8 before:border-y-transparent before:border-r-8 before:border-r-white"
        >
          {/* Subtabs List - Seamless list of navigation links with distinct vibrant icon colors */}
          <div className="flex flex-col space-y-1">
            {activeFlyout.item.subItems?.map((sub) => {
              const SubIcon = sub.icon;
              const subActive = isSubActive(sub);

              return (
                <NavLink
                  key={sub.route}
                  to={sub.route}
                  onClick={() => {
                    setActiveFlyout(null);
                    setIsMobileOpen(false);
                  }}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all group ${subActive
                    ? 'bg-blue-50 text-blue-700 font-bold shadow-xs'
                    : 'text-slate-800 hover:bg-slate-50 hover:text-blue-600'
                    }`}
                >
                  <SubIcon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${sub.iconColor || 'text-blue-600'}`} />
                  <span className="truncate">{sub.label}</span>
                </NavLink>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-lg px-2 py-1.5 flex justify-around items-center">
        <NavLink
          to={isCaptain ? '/captain/dashboard' : isOperator ? '/operator/dashboard' : '/admin/dashboard'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all ${isActive
              ? 'border-2 border-blue-600 bg-blue-50 text-blue-700 font-bold'
              : 'text-slate-500 hover:text-slate-800'
            }`
          }
        >
          <LayoutGrid className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] font-bold">Dash</span>
        </NavLink>

        <NavLink
          to={isCaptain ? '/captain/buses' : isOperator ? '/operator/employee-registration' : '/admin/employee-registration'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all ${isActive
              ? 'border-2 border-blue-600 bg-blue-50 text-blue-700 font-bold'
              : 'text-slate-500 hover:text-slate-800'
            }`
          }
        >
          <Users className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] font-bold">Staff</span>
        </NavLink>

        <NavLink
          to={isCaptain ? '/captain/buses' : isOperator ? '/operator/buses' : '/admin/vehicles'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all ${isActive
              ? 'border-2 border-blue-600 bg-blue-50 text-blue-700 font-bold'
              : 'text-slate-500 hover:text-slate-800'
            }`
          }
        >
          <Truck className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] font-bold">Vehicles</span>
        </NavLink>

        <NavLink
          to={isCaptain ? '/captain/daily-kilometers' : isOperator ? '/operator/daily-kilometers' : '/admin/mileage-fueling'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all ${isActive
              ? 'border-2 border-blue-600 bg-blue-50 text-blue-700 font-bold'
              : 'text-slate-500 hover:text-slate-800'
            }`
          }
        >
          <Fuel className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] font-bold">Fuel</span>
        </NavLink>

        <button
          onClick={() => setIsMobileOpen(true)}
          className="flex flex-col items-center justify-center py-1 px-3 rounded-xl text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
        >
          <span className="text-base leading-none mb-1 font-black">•••</span>
          <span className="text-[10px] font-bold">More</span>
        </button>
      </div>

      {/* Operator Account Selection Modal for Admin */}
      {showOperatorSelectModal && (
        <Modal
          isOpen={showOperatorSelectModal}
          onClose={() => setShowOperatorSelectModal(false)}
          title="Select Operator Dashboard to Monitor"
          subtitle="Choose which operator dashboard you want to inspect"
          maxWidth="max-w-md"
        >
          <div className="space-y-3 py-1">
            {availableOperators.map((op) => {
              const cats = Array.isArray(op.categories) ? op.categories : ['Dashboard'];
              return (
                <div
                  key={op.id}
                  className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/50 hover:border-blue-300 transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-bold text-sm flex items-center justify-center shrink-0">
                      {(op.name || 'OP').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-[#142B4A] truncate">{op.name}</h4>
                      <p className="text-xs text-slate-500 font-mono truncate">{op.email_or_username || op.phone_number}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          {cats.length} Categories: {cats.slice(0, 2).join(', ')}{cats.length > 2 ? ` +${cats.length - 2}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => selectAndLaunchOperator(op)}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-all cursor-pointer shrink-0"
                  >
                    Monitor →
                  </button>
                </div>
              );
            })}
          </div>
        </Modal>
      )}
    </>
  );
};
