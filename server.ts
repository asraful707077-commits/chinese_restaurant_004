import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import {
  attachOptionalAuth,
  constantTimeEqualString,
  createSessionToken,
  hashPassword,
  requireAdmin,
  requireAuth,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { loadStore, pushNotification, recordAudit, saveStore, toPublicUser } from './server/store.ts';
import { ALL_PERMISSIONS, estimateDishCost } from './server/defaults.ts';
import { broadcastAdminEvent } from './server/events.ts';
import { registerAdminRoutes } from './server/adminRoutes.ts';
import type {
  AdminOverviewData,
  MenuItem,
  OrderItemRecord,
  OrderRecord,
  OrderStatus,
  ReservationRecord,
  ReservationStatus,
} from './src/types/index.ts';

const app = express();
const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'qinglin-uploads')
  : path.resolve(process.cwd(), 'uploads');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

try {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
} catch (err) {
  console.error('Could not initialize uploads directory:', err);
}

app.use(express.json({ limit: '6mb' }));
app.disable('x-powered-by');

// Security headers for iframe-friendly runtime
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Serve uploaded images safely
app.get('/uploads/:filename', (req: Request, res: Response) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  res.sendFile(resolved);
});

function isSafeImageUrl(url?: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/images/') || url.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

// ---------------------------------------------------------------------------
// Public Restaurant Data
// ---------------------------------------------------------------------------

app.get('/api/bootstrap', (_req, res) => {
  const store = loadStore();
  res.json({
    categories: store.categories.filter((c) => c.visible !== false),
    menu: store.menu,
    settings: store.settings,
    cms: store.cmsPublished,
    reviews: store.reviews.filter((r) => r.status === 'published').slice(0, 12),
    publicConfig: {
      paymentMethods: store.systemConfig.paymentMethods,
      deliveryEnabled: store.systemConfig.delivery.enabled,
      pickupEnabled: store.systemConfig.delivery.pickupEnabled,
      avgPrepMins: store.systemConfig.delivery.avgPrepMins,
      avgDeliveryMins: store.systemConfig.delivery.avgDeliveryMins,
      loyaltyEnabled: store.systemConfig.loyalty.enabled,
    },
    tables: store.tables.map((t) => ({ id: t.id, code: t.code, name: t.name, zone: t.zone, capacity: t.capacity, available: t.available })),
  });
});

app.get('/api/menu', (_req, res) => {
  const store = loadStore();
  res.json({ categories: store.categories, menu: store.menu });
});

app.get('/api/settings', (_req, res) => {
  const store = loadStore();
  res.json(store.settings);
});

app.get('/api/cms', (_req, res) => {
  const store = loadStore();
  res.json(store.cmsPublished);
});

app.post('/api/newsletter', (req, res) => {
  const parsed = z.object({
    email: z.string().trim().email().max(120),
    name: z.string().trim().max(80).optional(),
    source: z.enum(['footer', 'popup', 'checkout', 'manual']).default('footer'),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  const store = loadStore();
  const email = parsed.data.email.toLowerCase();
  if (!store.newsletter.some((n) => n.email.toLowerCase() === email)) {
    store.newsletter.unshift({
      id: `nl-${crypto.randomUUID().slice(0, 8)}`,
      email,
      name: parsed.data.name,
      source: parsed.data.source,
      status: 'subscribed',
      subscribedAt: new Date().toISOString(),
    });
    saveStore(store);
  }
  res.status(201).json({ subscribed: true });
});

app.post('/api/reviews', (req, res) => {
  const parsed = z.object({
    customerName: z.string().trim().min(2).max(80),
    customerEmail: z.string().trim().email().optional(),
    dishId: z.string().max(80).optional(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().min(5).max(800),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide your name, rating, and a short review.' });
    return;
  }
  const store = loadStore();
  const dish = parsed.data.dishId ? store.menu.find((m) => m.id === parsed.data.dishId) : undefined;
  const rev = {
    id: `rev-${crypto.randomUUID().slice(0, 8)}`,
    customerName: parsed.data.customerName,
    customerEmail: parsed.data.customerEmail,
    dishId: dish?.id,
    dishName: dish?.name,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
    verified: Boolean(parsed.data.customerEmail && store.orders.some((o) => o.customerEmail.toLowerCase() === parsed.data.customerEmail!.toLowerCase())),
    status: 'pending' as const,
    createdAt: new Date().toISOString(),
  };
  store.reviews.unshift(rev);
  pushNotification(store, {
    category: 'review',
    severity: 'info',
    title: `New ${rev.rating}-Star Review`,
    message: `${rev.customerName} reviewed ${rev.dishName || 'Qīnglín House'}.`,
    entityRoute: 'reviews',
  });
  saveStore(store);
  res.status(201).json({ review: rev });
});

app.post('/api/campaigns/:id/event', (req, res) => {
  const type = req.body?.type;
  if (type !== 'impression' && type !== 'click') {
    res.status(400).json({ error: 'Invalid event type.' });
    return;
  }
  const store = loadStore();
  const cmp = store.campaigns.find((c) => c.id === req.params.id);
  if (cmp) {
    if (type === 'impression') cmp.impressions += 1;
    if (type === 'click') cmp.clicks += 1;
    saveStore(store);
  }
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Customer Authentication
// ---------------------------------------------------------------------------

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  phone: z.string().trim().min(5).max(30).optional().default(''),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(128),
});

app.post('/api/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid name, email, and password (8+ characters).' });
    return;
  }
  const store = loadStore();
  const normalizedEmail = parsed.data.email.toLowerCase();
  if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const newUser = {
    id: `usr-${crypto.randomUUID()}`,
    name: parsed.data.name,
    email: normalizedEmail,
    phone: parsed.data.phone,
    passwordHash: hashPassword(parsed.data.password),
    role: 'customer' as const,
    addresses: [],
    favorites: [],
    createdAt: new Date().toISOString(),
  };
  store.users.push(newUser);
  saveStore(store);

  const token = createSessionToken({ sub: newUser.id, email: newUser.email, role: 'customer' });
  res.status(201).json({ token, user: toPublicUser(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter your email and password.' });
    return;
  }
  const store = loadStore();
  const normalizedEmail = parsed.data.email.toLowerCase();
  const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = createSessionToken({ sub: user.id, email: user.email, role: user.role });
  res.json({ token, user: toPublicUser(user) });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.auth?.role === 'admin' && req.auth.sub === 'admin-root') {
    res.json({
      user: {
        id: 'admin-root',
        name: 'Restaurant Director',
        email: req.auth.email,
        phone: '',
        role: 'admin',
        addresses: [],
        favorites: [],
        createdAt: new Date().toISOString(),
      },
    });
    return;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  res.json({ user: toPublicUser(user) });
});

// ---------------------------------------------------------------------------
// Admin Auth (env ADMIN_PASSCODE overrides claimed hash; first-run claim form)
// ---------------------------------------------------------------------------

app.get('/api/auth/admin/status', (_req, res) => {
  const store = loadStore();
  const envPasscode = getEnvAdminPasscode();
  const configured = envPasscode.length > 0 || Boolean(store.adminCredentialHash);
  res.json({
    configured,
    source: envPasscode.length > 0 ? 'env' : store.adminCredentialHash ? 'claimed' : 'unclaimed',
  });
});

const adminPasswordSchema = z.object({
  password: z.string().min(8).max(128),
});

app.post('/api/auth/admin/bootstrap', (req, res) => {
  const store = loadStore();
  if (getEnvAdminPasscode().length > 0 || store.adminCredentialHash) {
    res.status(409).json({ error: 'Admin password is already configured.' });
    return;
  }
  const parsed = adminPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Choose an admin password of at least 8 characters.' });
    return;
  }
  store.adminCredentialHash = hashPassword(parsed.data.password);
  saveStore(store);

  const token = createSessionToken({
    sub: 'admin-root',
    name: 'Restaurant Director',
    email: store.settings.email || 'admin@qinglinhouse.com',
    role: 'admin',
    adminRole: 'super_admin',
    permissions: ALL_PERMISSIONS,
  });
  res.status(201).json({
    token,
    user: {
      id: 'admin-root',
      name: 'Restaurant Director',
      email: store.settings.email,
      phone: store.settings.phone,
      role: 'admin',
      adminRole: 'super_admin',
      permissions: ALL_PERMISSIONS,
      addresses: [],
      favorites: [],
      createdAt: new Date().toISOString(),
    },
  });
});

app.post('/api/auth/admin/login', (req, res) => {
  const parsed = z.object({
    email: z.string().trim().email().max(120).optional(),
    password: z.string().min(1).max(128),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter your admin password.' });
    return;
  }
  const store = loadStore();

  // Optional multi-role staff login with email + password
  if (parsed.data.email) {
    const email = parsed.data.email.toLowerCase();
    const staff = store.adminStaff.find((s) => s.email.toLowerCase() === email && s.active);
    if (staff && verifyPassword(parsed.data.password, staff.passwordHash)) {
      staff.lastLoginAt = new Date().toISOString();
      recordAudit(store, { actorId: staff.id, actorName: staff.name, actorRole: staff.role, action: 'ADMIN_LOGIN', entity: 'auth', details: `${staff.email} signed in.` });
      saveStore(store);
      const token = createSessionToken({
        sub: staff.id,
        name: staff.name,
        email: staff.email,
        role: 'admin',
        adminRole: staff.role,
        permissions: staff.permissions,
      });
      res.json({
        token,
        user: {
          id: staff.id,
          name: staff.name,
          email: staff.email,
          phone: '',
          role: 'admin',
          adminRole: staff.role,
          permissions: staff.permissions,
          addresses: [],
          favorites: [],
          createdAt: staff.createdAt,
        },
      });
      return;
    }
    res.status(401).json({ error: 'Invalid staff email or password.' });
    return;
  }

  const envPasscode = getEnvAdminPasscode();
  const valid =
    envPasscode.length > 0
      ? constantTimeEqualString(parsed.data.password, envPasscode)
      : store.adminCredentialHash
        ? verifyPassword(parsed.data.password, store.adminCredentialHash)
        : false;

  if (!valid) {
    res.status(401).json({ error: 'Invalid admin password.' });
    return;
  }

  recordAudit(store, { actorId: 'admin-root', actorName: 'Restaurant Director', actorRole: 'super_admin', action: 'ADMIN_LOGIN', entity: 'auth', details: 'Super Admin signed in via passcode.' });
  saveStore(store);

  const token = createSessionToken({
    sub: 'admin-root',
    name: 'Restaurant Director',
    email: store.settings.email || 'admin@qinglinhouse.com',
    role: 'admin',
    adminRole: 'super_admin',
    permissions: ALL_PERMISSIONS,
  });
  res.json({
    token,
    user: {
      id: 'admin-root',
      name: 'Restaurant Director',
      email: store.settings.email,
      phone: store.settings.phone,
      role: 'admin',
      adminRole: 'super_admin',
      permissions: ALL_PERMISSIONS,
      addresses: [],
      favorites: [],
      createdAt: new Date().toISOString(),
    },
  });
});

// ---------------------------------------------------------------------------
// Customer Profile, Addresses, Favorites, History
// ---------------------------------------------------------------------------

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(30).optional().default(''),
});

app.put('/api/account/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile details.' });
    return;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  user.name = parsed.data.name;
  user.phone = parsed.data.phone;
  saveStore(store);
  res.json({ user: toPublicUser(user) });
});

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  street: z.string().trim().min(3).max(160),
  city: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(3).max(20),
  notes: z.string().trim().max(160).optional(),
});

