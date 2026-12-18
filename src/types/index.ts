export type TimeThemeMode = 'auto' | 'morning' | 'afternoon' | 'evening' | 'night';
export type ResolvedTimeTheme = 'morning' | 'afternoon' | 'evening' | 'night';

export type AppRoute = 'home' | 'menu' | 'reserve' | 'story' | 'account' | 'admin' | 'custom';

// ---------------------------------------------------------------------------
// RBAC & Admin Permissions
// ---------------------------------------------------------------------------
export type AdminRole =
  | 'super_admin'
  | 'restaurant_manager'
  | 'order_manager'
  | 'kitchen_staff'
  | 'marketing_manager'
  | 'content_editor'
  | 'financial_manager';

export type PermissionKey =
  | 'dashboard.view'
  | 'analytics.view'
  | 'reports.export'
  | 'audit.view'
  | 'orders.view'
  | 'orders.manage'
  | 'kitchen.manage'
  | 'delivery.manage'
  | 'tables.manage'
  | 'reservations.manage'
  | 'menu.view'
  | 'menu.manage'
  | 'inventory.manage'
  | 'customers.view'
  | 'customers.manage'
  | 'reviews.manage'
  | 'marketing.manage'
  | 'cms.view'
  | 'cms.edit'
  | 'cms.publish'
  | 'design.manage'
  | 'finance.view'
  | 'finance.manage'
  | 'settings.manage'
  | 'users.manage'
  | 'system.backup';

export interface AdminStaffUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  permissions: PermissionKey[];
  active: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: AdminRole;
  action: string;
  entity: string;
  entityId?: string;
  details: string;
  createdAt: string;
}

export type NotificationCategory =
  | 'order'
  | 'cancelled'
  | 'reservation'
  | 'inventory'
  | 'review'
  | 'payment'
  | 'refund'
  | 'system';

