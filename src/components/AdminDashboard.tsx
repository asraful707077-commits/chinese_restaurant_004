import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Globe,
  KeyRound,
  LogOut,
  Mail,
  Menu,
  Moon,
  RefreshCcw,
  Search,
  Send,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import type {
  AdminNotification,
  AdminOverviewData,
  AdminRole,
  CategoryMeta,
  CmsSiteConfig,
  DashboardWidgetConfig,
  MediaAsset,
  MenuItem,
  PermissionKey,
  ResolvedTimeTheme,
  RestaurantSettings,
} from '../types';
import { apiRequest, getAdminToken, setAdminToken } from '../lib/api';
import { ADMIN_NAV_GROUPS, ROLE_LABELS, type NavItemDef } from './admin/adminNav';
import { OverviewModule } from './admin/OverviewModule';
import { OperationsModule } from './admin/OperationsModule';
import { CatalogInventoryModule } from './admin/CatalogInventoryModule';
import { CustomersMarketingModule } from './admin/CustomersMarketingModule';
import { CmsStudioModule } from './admin/CmsStudioModule';
import { DesignStudioModule } from './admin/DesignStudioModule';
import { FinanceSystemModule } from './admin/FinanceSystemModule';

interface AdminDashboardProps {
  menu: MenuItem[];
  categories: CategoryMeta[];
  settings: RestaurantSettings;
  onExit: () => void;
  onDataMutated: () => void;
}

interface AdminMe {
  id: string;
  name: string;
  email: string;
  adminRole: AdminRole;
  permissions: PermissionKey[];
}

interface CmsResponse {
  draft: CmsSiteConfig;
  published: CmsSiteConfig;
  hasUnpublishedChanges: boolean;
  versions: { id: string; version: number; label: string; author: string; createdAt: string }[];
  mediaLibrary: MediaAsset[];
}

interface ToastItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
}

const OVERVIEW_IDS = new Set(['dashboard', 'analytics', 'reports', 'activity-logs']);
const OPERATIONS_IDS = new Set([
  'live-orders',
  'all-orders',
  'order-history',
  'kitchen',
  'delivery',
  'tables',
  'reservations',
]);
const CATALOG_IDS = new Set([
  'all-dishes',
  'add-dish',
  'categories',
  'ingredients',
  'variations',
  'addons',
  'inventory',
  'availability',
  'featured-dishes',
]);
const CUSTOMER_MARKETING_IDS = new Set([
  'customer-directory',
  'customer-profiles',
  'customer-segments',
  'customer-feedback',
  'reviews',
  'promotions',
  'coupons',
  'campaigns',
  'loyalty',
  'newsletter',
]);
const CMS_IDS = new Set([
  'homepage-builder',
  'header-nav',
  'hero-manager',
  'page-manager',
  'section-manager',
  'food-showcase',
  'gallery-manager',
  'testimonials-manager',
  'footer-manager',
  'popup-manager',
  'seo-manager',
  'media-library',
]);
const DESIGN_IDS = new Set([
  'global-palette',
  'typography',
  'theme-manager',
  'theme-morning',
  'theme-afternoon',
  'theme-evening',
  'theme-night',
  'shape-radius',
  'button-styles',
  'card-settings',
  'animation-settings',
  'layout-config',
]);

function mapEntityRouteToSection(entityRoute?: string): string | null {
  if (!entityRoute) return null;
  if (entityRoute.startsWith('order')) return 'live-orders';
  if (entityRoute.startsWith('res')) return 'reservations';
  if (entityRoute.startsWith('inv')) return 'inventory';
  if (entityRoute.startsWith('rev')) return 'reviews';
  if (entityRoute.startsWith('cms')) return 'homepage-builder';
  if (ADMIN_NAV_GROUPS.some((g) => g.items.some((i) => i.id === entityRoute))) return entityRoute;
  return null;
}