app.post('/api/account/addresses', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required address fields.' });
    return;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  user.addresses.push({ id: `addr-${crypto.randomUUID()}`, ...parsed.data });
  saveStore(store);
  res.status(201).json({ user: toPublicUser(user) });
});

app.delete('/api/account/addresses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  user.addresses = user.addresses.filter((a) => a.id !== req.params.id);
  saveStore(store);
  res.json({ user: toPublicUser(user) });
});

app.post('/api/account/favorites/:dishId', requireAuth, (req: AuthenticatedRequest, res) => {
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const dishId = String(req.params.dishId);
  if (!store.menu.some((d) => d.id === dishId)) {
    res.status(404).json({ error: 'Dish not found.' });
    return;
  }
  if (user.favorites.includes(dishId)) {
    user.favorites = user.favorites.filter((id) => id !== dishId);
  } else {
    user.favorites.push(dishId);
  }
  saveStore(store);
  res.json({ user: toPublicUser(user) });
});

app.get('/api/account/history', requireAuth, (req: AuthenticatedRequest, res) => {
  const store = loadStore();
  const uid = req.auth?.sub;
  const email = (req.auth?.email || '').toLowerCase();
  const orders = store.orders
    .filter((o) => o.userId === uid || o.customerEmail.toLowerCase() === email)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const reservations = store.reservations
    .filter((r) => r.userId === uid || r.guestEmail.toLowerCase() === email)
    .sort((a, b) => b.date.localeCompare(a.date));
  res.json({ orders, reservations });
});

