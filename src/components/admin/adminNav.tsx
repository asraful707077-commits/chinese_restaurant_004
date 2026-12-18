import type { ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  CalendarDays,
  ChefHat,
  Clock,
  CreditCard,
  Database,
  DollarSign,
  Download,
  FileBarChart2,
  FileText,
  FolderOpen,
  Globe,
  History,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LayoutPanelTop,
  Lock,
  Mail,
  Megaphone,
  MessageSquare,
  Moon,
  Palette,
  Percent,
  PlusCircle,
  Receipt,
  RefreshCcw,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Sliders,
  Sparkles,
  Star,
  Store,
  Sun,
  Sunset,
  Tag,
  Truck,
  Type,
  UserCog,
  Users,
  UtensilsCrossed,
  Wallet,
  CloudSun,
  Award,
  CheckCircle2,
  Grid2x2,
  ListChecks,
  SlidersHorizontal,
  Share2,
} from 'lucide-react';
import type { AdminRole, PermissionKey } from '../../types';

export interface NavItemDef {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
  permission?: PermissionKey;
}

export interface NavGroupDef {
  id: string;
  label: string;
  items: NavItemDef[];
}

export const ADMIN_NAV_GROUPS: NavGroupDef[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard.view' },
      { id: 'analytics', label: 'Analytics', icon: BarChart3, permission: 'analytics.view' },
      { id: 'reports', label: 'Reports', icon: FileBarChart2, permission: 'reports.export' },
      { id: 'activity-logs', label: 'Activity Logs', icon: History, permission: 'audit.view' },
    ],
  },
  {
    id: 'operations',
    label: 'Restaurant Operations',
    items: [
      { id: 'live-orders', label: 'Live Orders', icon: Activity, permission: 'orders.view' },
      { id: 'all-orders', label: 'All Orders', icon: ShoppingBag, permission: 'orders.view' },
      { id: 'order-history', label: 'Order History', icon: Clock, permission: 'orders.view' },
      { id: 'kitchen', label: 'Kitchen Management', icon: ChefHat, permission: 'kitchen.manage' },
      { id: 'delivery', label: 'Delivery Management', icon: Truck, permission: 'delivery.manage' },
      { id: 'tables', label: 'Table Management', icon: Grid2x2, permission: 'tables.manage' },
      { id: 'reservations', label: 'Reservations', icon: CalendarDays, permission: 'reservations.manage' },
    ],
  },
  {
    id: 'menu',
    label: 'Menu & Products',
    items: [
      { id: 'all-dishes', label: 'All Food Items', icon: UtensilsCrossed, permission: 'menu.view' },
      { id: 'add-dish', label: 'Add New Dish', icon: PlusCircle, permission: 'menu.manage' },
      { id: 'categories', label: 'Categories', icon: FolderOpen, permission: 'menu.manage' },
      { id: 'ingredients', label: 'Ingredients', icon: Boxes, permission: 'inventory.manage' },
      { id: 'variations', label: 'Food Variations', icon: Sliders, permission: 'menu.manage' },
      { id: 'addons', label: 'Add-ons & Extras', icon: ListChecks, permission: 'menu.manage' },
      { id: 'inventory', label: 'Inventory', icon: Store, permission: 'inventory.manage' },
      { id: 'availability', label: 'Availability', icon: CheckCircle2, permission: 'menu.manage' },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    items: [
      { id: 'customer-directory', label: 'Customer Directory', icon: Users, permission: 'customers.view' },
      { id: 'customer-profiles', label: 'Customer Profiles', icon: UserCog, permission: 'customers.view' },
      { id: 'customer-segments', label: 'Segmentation', icon: Layers, permission: 'customers.view' },
      { id: 'customer-feedback', label: 'Customer Feedback', icon: MessageSquare, permission: 'reviews.manage' },
      { id: 'reviews', label: 'Reviews & Ratings', icon: Star, permission: 'reviews.manage' },
    ],
  },
  {
    id: 'marketing',
    label: 'Marketing',
    items: [
      { id: 'promotions', label: 'Promotions', icon: Sparkles, permission: 'marketing.manage' },
      { id: 'coupons', label: 'Coupon Management', icon: Tag, permission: 'marketing.manage' },
      { id: 'campaigns', label: 'Campaigns', icon: Megaphone, permission: 'marketing.manage' },
      { id: 'loyalty', label: 'Loyalty Program', icon: Award, permission: 'marketing.manage' },
      { id: 'featured-dishes', label: 'Featured Dishes', icon: Star, permission: 'menu.manage' },
      { id: 'newsletter', label: 'Newsletter', icon: Mail, permission: 'marketing.manage' },
    ],
  },
  {
    id: 'cms',
    label: 'Website CMS',
    items: [
      { id: 'homepage-builder', label: 'Homepage Builder', icon: LayoutGrid, permission: 'cms.view' },
      { id: 'header-nav', label: 'Header & Navigation', icon: LayoutPanelTop, permission: 'cms.view' },
      { id: 'hero-manager', label: 'Hero Manager', icon: Sparkles, permission: 'cms.view' },
      { id: 'page-manager', label: 'Page Manager', icon: FileText, permission: 'cms.view' },
      { id: 'section-manager', label: 'Section Manager', icon: Layers, permission: 'cms.view' },
      { id: 'food-showcase', label: 'Food Showcase', icon: UtensilsCrossed, permission: 'cms.view' },
      { id: 'gallery-manager', label: 'Gallery Manager', icon: ImageIcon, permission: 'cms.view' },
      { id: 'testimonials-manager', label: 'Testimonials', icon: MessageSquare, permission: 'cms.view' },
      { id: 'footer-manager', label: 'Footer Manager', icon: LayoutPanelTop, permission: 'cms.view' },
      { id: 'popup-manager', label: 'Popup Manager', icon: Bell, permission: 'cms.view' },
      { id: 'seo-manager', label: 'SEO Manager', icon: Globe, permission: 'cms.view' },
      { id: 'media-library', label: 'Media Library', icon: FolderOpen, permission: 'cms.view' },
    ],
  },
  {
    id: 'design',
    label: 'Design & Appearance',
    items: [
      { id: 'global-palette', label: 'Global Color Palette', icon: Palette, permission: 'design.manage' },
      { id: 'typography', label: 'Typography Settings', icon: Type, permission: 'design.manage' },
      { id: 'theme-manager', label: 'Theme Manager', icon: SlidersHorizontal, permission: 'design.manage' },
      { id: 'theme-morning', label: 'Morning Theme', icon: CloudSun, permission: 'design.manage' },
      { id: 'theme-afternoon', label: 'Afternoon Theme', icon: Sun, permission: 'design.manage' },
      { id: 'theme-evening', label: 'Evening Theme', icon: Sunset, permission: 'design.manage' },
      { id: 'theme-night', label: 'Night Theme', icon: Moon, permission: 'design.manage' },
      { id: 'shape-radius', label: 'Shape & Radius', icon: Layers, permission: 'design.manage' },
      { id: 'button-styles', label: 'Button Styles', icon: Share2, permission: 'design.manage' },
      { id: 'card-settings', label: 'Card Design', icon: LayoutGrid, permission: 'design.manage' },
      { id: 'animation-settings', label: 'Animations', icon: Sparkles, permission: 'design.manage' },
      { id: 'layout-config', label: 'Layout Config', icon: Sliders, permission: 'design.manage' },
    ],
  },
  {
    id: 'finance',
    label: 'Financial Management',
    items: [
      { id: 'revenue', label: 'Revenue', icon: DollarSign, permission: 'finance.view' },
      { id: 'expenses', label: 'Expenses', icon: Wallet, permission: 'finance.view' },
      { id: 'payments', label: 'Payments', icon: CreditCard, permission: 'finance.view' },
      { id: 'refunds', label: 'Refunds', icon: RefreshCcw, permission: 'finance.view' },
      { id: 'tax-management', label: 'Tax Management', icon: Percent, permission: 'finance.view' },
      { id: 'discounts', label: 'Discounts', icon: Tag, permission: 'finance.view' },
      { id: 'financial-reports', label: 'Financial Reports', icon: Receipt, permission: 'finance.view' },
    ],
  },
  {
    id: 'system',
    label: 'System Settings',
    items: [
      { id: 'general-settings', label: 'General Settings', icon: Settings, permission: 'settings.manage' },
      { id: 'restaurant-info', label: 'Restaurant Info', icon: Store, permission: 'settings.manage' },
      { id: 'opening-hours', label: 'Opening Hours', icon: Clock, permission: 'settings.manage' },
      { id: 'delivery-settings', label: 'Delivery Settings', icon: Truck, permission: 'settings.manage' },
      { id: 'payment-settings', label: 'Payment Settings', icon: CreditCard, permission: 'settings.manage' },
      { id: 'notification-settings', label: 'Notifications', icon: Bell, permission: 'settings.manage' },
      { id: 'user-roles', label: 'Users & Roles', icon: UserCog, permission: 'users.manage' },
      { id: 'permissions', label: 'Admin Permissions', icon: Shield, permission: 'users.manage' },
      { id: 'security', label: 'Security', icon: Lock, permission: 'settings.manage' },
      { id: 'database-backup', label: 'Database & Backup', icon: Database, permission: 'system.backup' },
    ],
  },
];

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super Admin',
  restaurant_manager: 'Restaurant Manager',
  order_manager: 'Order Manager',
  kitchen_staff: 'Kitchen Staff',
  marketing_manager: 'Marketing Manager',
  content_editor: 'Content Editor',
  financial_manager: 'Financial Manager',
};

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  'dashboard.view': 'View Dashboard',
  'analytics.view': 'View Analytics',
  'reports.export': 'Export Reports',
  'audit.view': 'View Audit Logs',
  'orders.view': 'View Orders',
  'orders.manage': 'Manage Orders',
  'kitchen.manage': 'Kitchen Display',
  'delivery.manage': 'Delivery Dispatch',
  'tables.manage': 'Manage Tables',
  'reservations.manage': 'Manage Reservations',
  'menu.view': 'View Menu',
  'menu.manage': 'Edit Menu',
  'inventory.manage': 'Manage Inventory',
  'customers.view': 'View Customers',
  'customers.manage': 'Manage Customers',
  'reviews.manage': 'Moderate Reviews',
  'marketing.manage': 'Marketing & Promos',
  'cms.view': 'View Website CMS',
  'cms.edit': 'Edit CMS Drafts',
  'cms.publish': 'Publish Website',
  'design.manage': 'Design & Themes',
  'finance.view': 'View Finance',
  'finance.manage': 'Manage Finance',
  'settings.manage': 'System Settings',
  'users.manage': 'Users & Roles',
  'system.backup': 'Database Backup',
};