export function AdminDashboard({
  menu,
  categories,
  settings,
  onExit,
  onDataMutated,
}: AdminDashboardProps) {
  const [token, setTokenState] = useState<string | null>(() => getAdminToken());
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [loginMode, setLoginMode] = useState<'passcode' | 'staff'>('passcode');
  const [staffEmail, setStaffEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [me, setMe] = useState<AdminMe | null>(null);
  const [dark, setDark] = useState(false);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(ADMIN_NAV_GROUPS.map((g) => [g.id, true]))
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [cmsState, setCmsState] = useState<CmsResponse | null>(null);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveConnected, setLiveConnected] = useState(false);
  const [liveTick, setLiveTick] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const pushToast = useCallback((title: string, message: string, type: ToastItem['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, title, message, type }, ...prev].slice(0, 4));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  // Check admin configuration status on mount
  useEffect(() => {
    let active = true;
    apiRequest<{ configured: boolean }>('/api/auth/admin/status')
      .then((res) => {
        if (active) setConfigured(res.configured);
      })
      .catch(() => {
        if (active) setConfigured(true);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Close popovers on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setQuickOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const canAccess = useCallback(
    (perm?: PermissionKey) => {
      if (!perm) return true;
      if (!me) return true;
      if (me.adminRole === 'super_admin') return true;
      return me.permissions.includes(perm);
    },
    [me]
  );

  const visibleGroups = useMemo(() => {
    return ADMIN_NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((item) => canAccess(item.permission)),
    })).filter((g) => g.items.length > 0);
  }, [canAccess]);

  const flatVisibleItems = useMemo(() => {
    return visibleGroups.flatMap((g) =>
      g.items.map((item) => ({ ...item, groupLabel: g.label }))
    );
  }, [visibleGroups]);

  const activeNavMeta = useMemo(() => {
    for (const g of ADMIN_NAV_GROUPS) {
      const found = g.items.find((i) => i.id === activeSection);
      if (found) return { group: g.label, item: found };
    }
    return { group: 'Overview', item: ADMIN_NAV_GROUPS[0].items[0] };
  }, [activeSection]);

  const quickResults = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return flatVisibleItems.slice(0, 8);
    return flatVisibleItems
      .filter((i) => i.label.toLowerCase().includes(q) || i.groupLabel.toLowerCase().includes(q))
      .slice(0, 10);
  }, [flatVisibleItems, quickQuery]);

  const loadOverview = useCallback(async () => {
    if (!getAdminToken()) return;
    try {
      const data = await apiRequest<AdminOverviewData>('/api/admin/overview', { useAdminToken: true });
      setOverview(data);
    } catch {
      // handled gracefully
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!getAdminToken()) return;
    try {
      const data = await apiRequest<{ notifications: AdminNotification[]; unreadCount: number }>(
        '/api/admin/notifications',
        { useAdminToken: true }
      );
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // handled gracefully
    }
  }, []);

  const loadCms = useCallback(async () => {
    if (!getAdminToken()) return;
    try {
      const data = await apiRequest<CmsResponse>('/api/admin/cms', { useAdminToken: true });
      setCmsState(data);
    } catch {
      // user may lack cms.view permission
    }
  }, []);

  const handleSignOut = useCallback(() => {
    setAdminToken(null);
    setTokenState(null);
    setMe(null);
    setOverview(null);
    setCmsState(null);
    setNotifications([]);
    setUnreadCount(0);
    setLiveConnected(false);
  }, []);

  // Load workspace profile & data once authenticated
  useEffect(() => {
    if (!token) return;
    let active = true;
    setAdminToken(token);

    apiRequest<{ user: AdminMe }>('/api/admin/me', { useAdminToken: true })
      .then((res) => {
        if (!active) return;
        setMe(res.user);
        loadOverview();
        loadNotifications();
        if (res.user.adminRole === 'super_admin' || res.user.permissions.includes('cms.view')) {
          loadCms();
        }
      })
      .catch(() => {
        if (active) handleSignOut();
      });

    return () => {
      active = false;
    };
  }, [token, loadOverview, loadNotifications, loadCms, handleSignOut]);

  // Real-time SSE stream via fetch + ReadableStream (Bearer header, no URL tokens)
  useEffect(() => {
    if (!token) return;
    const ctrl = new AbortController();
    let closed = false;

    const connect = async () => {
      try {
        const res = await fetch('/api/admin/stream', {
          headers: { Authorization: `Bearer ${token}` },
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) {
          if (!closed) setLiveConnected(false);
          return;
        }
        if (!closed) setLiveConnected(true);
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!closed) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() || '';

          for (const block of blocks) {
            const lines = block.split('\n');
            let eventType = 'message';
            let dataStr = '';
            for (const line of lines) {
              if (line.startsWith('event:')) eventType = line.slice(6).trim();
              else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
            }
            if (!dataStr) continue;
            let payload: Record<string, unknown> = {};
            try {
              payload = JSON.parse(dataStr);
            } catch {
              payload = {};
            }

            if (eventType === 'new_order') {
              setLiveTick((t) => t + 1);
              loadOverview();
              loadNotifications();
              const orderCode = typeof payload.orderNumber === 'string' ? payload.orderNumber : 'New Order';
              const customer = typeof payload.customerName === 'string' ? payload.customerName : 'Guest';
              pushToast('Incoming Order', `${orderCode} received from ${customer}`, 'success');
            } else if (eventType === 'order_updated') {
              setLiveTick((t) => t + 1);
              loadOverview();
            } else if (eventType === 'new_reservation') {
              setLiveTick((t) => t + 1);
              loadOverview();
              loadNotifications();
              const guest = typeof payload.guestName === 'string' ? payload.guestName : 'Guest';
              pushToast('New Reservation', `Table request from ${guest}`, 'info');
            } else if (eventType === 'notification') {
              loadNotifications();
            } else if (eventType === 'cms_published') {
              loadCms();
              onDataMutated();
            }
          }
        }
      } catch {
        // stream aborted or closed
      } finally {
        if (!closed) setLiveConnected(false);
      }
    };

    connect();
    return () => {
      closed = true;
      ctrl.abort();
      setLiveConnected(false);
    };
  }, [token, loadOverview, loadNotifications, loadCms, onDataMutated, pushToast]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!configured && password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      if (!configured) {
        const res = await apiRequest<{ token: string; user: AdminMe }>('/api/auth/admin/bootstrap', {
          method: 'POST',
          body: JSON.stringify({ password }),
        });
        setAdminToken(res.token);
        setConfigured(true);
        setTokenState(res.token);
        setMe(res.user);
      } else {
        const body =
          loginMode === 'staff' ? { email: staffEmail.trim(), password } : { password };
        const res = await apiRequest<{ token: string; user: AdminMe }>('/api/auth/admin/login', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        setAdminToken(res.token);
        setTokenState(res.token);
        setMe(res.user);
      }
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const navigateSection = (id: string) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
    setQuickOpen(false);
    setQuickQuery('');
    const parent = ADMIN_NAV_GROUPS.find((g) => g.items.some((i) => i.id === id));
    if (parent) {
      setExpandedGroups((prev) => ({ ...prev, [parent.id]: true }));
    }
  };

  const handleSaveWidgets = async (next: DashboardWidgetConfig[]) => {
    await apiRequest('/api/admin/dashboard-layout', {
      method: 'PUT',
      useAdminToken: true,
      body: JSON.stringify({ layout: next }),
    });
    setCmsState((prev) =>
      prev
        ? {
            ...prev,
            draft: { ...prev.draft, dashboardLayout: next },
            published: { ...prev.published, dashboardLayout: next },
          }
        : prev
    );
    pushToast('Dashboard Saved', 'Your widget layout has been updated.', 'success');
  };

  const handleUpdateDraft = async (next: CmsSiteConfig) => {
    const res = await apiRequest<{ draft: CmsSiteConfig; hasUnpublishedChanges: boolean }>(
      '/api/admin/cms/draft',
      {
        method: 'PUT',
        useAdminToken: true,
        body: JSON.stringify(next),
      }
    );
    setCmsState((prev) =>
      prev
        ? { ...prev, draft: res.draft, hasUnpublishedChanges: res.hasUnpublishedChanges }
        : prev
    );
  };

  const handlePublishCms = async (label: string) => {
    setPublishing(true);
    try {
      await apiRequest('/api/admin/cms/publish', {
        method: 'POST',
        useAdminToken: true,
        body: JSON.stringify({ label }),
      });
      await loadCms();
      onDataMutated();
      pushToast('Website Published', 'Live storefront now reflects your latest changes.', 'success');
    } catch (err) {
      pushToast('Publish Failed', err instanceof Error ? err.message : 'Check permissions.', 'warning');
    } finally {
      setPublishing(false);
    }
  };

  const handleResetTheme = async (themeKey: ResolvedTimeTheme | 'all') => {
    await apiRequest('/api/admin/cms/reset-theme', {
      method: 'POST',
      useAdminToken: true,
      body: JSON.stringify({ themeKey }),
    });
    await loadCms();
    pushToast('Theme Reset', `Restored ${themeKey} tokens to defaults in draft.`, 'info');
  };

  const handleRestoreVersion = async (versionId: string) => {
    await apiRequest(`/api/admin/cms/versions/${versionId}/restore`, {
      method: 'POST',
      useAdminToken: true,
    });
    await loadCms();
    pushToast('Version Loaded', 'Snapshot restored into draft. Publish to push live.', 'info');
  };

  const handleMarkRead = async (id: string) => {
    await apiRequest(`/api/admin/notifications/${id}/read`, {
      method: 'PATCH',
      useAdminToken: true,
    });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const handleMarkAllRead = async () => {
    await apiRequest('/api/admin/notifications/read-all', {
      method: 'POST',
      useAdminToken: true,
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const handleMutated = useCallback(() => {
    loadOverview();
    onDataMutated();
  }, [loadOverview, onDataMutated]);

  const handleRefreshAll = () => {
    loadOverview();
    loadNotifications();
    loadCms();
    setLiveTick((t) => t + 1);
  };

  // Unauthenticated sign-in / first-run setup screen
  if (!token) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <header className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-slate-950 font-bold text-sm">
              青
            </div>
            <div>
              <div className="text-sm font-semibold tracking-wide text-white">Qīnglín Operations</div>
              <div className="text-[11px] text-slate-400">Restaurant Management Suite</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-4 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Website
          </button>
        </header>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-7 shadow-2xl">
            <div className="flex items-center gap-3 mb-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-white">
                  {configured ? 'Admin Console Sign In' : 'Initialize Admin Access'}
                </h1>
                <p className="text-xs text-slate-400">
                  {configured
                    ? 'Authenticate to manage operations, analytics, CMS, and finance.'
                    : 'Set your Super Admin password to claim this management suite.'}
                </p>
              </div>
            </div>

            {statusLoading ? (
              <div className="py-10 text-center text-xs text-slate-400">Checking security configuration...</div>
            ) : (
              <>
                {configured && (
                  <div className="mb-5 grid grid-cols-2 rounded-full bg-slate-950 p-1 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMode('passcode');
                        setAuthError('');
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition-colors ${
                        loginMode === 'passcode'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Super Admin
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMode('staff');
                        setAuthError('');
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition-colors ${
                        loginMode === 'staff'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Staff Account
                    </button>
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-4">
                  {configured && loginMode === 'staff' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Staff Email</label>
                      <input
                        type="email"
                        required
                        value={staffEmail}
                        onChange={(e) => setStaffEmail(e.target.value)}
                        placeholder="manager@qinglinhouse.com"
                        className="w-full h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      {configured ? 'Password' : 'Create Super Admin Password (min 8 chars)'}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={configured ? 1 : 8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={configured ? 'Enter password' : 'Strong passphrase'}
                      className="w-full h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  {!configured && (
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Confirm Password</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat passphrase"
                        className="w-full h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}

                  {authError && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                      {authError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-sm font-semibold text-white transition-colors"
                  >
                    {authBusy
                      ? 'Authenticating...'
                      : configured
                        ? 'Enter Operations Suite'
                        : 'Create Admin Account'}
                  </button>
                </form>

                <p className="mt-5 text-center text-[11px] text-slate-500">
                  Protected with session-scoped bearer tokens and role-based permissions.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className={`flex items-center justify-between px-4 py-4 border-b ${dark ? 'border-slate-800' : 'border-slate-200'}`}>
        <button
          type="button"
          onClick={() => navigateSection('dashboard')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white text-sm font-bold">
            青
          </div>
          <div className="min-w-0">
            <div className={`truncate text-sm font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>
              Qīnglín Suite
            </div>
            <div className={`truncate text-[10px] font-medium uppercase tracking-wider ${dark ? 'text-emerald-400' : 'text-emerald-700'}`}>
              Operations &amp; CMS
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800/40"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
        {visibleGroups.map((group) => {
          const isOpen = expandedGroups[group.id] !== false;
          return (
            <div key={group.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => setExpandedGroups((prev) => ({ ...prev, [group.id]: !isOpen }))}
                className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                  dark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>{group.label}</span>
                {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              </button>
              {isOpen && (
                <div className="space-y-0.5 pl-0.5">
                  {group.items.map((item: NavItemDef) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    const badge =
                      item.id === 'live-orders' && (overview?.metrics.pendingOrders || 0) > 0
                        ? overview!.metrics.pendingOrders
                        : item.id === 'inventory' && (overview?.metrics.lowStockCount || 0) > 0
                          ? overview!.metrics.lowStockCount
                          : 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateSection(item.id)}
                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                          active
                            ? dark
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-emerald-600 text-white shadow-sm'
                            : dark
                              ? 'text-slate-300 hover:bg-slate-800/80 border border-transparent'
                              : 'text-slate-700 hover:bg-slate-100 border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {badge > 0 && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                              active && !dark
                                ? 'bg-white/25 text-white'
                                : item.id === 'inventory'
                                  ? 'bg-amber-500/20 text-amber-600'
                                  : 'bg-emerald-500/20 text-emerald-600'
                            }`}
                          >
                            {badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className={`border-t p-3 space-y-2 ${dark ? 'border-slate-800' : 'border-slate-200'}`}>
        <div className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 ${dark ? 'bg-slate-900' : 'bg-slate-100'}`}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
            {(me?.name || 'A').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className={`truncate text-xs font-semibold ${dark ? 'text-white' : 'text-slate-900'}`}>
              {me?.name || 'Restaurant Director'}
            </div>
            <div className={`truncate text-[10px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              {me ? ROLE_LABELS[me.adminRole] : 'Super Admin'}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onExit}
            className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-medium transition-colors ${
              dark
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Live Site
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-medium transition-colors ${
              dark
                ? 'border-rose-500/30 text-rose-300 hover:bg-rose-500/10'
                : 'border-rose-200 text-rose-700 hover:bg-rose-50'
            }`}
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  const renderModule = () => {
    if (OVERVIEW_IDS.has(activeSection)) {
      return (
        <OverviewModule
          section={activeSection}
          dark={dark}
          overview={overview}
          widgets={cmsState?.draft.dashboardLayout || []}
          onSaveWidgets={handleSaveWidgets}
          onNavigate={navigateSection}
        />
      );
    }
    if (OPERATIONS_IDS.has(activeSection)) {
      return (
        <OperationsModule
          section={activeSection}
          dark={dark}
          liveTick={liveTick}
          onMutated={handleMutated}
        />
      );
    }
    if (CATALOG_IDS.has(activeSection)) {
      return (
        <CatalogInventoryModule
          section={activeSection}
          dark={dark}
          menu={menu}
          categories={categories}
          onMutated={handleMutated}
        />
      );
    }
    if (CUSTOMER_MARKETING_IDS.has(activeSection)) {
      return <CustomersMarketingModule section={activeSection} dark={dark} />;
    }
    if (CMS_IDS.has(activeSection)) {
      if (!cmsState) {
        return (
          <div className={`rounded-2xl border p-8 text-center text-sm ${dark ? 'border-slate-800 bg-slate-900 text-slate-400' : 'border-slate-200 bg-white text-slate-500'}`}>
            Loading CMS studio (or your role does not have CMS view permissions).
          </div>
        );
      }
      return (
        <CmsStudioModule
          section={activeSection}
          dark={dark}
          draft={cmsState.draft}
          mediaLibrary={cmsState.mediaLibrary}
          versions={cmsState.versions}
          hasUnpublishedChanges={cmsState.hasUnpublishedChanges}
          onUpdateDraft={handleUpdateDraft}
          onPublish={handlePublishCms}
          onRestoreVersion={handleRestoreVersion}
          onMediaChanged={loadCms}
        />
      );
    }
    if (DESIGN_IDS.has(activeSection)) {
      if (!cmsState) {
        return (
          <div className={`rounded-2xl border p-8 text-center text-sm ${dark ? 'border-slate-800 bg-slate-900 text-slate-400' : 'border-slate-200 bg-white text-slate-500'}`}>
            Loading Design Studio (or your role does not have design permissions).
          </div>
        );
      }
      return (
        <DesignStudioModule
          section={activeSection}
          dark={dark}
          draft={cmsState.draft}
          hasUnpublishedChanges={cmsState.hasUnpublishedChanges}
          onUpdateDraft={handleUpdateDraft}
          onPublish={handlePublishCms}
          onResetTheme={handleResetTheme}
        />
      );
    }
    return (
      <FinanceSystemModule
        section={activeSection}
        dark={dark}
        settings={settings}
        onSettingsSaved={handleMutated}
      />
    );
  };

  return (
    <div className={`min-h-screen flex ${dark ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r ${
          dark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-white'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
          <aside className={`relative z-10 w-72 max-w-[85vw] h-full border-r ${dark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-white'}`}>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Command Bar */}
        <header
          className={`sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b px-4 sm:px-6 backdrop-blur-md ${
            dark ? 'border-slate-800 bg-slate-950/90' : 'border-slate-200 bg-white/90'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className={`lg:hidden rounded-xl border p-2 ${dark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-700'}`}
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className={`text-[10px] font-semibold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                {activeNavMeta.group}
              </div>
              <h1 className="truncate text-sm sm:text-base font-bold leading-tight">
                {activeNavMeta.item.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Jump Search */}
            <div ref={searchRef} className="relative hidden md:block w-56 lg:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={quickQuery}
                onFocus={() => setQuickOpen(true)}
                onChange={(e) => {
                  setQuickQuery(e.target.value);
                  setQuickOpen(true);
                }}
                placeholder="Jump to tool..."
                className={`h-9 w-full rounded-full border pl-9 pr-3 text-xs focus:border-emerald-500 focus:outline-none ${
                  dark
                    ? 'border-slate-800 bg-slate-900 text-slate-100 placeholder:text-slate-500'
                    : 'border-slate-200 bg-slate-100 text-slate-900 placeholder:text-slate-400'
                }`}
              />
              {quickOpen && quickResults.length > 0 && (
                <div
                  className={`absolute right-0 mt-2 w-72 rounded-2xl border p-1.5 shadow-xl z-40 ${
                    dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'
                  }`}
                >
                  {quickResults.map((res) => {
                    const RIcon = res.icon;
                    return (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => navigateSection(res.id)}
                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs ${
                          dark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-800'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <RIcon className="h-3.5 w-3.5 text-emerald-500" />
                          <span className="font-medium">{res.label}</span>
                        </span>
                        <span className="text-[10px] text-slate-400">{res.groupLabel}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Unpublished Draft Publish Action */}
            {cmsState?.hasUnpublishedChanges && canAccess('cms.publish') && (
              <button
                type="button"
                disabled={publishing}
                onClick={() => handlePublishCms(`Publish ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60 transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
                {publishing ? 'Publishing...' : 'Publish Draft'}
              </button>
            )}

            {/* Live Stream Indicator */}
            <div
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                liveConnected
                  ? dark
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : dark
                    ? 'border-slate-700 bg-slate-900 text-slate-400'
                    : 'border-slate-200 bg-slate-100 text-slate-500'
              }`}
              title={liveConnected ? 'Real-time order stream active' : 'Reconnecting live stream'}
            >
              <span className={`h-2 w-2 rounded-full ${liveConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              <span>{liveConnected ? 'Live' : 'Sync'}</span>
            </div>

            <button
              type="button"
              onClick={handleRefreshAll}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                dark ? 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
              title="Refresh data"
            >
              <RefreshCcw className="h-4 w-4" />
            </button>

            {/* Theme Toggle (Admin UI independent of customer site) */}
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                dark ? 'border-slate-800 bg-slate-900 text-amber-300 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
              title="Toggle admin light/dark mode"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                  dark ? 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div
                  className={`absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border shadow-2xl z-40 overflow-hidden ${
                    dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className={`flex items-center justify-between px-4 py-3 border-b ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                    <span className="text-xs font-semibold">Notifications ({unreadCount} unread)</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-200/50 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">No notifications yet.</div>
                    ) : (
                      notifications.slice(0, 15).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.read) handleMarkRead(n.id);
                            const dest = mapEntityRouteToSection(n.entityRoute);
                            if (dest) navigateSection(dest);
                            setNotifOpen(false);
                          }}
                          className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors ${
                            dark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
                          } ${n.read ? 'opacity-65' : ''}`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              n.read ? 'bg-slate-400' : n.severity === 'critical' ? 'bg-rose-500' : n.severity === 'warning' ? 'bg-amber-500' : n.severity === 'success' ? 'bg-emerald-500' : 'bg-indigo-500'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold">{n.title}</div>
                            <div className={`text-[11px] mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                              {n.message}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-1">
                              {new Date(n.createdAt).toLocaleString()}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onExit}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-slate-900 dark:bg-white px-3.5 py-1.5 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
            >
              <Globe className="h-3.5 w-3.5" />
              View Site
            </button>
          </div>
        </header>

        {/* Active Module Workspace */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {renderModule()}
        </main>
      </div>

      {/* Live Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-2xl border p-3.5 shadow-xl backdrop-blur-md flex items-start justify-between gap-2 ${
                dark ? 'border-slate-700 bg-slate-900/95 text-slate-100' : 'border-slate-200 bg-white/95 text-slate-900'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      t.type === 'success' ? 'bg-emerald-500' : t.type === 'warning' ? 'bg-amber-500' : 'bg-indigo-500'
                    }`}
                  />
                  {t.title}
                </div>
                <div className={`text-[11px] mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {t.message}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