// ---------------------------------------------------------------------------
// Coupons & Checkout / Orders
// ---------------------------------------------------------------------------

app.post('/api/coupons/validate', (req, res) => {
  const parsed = z.object({
    code: z.string().trim().min(2).max(32),
    subtotal: z.number().nonnegative().max(100000),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid promo code.' });
    return;
  }
  const store = loadStore();
  const code = parsed.data.code.toUpperCase();
  const coupon = store.coupons.find((c) => c.code.toUpperCase() === code && c.active);
  if (!coupon) {
    res.status(404).json({ error: 'Promo code not found or inactive.' });
    return;
  }
  if (coupon.expiresAt && coupon.expiresAt < new Date().toISOString().slice(0, 10)) {
    res.status(400).json({ error: 'This promo code has expired.' });
    return;
  }
  if (parsed.data.subtotal < coupon.minOrder) {
    res.status(400).json({ error: `Minimum order of $${coupon.minOrder.toFixed(2)} required for ${coupon.code}.` });
    return;
  }
  const discount =
    coupon.type === 'percent'
      ? Number(((parsed.data.subtotal * coupon.value) / 100).toFixed(2))
      : Math.min(coupon.value, parsed.data.subtotal);

  res.json({
    code: coupon.code,
    description: coupon.description,
    discount,
    type: coupon.type,
    value: coupon.value,
  });
});

const orderCreateSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  customerEmail: z.string().trim().email().max(120),
  customerPhone: z.string().trim().min(5).max(30),
  type: z.enum(['delivery', 'pickup']),
  address: z.string().trim().max(240).optional(),
  couponCode: z.string().trim().max(32).optional(),
  paymentMethod: z.enum(['card', 'apple_pay', 'cash_on_pickup']),
  notes: z.string().trim().max(300).optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1).max(80),
        quantity: z.number().int().min(1).max(30),
        selectedOptions: z.record(z.string(), z.string()).optional().default({}),
        specialInstructions: z.string().trim().max(180).optional(),
      })
    )
    .min(1)
    .max(50),
});