export function fmtMoney(n: number): string {
  return `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function AdminPanelCard({
  title,
  subtitle,
  action,
  children,
  className = '',
  dark = false,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  dark?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-5 transition-colors ${
        dark ? 'border-slate-800 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-900 shadow-sm'
      } ${className}`}
    >
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h3 className="text-sm font-semibold">{title}</h3>}
            {subtitle && (
              <p className={`mt-0.5 text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{subtitle}</p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const s = status.toLowerCase();
  const cls =
    ['completed', 'paid', 'published', 'active', 'confirmed', 'processed', 'subscribed', 'open', 'approved'].includes(s)
      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
      : ['preparing', 'ready', 'out_for_delivery', 'seated', 'scheduled', 'reserved', 'info'].includes(s)
        ? 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25'
        : ['pending', 'paused', 'cleaning', 'draft', 'warning'].includes(s)
          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
          : 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25';

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function AdminSearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  dark = false,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  dark?: boolean;
}) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`h-9 w-full rounded-xl border pl-9 pr-3 text-xs focus:border-emerald-500 focus:outline-none ${
          dark ? 'border-slate-700 bg-slate-800 text-slate-100 placeholder:text-slate-500' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
        }`}
      />
    </div>
  );
}

export function downloadWithAuth(url: string, filename: string, token: string | null) {
  fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
    .then((r) => {
      if (!r.ok) throw new Error('Download failed');
      return r.blob();
    })
    .then((blob) => {
      const a = document.createElement('a');
      const objUrl = URL.createObjectURL(blob);
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
    })
    .catch(() => {
      // handled silently
    });
}

export function ExportBtn({
  label,
  onClick,
  dark = false,
}: {
  label: string;
  onClick: () => void;
  dark?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
        dark ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
      }`}
    >
      <Download className="h-3.5 w-3.5" />
      <span>{label}</span>
    </button>
  );
}