export interface AdminNotification {
  id: string;
  category: NotificationCategory;
  severity: 'info' | 'warning' | 'critical' | 'success';
  title: string;
  message: string;
  read: boolean;
  entityRoute?: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Core Catalog & Operations
// ---------------------------------------------------------------------------
export interface CustomizationOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface CustomizationGroup {
  id: string;
  name: string;
  required?: boolean;
  options: CustomizationOption[];
}

export interface DishAddon {
  id: string;
  name: string;
  price: number;
  available: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  chineseName: string;
  category: string;
  description: string;
  price: number;
  costPrice?: number | null;
  discountPrice?: number | null;
  image?: string;
  artVariant: 'celadon' | 'plum' | 'bamboo' | 'porcelain' | 'lacquer' | 'tea';
  ingredients: string[];
  dietary: ('Vegetarian' | 'Vegan' | 'Gluten-Free' | 'Contains Nuts' | 'Shellfish')[];
  spiceLevel: 0 | 1 | 2 | 3;
  featured: boolean;
  popular: boolean;
  seasonal: boolean;
  available: boolean;
  customizations?: CustomizationGroup[];
  addons?: DishAddon[];
  prepTimeMins: number;
}

export interface CategoryMeta {
  id: string;
  name: string;
  chineseName: string;
  description: string;
  image?: string;
  sortOrder?: number;
  visible?: boolean;
}

export interface IngredientRecord {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  stockQty: number;
  reorderLevel: number;
  unitCost: number;
  supplierId?: string;
  supplierName: string;
  linkedDishIds: string[];
  autoDisableDish: boolean;
  lastRestockedAt: string;
}

export interface SupplierRecord {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  category: string;
  leadTimeDays: number;
  rating: number;
}

export interface PurchaseRecord {
  id: string;
  supplierId: string;
  supplierName: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: string;
  totalCost: number;
  purchasedAt: string;
  notes?: string;
}

export interface UserAddress {
  id: string;
  label: string;
  street: string;
  city: string;
  postalCode: string;
  notes?: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  adminRole?: AdminRole;
  permissions?: PermissionKey[];
  addresses: UserAddress[];
  favorites: string[];
  loyaltyPoints?: number;
  segment?: 'VIP' | 'Returning' | 'New' | 'At-Risk';
  createdAt: string;
}

export interface CartItem {
  cartKey: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  image?: string;
  artVariant: MenuItem['artVariant'];
  selectedOptions: Record<string, string>;
  specialInstructions?: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'completed'
  | 'cancelled';

export interface OrderItemRecord {
  menuItemId: string;
  name: string;
  unitPrice: number;
  unitCost?: number;
  quantity: number;
  selectedOptions: Record<string, string>;
  specialInstructions?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  type: 'delivery' | 'pickup';
  address?: string;
  items: OrderItemRecord[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  deliveryFee: number;
  tax: number;
  total: number;
  paymentMethod: 'card' | 'apple_pay' | 'cash_on_pickup';
  paymentStatus: 'paid' | 'pending' | 'failed' | 'refunded';
  status: OrderStatus;
  priority?: 'normal' | 'high' | 'rush';
  assignedDriver?: string;
  prepStartedAt?: string;
  readyAt?: string;
  completedAt?: string;
  refundedAmount?: number;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface DiningTable {
  id: string;
  code: string;
  name: string;
  zone: 'Courtyard' | 'Main Hall' | 'Tea Room' | 'Private Suite';
  capacity: number;
  available: boolean;
  occupancyStatus?: 'open' | 'reserved' | 'occupied' | 'cleaning';
  currentGuest?: string;
}

export type ReservationStatus = 'confirmed' | 'pending' | 'seated' | 'completed' | 'cancelled';

export interface ReservationRecord {
  id: string;
  confirmationCode: string;
  userId?: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  date: string;
  time: string;
  guests: number;
  tableId: string;
  tableName: string;
  zone: DiningTable['zone'];
  occasion?: string;
  specialRequests?: string;
  status: ReservationStatus;
  createdAt: string;
}

export interface CouponRecord {
  id: string;
  code: string;
  description: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  active: boolean;
  usageCount: number;
  maxUses?: number;
  expiresAt?: string;
}

export interface CampaignRecord {
  id: string;
  name: string;
  channel: 'banner' | 'email' | 'popup' | 'social' | 'loyalty';
  status: 'draft' | 'active' | 'scheduled' | 'paused' | 'ended';
  headline: string;
  couponCode?: string;
  targetSegment: 'all' | 'vip' | 'returning' | 'new';
  startDate: string;
  endDate: string;
  impressions: number;
  clicks: number;
  conversions: number;
  budget: number;
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name?: string;
  source: 'footer' | 'popup' | 'checkout' | 'manual';
  status: 'subscribed' | 'unsubscribed';
  subscribedAt: string;
}

export interface ReviewRecord {
  id: string;
  customerName: string;
  customerEmail?: string;
  dishId?: string;
  dishName?: string;
  rating: number;
  comment: string;
  verified: boolean;
  status: 'published' | 'pending' | 'hidden';
  reply?: string;
  createdAt: string;
}

export interface LoyaltyMember {
  id: string;
  email: string;
  name: string;
  points: number;
  tier: 'Jade' | 'Celadon' | 'Obsidian' | 'Imperial';
  lifetimeSpent: number;
  ordersCount: number;
  updatedAt: string;
}

export interface ExpenseRecord {
  id: string;
  category: 'ingredients' | 'payroll' | 'rent' | 'utilities' | 'marketing' | 'equipment' | 'delivery' | 'other';
  vendor: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod: 'bank' | 'card' | 'cash';
  createdAt: string;
}

export interface RefundRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  amount: number;
  reason: string;
  status: 'pending' | 'approved' | 'processed' | 'rejected';
  createdAt: string;
  processedAt?: string;
}

export interface MediaAsset {
  id: string;
  url: string;
  filename: string;
  label: string;
  alt: string;
  folder: 'hero' | 'dishes' | 'gallery' | 'team' | 'uploads';
  mimeType: string;
  uploadedAt: string;
}

export interface PromoBanner {
  enabled: boolean;
  headline: string;
  subtext: string;
  couponCode?: string;
}

export interface RestaurantSettings {
  name: string;
  chineseName: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  currency: string;
  taxRate: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  hours: {
    morning: string;
    lunch: string;
    evening: string;
    weekend: string;
  };
  promoBanner: PromoBanner;
}

export interface SystemConfig {
  paymentMethods: {
    card: boolean;
    applePay: boolean;
    cashOnPickup: boolean;
  };
  delivery: {
    enabled: boolean;
    pickupEnabled: boolean;
    avgPrepMins: number;
    avgDeliveryMins: number;
    maxRadiusKm: number;
    zones: string[];
  };
  notifications: {
    newOrders: boolean;
    cancelledOrders: boolean;
    reservations: boolean;
    lowInventory: boolean;
    reviews: boolean;
    refunds: boolean;
    emailDigest: boolean;
  };
  loyalty: {
    enabled: boolean;
    pointsPerDollar: number;
    silverThreshold: number;
    goldThreshold: number;
    platinumThreshold: number;
    rewardValuePer100Pts: number;
  };
  security: {
    sessionTtlHours: number;
    requireStrongPasswords: boolean;
    auditRetentionDays: number;
    allowGuestCheckout: boolean;
  };
  lastBackupAt?: string | null;
}

// ---------------------------------------------------------------------------
// Dynamic Website CMS & Theme Control Center
// ---------------------------------------------------------------------------
export type HomepageSectionType =
  | 'hero'
  | 'featured_dishes'
  | 'food_categories'
  | 'signature_collection'
  | 'chef_intro'
  | 'restaurant_story'
  | 'promo_banner'
  | 'testimonials'
  | 'gallery'
  | 'reservations'
  | 'newsletter'
  | 'contact_info';

export interface HomepageSectionConfig {
  id: string;
  type: HomepageSectionType;
  label: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  body?: string;
  ctaLabel?: string;
  ctaTarget?: string;
  secondaryCtaLabel?: string;
  secondaryCtaTarget?: string;
  image?: string;
  layout: 'default' | 'split' | 'centered' | 'compact' | 'editorial';
  bgStyle: 'default' | 'surface' | 'surface-alt' | 'accent-tint';
  visible: boolean;
  order: number;
  scheduledAt?: string | null;
}

export interface CmsPageConfig {
  id: string;
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImage?: string;
  body: string;
  layout: 'editorial' | 'centered' | 'split';
  visible: boolean;
  published: boolean;
  isCustom?: boolean;
  updatedAt: string;
}

export interface NavItemConfig {
  id: string;
  label: string;
  route: AppRoute | string;
  section?: string;
  visible: boolean;
  order: number;
  hasMegaMenu?: boolean;
  children?: { id: string; label: string; route: string; categoryId?: string }[];
}

export interface NavigationConfig {
  logoText: string;
  logoChinese: string;
  tagline: string;
  logoUrl?: string;
  sticky: boolean;
  hideOnScroll: boolean;
  showSearch: boolean;
  showThemeSelector: boolean;
  showAccount: boolean;
  showMobileBottomNav: boolean;
  ctaLabel: string;
  ctaTarget: string;
  appearance: 'floating-capsule' | 'minimal-glass' | 'solid-capsule';
  items: NavItemConfig[];
}

export interface FooterColumnConfig {
  id: string;
  heading: string;
  links: { label: string; route: string; section?: string }[];
}

export interface FooterConfig {
  description: string;
  columns: FooterColumnConfig[];
  socialLinks: { platform: string; url: string; handle: string }[];
  newsletterEnabled: boolean;
  newsletterHeading: string;
  copyrightText: string;
  paymentMethods: string[];
  showThemeControl: boolean;
}

export interface PopupConfig {
  id: string;
  enabled: boolean;
  title: string;
  body: string;
  couponCode?: string;
  ctaLabel: string;
  ctaTarget: string;
  image?: string;
  trigger: 'delay' | 'exit_intent' | 'scroll';
  delaySeconds: number;
}

export interface SeoConfig {
  siteTitle: string;
  siteDescription: string;
  keywords: string;
  ogImage: string;
  canonicalUrl: string;
  allowIndexing: boolean;
}

export interface GalleryItemConfig {
  id: string;
  src: string;
  caption: string;
  detail: string;
  shape: 'circle' | 'organic-1' | 'organic-2' | 'asym' | 'rounded';
  visible: boolean;
}

export interface TestimonialConfig {
  id: string;
  name: string;
  initials: string;
  role: string;
  rating: number;
  date: string;
  orderedDish: string;
  quote: string;
  verified: boolean;
  featured: boolean;
}

export interface FaqItemConfig {
  id: string;
  question: string;
  answer: string;
  category: string;
  visible: boolean;
}

export interface ThemePaletteConfig {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  secondary: string;
  accent: string;
  accentHover: string;
  accentInk: string;
  highlight: string;
  glass: string;
  heroOverlayOpacity: number;
  shadowStrength: 'soft' | 'medium' | 'deep';
  isDark: boolean;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubline: string;
  atmosphereNote: string;
  scheduleStartHour: number;
  scheduleEndHour: number;
}

export interface ComponentAppearanceConfig {
  cardVariant: 'signature' | 'elevated' | 'bordered' | 'soft';
  buttonShape: 'capsule' | 'soft-rounded';
  cardRadiusPx: number;
  circleImageScale: 'compact' | 'balanced' | 'expansive';
  showConcentricRings: boolean;
  showTextHalo: boolean;
  hoverAnimation: 'lift' | 'scale' | 'subtle' | 'none';
  sectionSpacing: 'cozy' | 'balanced' | 'airy';
  imageProportion: 'square' | 'landscape' | 'portrait';
  displayFont: 'Cormorant Garamond' | 'Playfair Display' | 'Newsreader';
  bodyFont: 'Plus Jakarta Sans' | 'Inter' | 'DM Sans';
  baseFontScale: number;
  animationsEnabled: boolean;
}

export interface DesignConfig {
  globalAccentOverride?: string | null;
  manualThemeOverride?: ResolvedTimeTheme | null;
  autoThemeScheduling: boolean;
  themes: Record<ResolvedTimeTheme, ThemePaletteConfig>;
  components: ComponentAppearanceConfig;
}

export interface DashboardWidgetConfig {
  id: string;
  title: string;
  type:
    | 'revenue_overview'
    | 'today_orders'
    | 'pending_orders'
    | 'active_reservations'
    | 'sales_chart'
    | 'popular_dishes'
    | 'recent_transactions'
    | 'customer_activity'
    | 'order_status'
    | 'low_stock'
    | 'recent_reviews'
    | 'business_performance';
  visible: boolean;
  order: number;
  size: 'sm' | 'md' | 'lg';
}

export interface CmsSiteConfig {
  homepageSections: HomepageSectionConfig[];
  pages: CmsPageConfig[];
  navigation: NavigationConfig;
  footer: FooterConfig;
  popup: PopupConfig;
  seo: SeoConfig;
  gallery: GalleryItemConfig[];
  testimonials: TestimonialConfig[];
  faqs: FaqItemConfig[];
  design: DesignConfig;
  dashboardLayout: DashboardWidgetConfig[];
  updatedAt: string;
  updatedBy?: string;
}

export interface CmsVersionSnapshot {
  id: string;
  version: number;
  label: string;
  author: string;
  createdAt: string;
  snapshot: CmsSiteConfig;
}

export interface AdminOverviewData {
  metrics: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    activeCustomers: number;
    upcomingReservations: number;
    avgOrderValue: number;
    todayOrders: number;
    lowStockCount: number;
    unreadNotifications: number;
  };
  revenueSeries: { date: string; revenue: number; orders: number }[];
  categorySeries: { category: string; revenue: number; count: number }[];
  bestSellers: { id: string; name: string; quantity: number; revenue: number }[];
  recentOrders: OrderRecord[];
  upcomingReservations: ReservationRecord[];
}