app.post('/api/orders', attachOptionalAuth, (req: AuthenticatedRequest, res) => {
  const parsed = orderCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please review your order details and contact information.' });
    return;
  }
  if (parsed.data.type === 'delivery' && (!parsed.data.address || parsed.data.address.length < 6)) {
    res.status(400).json({ error: 'Please enter a delivery address.' });
    return;
  }

  const store = loadStore();
  const orderItems: OrderItemRecord[] = [];
  let subtotal = 0;

  // Recompute all prices authoritatively on the server
  for (const line of parsed.data.items) {
    const dish = store.menu.find((m) => m.id === line.menuItemId);
    if (!dish || !dish.available) {
      res.status(400).json({ error: `One of the selected dishes is currently unavailable.` });
      return;
    }
    let unitPrice = dish.discountPrice ?? dish.price;
    const sanitizedOptions: Record<string, string> = {};

    if (dish.customizations) {
      for (const group of dish.customizations) {
        const chosenLabel = line.selectedOptions[group.name];
        const matched = group.options.find((opt) => opt.label === chosenLabel);
        if (matched) {
          unitPrice += matched.priceDelta;
          sanitizedOptions[group.name] = matched.label;
        } else if (group.required && group.options[0]) {
          unitPrice += group.options[0].priceDelta;
          sanitizedOptions[group.name] = group.options[0].label;
        }
      }
    }

    subtotal += unitPrice * line.quantity;
    orderItems.push({
      menuItemId: dish.id,
      name: dish.name,
      unitPrice: Number(unitPrice.toFixed(2)),
      unitCost: estimateDishCost(dish),
      quantity: line.quantity,
      selectedOptions: sanitizedOptions,
      specialInstructions: line.specialInstructions,
    });
  }

  subtotal = Number(subtotal.toFixed(2));
  let discount = 0;
  let appliedCoupon: string | undefined;

  if (parsed.data.couponCode) {
    const code = parsed.data.couponCode.toUpperCase();
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (
      coupon &&
      subtotal >= coupon.minOrder &&
      (!coupon.expiresAt || coupon.expiresAt >= new Date().toISOString().slice(0, 10))
    ) {
      discount =
        coupon.type === 'percent'
          ? Number(((subtotal * coupon.value) / 100).toFixed(2))
          : Math.min(coupon.value, subtotal);
      appliedCoupon = coupon.code;
      coupon.usageCount += 1;
    }
  }

  const deliveryFee =
    parsed.data.type === 'delivery' && subtotal < store.settings.freeDeliveryThreshold
      ? store.settings.deliveryFee
      : 0;
  const taxable = Math.max(0, subtotal - discount);
  const tax = Number((taxable * store.settings.taxRate).toFixed(2));
  const total = Number((taxable + deliveryFee + tax).toFixed(2));
  const now = new Date().toISOString();
  const nextNum = 1046 + store.orders.length;

  const order: OrderRecord = {
    id: `ord-${crypto.randomUUID()}`,
    orderNumber: `QL-${nextNum}`,
    userId: req.auth?.role === 'customer' ? req.auth.sub : undefined,
    customerName: parsed.data.customerName,
    customerEmail: parsed.data.customerEmail.toLowerCase(),
    customerPhone: parsed.data.customerPhone,
    type: parsed.data.type,
    address: parsed.data.type === 'delivery' ? parsed.data.address : undefined,
    items: orderItems,
    subtotal,
    discount,
    couponCode: appliedCoupon,
    deliveryFee,
    tax,
    total,
    paymentMethod: parsed.data.paymentMethod,
    paymentStatus: parsed.data.paymentMethod === 'cash_on_pickup' ? 'pending' : 'paid',
    status: 'pending',
    createdAt: now,
    updatedAt: now,
    notes: parsed.data.notes,
  };

  store.orders.unshift(order);

  // Track campaign conversions & loyalty points
  if (appliedCoupon) {
    const cmp = store.campaigns.find((c) => c.couponCode?.toUpperCase() === appliedCoupon && c.status === 'active');
    if (cmp) cmp.conversions += 1;
  }
  if (store.systemConfig.loyalty.enabled) {
    const emailKey = order.customerEmail.toLowerCase();
    const earned = Math.round(order.subtotal * store.systemConfig.loyalty.pointsPerDollar);
    let member = store.loyaltyMembers.find((m) => m.email.toLowerCase() === emailKey);
    if (!member) {
      member = {
        id: `loy-${crypto.randomUUID().slice(0, 8)}`,
        email: emailKey,
        name: order.customerName,
        points: 0,
        tier: 'Jade',
        lifetimeSpent: 0,
        ordersCount: 0,
        updatedAt: now,
      };
      store.loyaltyMembers.unshift(member);
    }
    member.points += earned;
    member.lifetimeSpent = Number((member.lifetimeSpent + order.total).toFixed(2));
    member.ordersCount += 1;
    member.updatedAt = now;
    const lc = store.systemConfig.loyalty;
    member.tier = member.points >= lc.platinumThreshold ? 'Imperial' : member.points >= lc.goldThreshold ? 'Obsidian' : member.points >= lc.silverThreshold ? 'Celadon' : 'Jade';
  }

  pushNotification(store, {
    category: 'order',
    severity: 'info',
    title: `New Order ${order.orderNumber}`,
    message: `${order.customerName} placed a $${order.total.toFixed(2)} ${order.type} order.`,
    entityRoute: 'live-orders',
  });
  saveStore(store);
  broadcastAdminEvent('new_order', order);

  res.status(201).json({ order });
});

// ---------------------------------------------------------------------------
// Table Reservations
// ---------------------------------------------------------------------------

app.get('/api/reservations/availability', (req, res) => {
  const date = String(req.query.date || '');
  const time = String(req.query.time || '');
  const guests = Math.max(1, Math.min(20, Number(req.query.guests) || 2));

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    res.status(400).json({ error: 'Provide a valid date and time.' });
    return;
  }

  const store = loadStore();
  const bookedTableIds = new Set(
    store.reservations
      .filter((r) => r.date === date && r.time === time && r.status !== 'cancelled' && r.status !== 'completed')
      .map((r) => r.tableId)
  );

  const tables = store.tables.map((table) => ({
    ...table,
    isAvailableForSlot: table.available && table.capacity >= guests && !bookedTableIds.has(table.id),
    booked: bookedTableIds.has(table.id),
    tooSmall: table.capacity < guests,
  }));

  res.json({ date, time, guests, tables });
});

const reservationCreateSchema = z.object({
  guestName: z.string().trim().min(2).max(80),
  guestEmail: z.string().trim().email().max(120),
  guestPhone: z.string().trim().min(5).max(30),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  guests: z.number().int().min(1).max(10),
  tableId: z.string().min(1).max(40),
  occasion: z.string().trim().max(60).optional(),
  specialRequests: z.string().trim().max(300).optional(),
});

app.post('/api/reservations', attachOptionalAuth, (req: AuthenticatedRequest, res) => {
  const parsed = reservationCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all reservation fields.' });
    return;
  }
  const store = loadStore();
  const table = store.tables.find((t) => t.id === parsed.data.tableId && t.available);
  if (!table) {
    res.status(404).json({ error: 'Selected table is not available.' });
    return;
  }
  if (table.capacity < parsed.data.guests) {
    res.status(400).json({ error: `${table.name} seats up to ${table.capacity} guests.` });
    return;
  }
  const conflict = store.reservations.some(
    (r) =>
      r.date === parsed.data.date &&
      r.time === parsed.data.time &&
      r.tableId === table.id &&
      r.status !== 'cancelled' &&
      r.status !== 'completed'
  );
  if (conflict) {
    res.status(409).json({ error: 'That table was just reserved for this time slot. Please pick another.' });
    return;
  }

  const reservation: ReservationRecord = {
    id: `res-${crypto.randomUUID()}`,
    confirmationCode: `QLR-${crypto.randomInt(1000, 9999)}`,
    userId: req.auth?.role === 'customer' ? req.auth.sub : undefined,
    guestName: parsed.data.guestName,
    guestEmail: parsed.data.guestEmail.toLowerCase(),
    guestPhone: parsed.data.guestPhone,
    date: parsed.data.date,
    time: parsed.data.time,
    guests: parsed.data.guests,
    tableId: table.id,
    tableName: table.name,
    zone: table.zone,
    occasion: parsed.data.occasion,
    specialRequests: parsed.data.specialRequests,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  };

  store.reservations.unshift(reservation);
  pushNotification(store, {
    category: 'reservation',
    severity: 'info',
    title: `New Reservation ${reservation.confirmationCode}`,
    message: `${reservation.guestName} · ${reservation.guests} guests on ${reservation.date} at ${reservation.time} (${reservation.tableName}).`,
    entityRoute: 'reservations',
  });
  saveStore(store);
  broadcastAdminEvent('new_reservation', reservation);
  res.status(201).json({ reservation });
});

// ---------------------------------------------------------------------------
// Contact Form
// ---------------------------------------------------------------------------

app.post('/api/contact', (req, res) => {
  const parsed = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(120),
    subject: z.string().trim().min(2).max(120),
    message: z.string().trim().min(5).max(1500),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all fields in your message.' });
    return;
  }
  const store = loadStore();
  store.messages.unshift({
    id: `msg-${crypto.randomUUID()}`,
    ...parsed.data,
    createdAt: new Date().toISOString(),
  });
  saveStore(store);
  res.status(201).json({ received: true });
});

// ---------------------------------------------------------------------------
// Admin Endpoints (Protected by requireAdmin)
// ---------------------------------------------------------------------------

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const store = loadStore();
  const validOrders = store.orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue = Number(validOrders.reduce((sum, o) => sum + o.total, 0).toFixed(2));
  const pendingOrders = store.orders.filter((o) => o.status === 'pending' || o.status === 'confirmed' || o.status === 'preparing').length;
  const completedOrders = store.orders.filter((o) => o.status === 'completed').length;
  const avgOrderValue = validOrders.length > 0 ? Number((totalRevenue / validOrders.length).toFixed(2)) : 0;

  const uniqueCustomerEmails = new Set([
    ...store.users.map((u) => u.email.toLowerCase()),
    ...store.orders.map((o) => o.customerEmail.toLowerCase()),
  ]);

  // 7-day revenue series
  const seriesMap = new Map<string, { revenue: number; orders: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    seriesMap.set(key, { revenue: 0, orders: 0 });
  }
  for (const order of validOrders) {
    const dayKey = order.createdAt.slice(0, 10);
    if (seriesMap.has(dayKey)) {
      const entry = seriesMap.get(dayKey)!;
      entry.revenue = Number((entry.revenue + order.total).toFixed(2));
      entry.orders += 1;
    }
  }
  const revenueSeries = Array.from(seriesMap.entries()).map(([date, vals]) => ({
    date: date.slice(5),
    ...vals,
  }));

  // Best-sellers & category performance
  const dishStats = new Map<string, { id: string; name: string; quantity: number; revenue: number }>();
  const categoryStats = new Map<string, { revenue: number; count: number }>();

  for (const order of validOrders) {
    for (const item of order.items) {
      const existing = dishStats.get(item.menuItemId) || {
        id: item.menuItemId,
        name: item.name,
        quantity: 0,
        revenue: 0,
      };
      existing.quantity += item.quantity;
      existing.revenue = Number((existing.revenue + item.unitPrice * item.quantity).toFixed(2));
      dishStats.set(item.menuItemId, existing);

      const menuMatch = store.menu.find((m) => m.id === item.menuItemId);
      const catId = menuMatch?.category || 'other';
      const catName = store.categories.find((c) => c.id === catId)?.name || 'Other';
      const catEntry = categoryStats.get(catName) || { revenue: 0, count: 0 };
      catEntry.revenue = Number((catEntry.revenue + item.unitPrice * item.quantity).toFixed(2));
      catEntry.count += item.quantity;
      categoryStats.set(catName, catEntry);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const upcomingReservations = store.reservations
    .filter((r) => r.date >= today && r.status !== 'cancelled')
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const payload: AdminOverviewData = {
    metrics: {
      totalRevenue,
      totalOrders: store.orders.length,
      pendingOrders,
      completedOrders,
      activeCustomers: uniqueCustomerEmails.size,
      upcomingReservations: upcomingReservations.length,
      avgOrderValue,
      todayOrders: store.orders.filter((o) => o.createdAt.slice(0, 10) === today).length,
      lowStockCount: store.ingredients.filter((i) => i.stockQty <= i.reorderLevel).length,
      unreadNotifications: store.notifications.filter((n) => !n.read).length,
    },
    revenueSeries,
    categorySeries: Array.from(categoryStats.entries())
      .map(([category, vals]) => ({ category, ...vals }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6),
    bestSellers: Array.from(dishStats.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6),
    recentOrders: store.orders.slice(0, 8),
    upcomingReservations: upcomingReservations.slice(0, 6),
  };

  res.json(payload);
});

app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const parsed = z.object({
    filename: z.string().min(1).max(100),
    dataUrl: z.string().min(20).max(5_500_000),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid image file under 4MB.' });
    return;
  }
  const match = parsed.data.dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'Only PNG, JPEG, and WebP images are supported.' });
    return;
  }
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 4 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be smaller than 4MB.' });
    return;
  }
  const safeName = `dish-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const target = path.resolve(UPLOADS_DIR, safeName);
  if (!target.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path.' });
    return;
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  fs.writeFileSync(target, buffer);
  res.status(201).json({ url: `/uploads/${safeName}` });
});

const menuItemSchema = z.object({
  name: z.string().trim().min(2).max(90),
  chineseName: z.string().trim().max(24).optional().default(''),
  category: z.string().trim().min(2).max(50),
  description: z.string().trim().min(5).max(500),
  price: z.number().positive().max(2000),
  costPrice: z.number().nonnegative().max(2000).nullable().optional(),
  discountPrice: z.number().positive().max(2000).nullable().optional(),
  image: z.string().trim().max(400).optional(),
  artVariant: z.enum(['celadon', 'plum', 'bamboo', 'porcelain', 'lacquer', 'tea']).default('celadon'),
  ingredients: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  dietary: z.array(z.enum(['Vegetarian', 'Vegan', 'Gluten-Free', 'Contains Nuts', 'Shellfish'])).default([]),
  spiceLevel: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).default(0),
  featured: z.boolean().default(false),
  popular: z.boolean().default(false),
  seasonal: z.boolean().default(false),
  available: z.boolean().default(true),
  prepTimeMins: z.number().int().min(1).max(180).default(15),
  customizations: z.array(z.object({
    id: z.string(),
    name: z.string(),
    required: z.boolean().optional(),
    options: z.array(z.object({ id: z.string(), label: z.string(), priceDelta: z.number() })),
  })).optional(),
  addons: z.array(z.object({
    id: z.string(),
    name: z.string(),
    price: z.number().nonnegative(),
    available: z.boolean(),
  })).optional(),
});

app.post('/api/admin/menu', requireAdmin, (req, res) => {
  const parsed = menuItemSchema.safeParse(req.body);
  if (!parsed.success || !isSafeImageUrl(parsed.data.image)) {
    res.status(400).json({ error: 'Please verify all dish fields and image URL.' });
    return;
  }
  const store = loadStore();
  const item: MenuItem = {
    id: `dish-${crypto.randomUUID().slice(0, 8)}`,
    ...parsed.data,
    image: parsed.data.image || undefined,
  };
  store.menu.unshift(item);
  saveStore(store);
  res.status(201).json({ item });
});

app.put('/api/admin/menu/:id', requireAdmin, (req, res) => {
  const parsed = menuItemSchema.partial().safeParse(req.body);
  if (!parsed.success || !isSafeImageUrl(parsed.data.image)) {
    res.status(400).json({ error: 'Invalid dish update data.' });
    return;
  }
  const store = loadStore();
  const idx = store.menu.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Dish not found.' });
    return;
  }
  store.menu[idx] = { ...store.menu[idx], ...parsed.data };
  saveStore(store);
  res.json({ item: store.menu[idx] });
});

app.delete('/api/admin/menu/:id', requireAdmin, (req, res) => {
  const store = loadStore();
  const before = store.menu.length;
  store.menu = store.menu.filter((m) => m.id !== req.params.id);
  if (store.menu.length === before) {
    res.status(404).json({ error: 'Dish not found.' });
    return;
  }
  saveStore(store);
  res.json({ deleted: true });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const store = loadStore();
  res.json({ orders: store.orders });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const validStatuses: OrderStatus[] = [
    'pending',
    'confirmed',
    'preparing',
    'ready',
    'out_for_delivery',
    'completed',
    'cancelled',
  ];
  const parsed = z.object({
    status: z.enum(validStatuses as [OrderStatus, ...OrderStatus[]]),
    paymentStatus: z.enum(['paid', 'pending']).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  const store = loadStore();
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const prevStatus = order.status;
  order.status = parsed.data.status;
  if (parsed.data.paymentStatus) order.paymentStatus = parsed.data.paymentStatus;
  const nowIso = new Date().toISOString();
  if (parsed.data.status === 'preparing' && !order.prepStartedAt) order.prepStartedAt = nowIso;
  if (parsed.data.status === 'ready' && !order.readyAt) order.readyAt = nowIso;
  if (parsed.data.status === 'completed' && !order.completedAt) order.completedAt = nowIso;
  order.updatedAt = nowIso;
  if (parsed.data.status === 'cancelled' && prevStatus !== 'cancelled') {
    pushNotification(store, {
      category: 'cancelled',
      severity: 'warning',
      title: `Order Cancelled: ${order.orderNumber}`,
      message: `${order.customerName}'s order was marked cancelled.`,
      entityRoute: 'all-orders',
    });
  }
  saveStore(store);
  broadcastAdminEvent('order_updated', order);
  res.json({ order });
});

app.get('/api/admin/reservations', requireAdmin, (_req, res) => {
  const store = loadStore();
  res.json({ reservations: store.reservations, tables: store.tables });
});

app.patch('/api/admin/reservations/:id', requireAdmin, (req, res) => {
  const validStatuses: ReservationStatus[] = ['confirmed', 'pending', 'seated', 'completed', 'cancelled'];
  const parsed = z.object({
    status: z.enum(validStatuses as [ReservationStatus, ...ReservationStatus[]]).optional(),
    tableId: z.string().min(1).max(40).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reservation update.' });
    return;
  }
  const store = loadStore();
  const reservation = store.reservations.find((r) => r.id === req.params.id);
  if (!reservation) {
    res.status(404).json({ error: 'Reservation not found.' });
    return;
  }
  if (parsed.data.status) reservation.status = parsed.data.status;
  if (parsed.data.tableId) {
    const table = store.tables.find((t) => t.id === parsed.data.tableId);
    if (table) {
      reservation.tableId = table.id;
      reservation.tableName = table.name;
      reservation.zone = table.zone;
    }
  }
  saveStore(store);
  res.json({ reservation });
});

app.patch('/api/admin/tables/:id', requireAdmin, (req, res) => {
  const parsed = z.object({ available: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid table update.' });
    return;
  }
  const store = loadStore();
  const table = store.tables.find((t) => t.id === req.params.id);
  if (!table) {
    res.status(404).json({ error: 'Table not found.' });
    return;
  }
  table.available = parsed.data.available;
  saveStore(store);
  res.json({ table });
});

app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const store = loadStore();
  const customerMap = new Map<
    string,
    {
      id: string;
      name: string;
      email: string;
      phone: string;
      registered: boolean;
      orderCount: number;
      totalSpent: number;
      lastOrderAt: string | null;
      reservationCount: number;
    }
  >();

  for (const user of store.users) {
    customerMap.set(user.email.toLowerCase(), {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      registered: true,
      orderCount: 0,
      totalSpent: 0,
      lastOrderAt: null,
      reservationCount: 0,
    });
  }

  for (const order of store.orders) {
    const key = order.customerEmail.toLowerCase();
    const existing = customerMap.get(key) || {
      id: `guest-${key}`,
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone,
      registered: false,
      orderCount: 0,
      totalSpent: 0,
      lastOrderAt: null,
      reservationCount: 0,
    };
    existing.orderCount += 1;
    if (order.status !== 'cancelled') {
      existing.totalSpent = Number((existing.totalSpent + order.total).toFixed(2));
    }
    if (!existing.lastOrderAt || order.createdAt > existing.lastOrderAt) {
      existing.lastOrderAt = order.createdAt;
    }
    customerMap.set(key, existing);
  }

  for (const r of store.reservations) {
    const key = r.guestEmail.toLowerCase();
    const existing = customerMap.get(key);
    if (existing) {
      existing.reservationCount += 1;
    }
  }

  res.json({
    customers: Array.from(customerMap.values()).sort((a, b) => b.totalSpent - a.totalSpent),
    messages: store.messages.slice(0, 20),
  });
});

app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
  const store = loadStore();
  res.json({ coupons: store.coupons });
});

const couponSchema = z.object({
  code: z.string().trim().min(3).max(24),
  description: z.string().trim().min(3).max(160),
  type: z.enum(['percent', 'fixed']),
  value: z.number().positive().max(500),
  minOrder: z.number().nonnegative().max(10000),
  active: z.boolean().default(true),
  expiresAt: z.string().optional(),
});

app.post('/api/admin/coupons', requireAdmin, (req, res) => {
  const parsed = couponSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coupon details.' });
    return;
  }
  const store = loadStore();
  const code = parsed.data.code.toUpperCase();
  if (store.coupons.some((c) => c.code.toUpperCase() === code)) {
    res.status(409).json({ error: 'A coupon with this code already exists.' });
    return;
  }
  const coupon = {
    id: `cp-${crypto.randomUUID().slice(0, 8)}`,
    ...parsed.data,
    code,
    usageCount: 0,
  };
  store.coupons.unshift(coupon);
  saveStore(store);
  res.status(201).json({ coupon });
});

app.patch('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const parsed = couponSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coupon update.' });
    return;
  }
  const store = loadStore();
  const coupon = store.coupons.find((c) => c.id === req.params.id);
  if (!coupon) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  Object.assign(coupon, parsed.data);
  if (parsed.data.code) coupon.code = parsed.data.code.toUpperCase();
  saveStore(store);
  res.json({ coupon });
});

app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const store = loadStore();
  store.coupons = store.coupons.filter((c) => c.id !== req.params.id);
  saveStore(store);
  res.json({ deleted: true });
});

const settingsSchema = z.object({
  name: z.string().trim().min(2).max(80),
  chineseName: z.string().trim().max(24),
  tagline: z.string().trim().max(140),
  address: z.string().trim().min(3).max(160),
  city: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(5).max(40),
  email: z.string().trim().email().max(120),
  currency: z.string().trim().min(3).max(4),
  taxRate: z.number().min(0).max(0.3),
  deliveryFee: z.number().min(0).max(100),
  freeDeliveryThreshold: z.number().min(0).max(1000),
  hours: z.object({
    morning: z.string().trim().max(80),
    lunch: z.string().trim().max(80),
    evening: z.string().trim().max(80),
    weekend: z.string().trim().max(80),
  }),
  promoBanner: z.object({
    enabled: z.boolean(),
    headline: z.string().trim().max(120),
    subtext: z.string().trim().max(240),
    couponCode: z.string().trim().max(32).optional(),
  }),
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please check your restaurant settings values.' });
    return;
  }
  const store = loadStore();
  store.settings = parsed.data;
  saveStore(store);
  res.json({ settings: store.settings });
});

// Mount enterprise admin CMS, Analytics, RBAC, Inventory, Marketing, Finance & SSE routes
registerAdminRoutes(app, UPLOADS_DIR);

// ---------------------------------------------------------------------------
// Frontend Hosting (Vite Middleware in Dev / Static dist in Prod)
// ---------------------------------------------------------------------------

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR);

  if (isProd) {
    app.use(express.static(DIST_DIR));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Qīnglín House server running on http://localhost:${PORT}`);
  });
}

const isMainModule =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  (process.argv[1].endsWith('server.ts') || process.argv[1].endsWith('server.js'));

if (!IS_VERCEL && isMainModule) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export { app, startServer };
export default app;
