import type { Express, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import {
  getEffectivePermissions,
  hashPassword,
  requireAdmin,
  requirePermission,
  type AuthenticatedRequest,
} from './auth.ts';
import {
  ALL_PERMISSIONS,
  ROLE_DEFAULT_PERMISSIONS,
  createDefaultCmsConfig,
  estimateDishCost,
} from './defaults.ts';
import { addEventClient, broadcastAdminEvent } from './events.ts';
import {
  loadStore,
  pushNotification,
  recordAudit,
  saveStore,
  syncIngredientAvailability,
  toPublicStaff,
} from './store.ts';
import type {
  AdminRole,
  CmsSiteConfig,
  OrderRecord,
  PermissionKey,
  ResolvedTimeTheme,
} from '../src/types/index.ts';

function actorOf(req: AuthenticatedRequest) {
  return {
    actorId: req.auth?.sub || 'admin-root',
    actorName: req.auth?.name || 'Restaurant Director',
    actorRole: (req.auth?.adminRole || 'super_admin') as AdminRole,
  };
}

function getDateWindow(range: string, customStart?: string, customEnd?: string) {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  switch (range) {
    case 'today':
      break;
    case 'yesterday':
      start.setDate(start.getDate() - 1);
      end.setDate(end.getDate() - 1);
      break;
    case '7d':
      start.setDate(start.getDate() - 6);
      break;
    case '30d':
      start.setDate(start.getDate() - 29);
      break;
    case '90d':
      start.setDate(start.getDate() - 89);
      break;
    case 'year':
      start.setMonth(0, 1);
      break;
    case 'custom': {
      if (customStart && /^\d{4}-\d{2}-\d{2}$/.test(customStart)) {
        const s = new Date(`${customStart}T00:00:00`);
        if (!Number.isNaN(s.getTime())) start.setTime(s.getTime());
      } else {
        start.setDate(start.getDate() - 29);
      }
      if (customEnd && /^\d{4}-\d{2}-\d{2}$/.test(customEnd)) {
        const e = new Date(`${customEnd}T23:59:59.999`);
        if (!Number.isNaN(e.getTime())) end.setTime(e.getTime());
      }
      break;
    }
    default:
      start.setDate(start.getDate() - 29);
  }

  const durationMs = Math.max(86400_000, end.getTime() - start.getTime() + 1);
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - durationMs + 1);

  return { start, end, prevStart, prevEnd };
}

function calcOrderCost(order: OrderRecord, menuMap: Map<string, number>): number {
  let sum = 0;
  for (const item of order.items) {
    const unitCost = typeof item.unitCost === 'number' ? item.unitCost : (menuMap.get(item.menuItemId) ?? item.unitPrice * 0.31);
    sum += unitCost * item.quantity;
  }
  return Number(sum.toFixed(2));
}

function sendCsv(res: Response, filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? '' : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const body = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(body);
}

export function registerAdminRoutes(app: Express, uploadsDir: string) {
  // -------------------------------------------------------------------------
  // Real-Time Server-Sent Events Stream (Bearer header authenticated via fetch)
  // -------------------------------------------------------------------------
  app.get('/api/admin/stream', requireAdmin, (_req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, at: new Date().toISOString() })}\n\n`);
    addEventClient(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 25000);
    res.on('close', () => clearInterval(keepAlive));
  });

  // Current admin session info
  app.get('/api/admin/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    res.json({
      user: {
        id: req.auth!.sub,
        name: req.auth!.name || 'Restaurant Director',
        email: req.auth!.email,
        adminRole: req.auth!.adminRole || 'super_admin',
        permissions: getEffectivePermissions(req.auth),
      },
      allPermissions: ALL_PERMISSIONS,
      roleDefaults: ROLE_DEFAULT_PERMISSIONS,
    });
  });

  // -------------------------------------------------------------------------
  // Deep Analytics & Business Intelligence (100% database-driven)
  // -------------------------------------------------------------------------
  app.get('/api/admin/analytics', requirePermission('analytics.view'), (req, res) => {
    const store = loadStore();
    const range = String(req.query.range || '30d');
    const customStart = typeof req.query.start === 'string' ? req.query.start : undefined;
    const customEnd = typeof req.query.end === 'string' ? req.query.end : undefined;
    const { start, end, prevStart, prevEnd } = getDateWindow(range, customStart, customEnd);

    const menuCostMap = new Map(store.menu.map((m) => [m.id, estimateDishCost(m)]));
    const menuCatMap = new Map(store.menu.map((m) => [m.id, m.category]));
    const catNameMap = new Map(store.categories.map((c) => [c.id, c.name]));

    const inRange = (iso: string, a: Date, b: Date) => {
      const t = new Date(iso).getTime();
      return !Number.isNaN(t) && t >= a.getTime() && t <= b.getTime();
    };

    const ordersInWindow = store.orders.filter((o) => inRange(o.createdAt, start, end));
    const prevOrders = store.orders.filter((o) => inRange(o.createdAt, prevStart, prevEnd));

    const validOrders = ordersInWindow.filter((o) => o.status !== 'cancelled');
    const prevValidOrders = prevOrders.filter((o) => o.status !== 'cancelled');
    const cancelledOrders = ordersInWindow.filter((o) => o.status === 'cancelled');

    const grossRevenue = Number(validOrders.reduce((s, o) => s + o.subtotal, 0).toFixed(2));
    const discounts = Number(validOrders.reduce((s, o) => s + o.discount, 0).toFixed(2));
    const deliveryRevenue = Number(validOrders.reduce((s, o) => s + o.deliveryFee, 0).toFixed(2));
    const taxes = Number(validOrders.reduce((s, o) => s + o.tax, 0).toFixed(2));
    const netRevenue = Number(validOrders.reduce((s, o) => s + o.total, 0).toFixed(2));
    const prevRevenue = Number(prevValidOrders.reduce((s, o) => s + o.total, 0).toFixed(2));

    const expensesInWindow = store.expenses.filter((e) => inRange(`${e.date}T12:00:00`, start, end));
    const totalExpenses = Number(expensesInWindow.reduce((s, e) => s + e.amount, 0).toFixed(2));

    const refundsInWindow = store.refunds.filter(
      (r) => r.status !== 'rejected' && inRange(r.createdAt, start, end)
    );
    const totalRefunds = Number(refundsInWindow.reduce((s, r) => s + r.amount, 0).toFixed(2));

    const cogs = Number(validOrders.reduce((s, o) => s + calcOrderCost(o, menuCostMap), 0).toFixed(2));
    const estimatedProfit = Number((grossRevenue - discounts - totalRefunds - cogs - totalExpenses).toFixed(2));

    const avgOrderValue = validOrders.length > 0 ? Number((netRevenue / validOrders.length).toFixed(2)) : 0;
    const prevAov = prevValidOrders.length > 0 ? Number((prevRevenue / prevValidOrders.length).toFixed(2)) : 0;

    // Daily series (grouped by day)
    const dayMap = new Map<string, { date: string; revenue: number; expenses: number; cogs: number; profit: number; orders: number; cancelled: number }>();
    const daySpan = Math.min(90, Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400_000) + 1));
    for (let i = daySpan - 1; i >= 0; i--) {
      const d = new Date(end);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dayMap.set(key, { date: key.slice(5), revenue: 0, expenses: 0, cogs: 0, profit: 0, orders: 0, cancelled: 0 });
    }
    for (const o of ordersInWindow) {
      const key = o.createdAt.slice(0, 10);
      const bucket = dayMap.get(key);
      if (!bucket) continue;
      if (o.status === 'cancelled') {
        bucket.cancelled += 1;
      } else {
        bucket.revenue = Number((bucket.revenue + o.total).toFixed(2));
        bucket.cogs = Number((bucket.cogs + calcOrderCost(o, menuCostMap)).toFixed(2));
        bucket.orders += 1;
      }
    }
    for (const e of expensesInWindow) {
      const bucket = dayMap.get(e.date);
      if (bucket) {
        bucket.expenses = Number((bucket.expenses + e.amount).toFixed(2));
      }
    }
    const timelineSeries = Array.from(dayMap.values()).map((b) => ({
      ...b,
      profit: Number((b.revenue - b.cogs - b.expenses).toFixed(2)),
    }));

    // Payment breakdown
    const payMap = new Map<string, { method: string; revenue: number; count: number }>();
    for (const o of validOrders) {
      const label = o.paymentMethod === 'apple_pay' ? 'Apple Pay' : o.paymentMethod === 'cash_on_pickup' ? 'Cash on Pickup' : 'Card';
      const cur = payMap.get(label) || { method: label, revenue: 0, count: 0 };
      cur.revenue = Number((cur.revenue + o.total).toFixed(2));
      cur.count += 1;
      payMap.set(label, cur);
    }

    // Category performance
    const catMap = new Map<string, { category: string; revenue: number; quantity: number; cost: number; profit: number }>();
    const dishMap = new Map<string, { id: string; name: string; category: string; quantity: number; revenue: number; cost: number; profit: number; marginPct: number }>();
    const comboMap = new Map<string, number>();

    for (const o of validOrders) {
      const names = [...new Set(o.items.map((i) => i.name))].sort();
      for (let i = 0; i < names.length; i++) {
        for (let j = i + 1; j < names.length; j++) {
          const key = `${names[i]} + ${names[j]}`;
          comboMap.set(key, (comboMap.get(key) || 0) + 1);
        }
      }
      for (const item of o.items) {
        const catId = menuCatMap.get(item.menuItemId) || 'other';
        const catName = catNameMap.get(catId) || 'Other';
        const itemRev = Number((item.unitPrice * item.quantity).toFixed(2));
        const unitCost = typeof item.unitCost === 'number' ? item.unitCost : (menuCostMap.get(item.menuItemId) ?? item.unitPrice * 0.31);
        const itemCost = Number((unitCost * item.quantity).toFixed(2));

        const cRec = catMap.get(catName) || { category: catName, revenue: 0, quantity: 0, cost: 0, profit: 0 };
        cRec.revenue = Number((cRec.revenue + itemRev).toFixed(2));
        cRec.quantity += item.quantity;
        cRec.cost = Number((cRec.cost + itemCost).toFixed(2));
        cRec.profit = Number((cRec.revenue - cRec.cost).toFixed(2));
        catMap.set(catName, cRec);

        const dRec = dishMap.get(item.menuItemId) || { id: item.menuItemId, name: item.name, category: catName, quantity: 0, revenue: 0, cost: 0, profit: 0, marginPct: 0 };
        dRec.quantity += item.quantity;
        dRec.revenue = Number((dRec.revenue + itemRev).toFixed(2));
        dRec.cost = Number((dRec.cost + itemCost).toFixed(2));
        dRec.profit = Number((dRec.revenue - dRec.cost).toFixed(2));
        dRec.marginPct = dRec.revenue > 0 ? Number(((dRec.profit / dRec.revenue) * 100).toFixed(1)) : 0;
        dishMap.set(item.menuItemId, dRec);
      }
    }

    // Order status, peak hours, weekdays, fulfillment
    const statusMap = new Map<string, number>();
    const hourBuckets = Array.from({ length: 24 }, (_, h) => ({ hour: `${String(h).padStart(2, '0')}:00`, orders: 0, revenue: 0 }));
    const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weekdayBuckets = weekdayNames.map((day) => ({ day, orders: 0, revenue: 0 }));
    let deliveryCount = 0;
    let pickupCount = 0;
    let prepTotal = 0;
    let prepCount = 0;

    for (const o of ordersInWindow) {
      statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);
      if (o.status !== 'cancelled') {
        const dt = new Date(o.createdAt);
        const h = dt.getHours();
        const wd = dt.getDay();
        hourBuckets[h].orders += 1;
        hourBuckets[h].revenue = Number((hourBuckets[h].revenue + o.total).toFixed(2));
        weekdayBuckets[wd].orders += 1;
        weekdayBuckets[wd].revenue = Number((weekdayBuckets[wd].revenue + o.total).toFixed(2));
        if (o.type === 'delivery') deliveryCount += 1;
        else pickupCount += 1;
      }
      if (o.prepStartedAt && o.readyAt) {
        const mins = (new Date(o.readyAt).getTime() - new Date(o.prepStartedAt).getTime()) / 60000;
        if (mins > 0 && mins < 180) {
          prepTotal += mins;
          prepCount += 1;
        }
      }
    }

    // Customers analytics
    const custLifetime = new Map<string, { email: string; name: string; orders: number; spent: number; firstAt: string; lastAt: string }>();
    for (const o of store.orders.filter((x) => x.status !== 'cancelled')) {
      const k = o.customerEmail.toLowerCase();
      const cur = custLifetime.get(k) || { email: k, name: o.customerName, orders: 0, spent: 0, firstAt: o.createdAt, lastAt: o.createdAt };
      cur.orders += 1;
      cur.spent = Number((cur.spent + o.total).toFixed(2));
      if (o.createdAt < cur.firstAt) cur.firstAt = o.createdAt;
      if (o.createdAt > cur.lastAt) cur.lastAt = o.createdAt;
      custLifetime.set(k, cur);
    }
    const totalCustomers = new Set([...store.users.map((u) => u.email.toLowerCase()), ...custLifetime.keys()]).size;
    const returningCustomers = Array.from(custLifetime.values()).filter((c) => c.orders > 1).length;
    const newCustomers = Math.max(0, totalCustomers - returningCustomers);
    const topCustomers = Array.from(custLifetime.values()).sort((a, b) => b.spent - a.spent).slice(0, 8);
    const avgSpending = custLifetime.size > 0 ? Number((Array.from(custLifetime.values()).reduce((s, c) => s + c.spent, 0) / custLifetime.size).toFixed(2)) : 0;

    // Expense breakdown
    const expCatMap = new Map<string, number>();
    for (const e of expensesInWindow) {
      expCatMap.set(e.category, Number(((expCatMap.get(e.category) || 0) + e.amount).toFixed(2)));
    }

    // Reservations / Operational utilization
    const resInWindow = store.reservations.filter((r) => inRange(`${r.date}T12:00:00`, start, end));
    const totalSeats = store.tables.reduce((s, t) => s + t.capacity, 0);
    const bookedSeats = resInWindow.filter((r) => r.status !== 'cancelled').reduce((s, r) => s + r.guests, 0);
    const utilizationPct = totalSeats > 0 ? Math.min(100, Number(((bookedSeats / Math.max(1, totalSeats * Math.min(daySpan, 7))) * 100).toFixed(1))) : 0;

    // Dish velocity ranking
    const dishPerf = Array.from(dishMap.values()).sort((a, b) => b.revenue - a.revenue);
    const leastSellers = [...store.menu]
      .map((m) => dishMap.get(m.id) || { id: m.id, name: m.name, category: catNameMap.get(m.category) || m.category, quantity: 0, revenue: 0, cost: 0, profit: 0, marginPct: 0 })
      .sort((a, b) => a.quantity - b.quantity)
      .slice(0, 8);

    res.json({
      range,
      window: { start: start.toISOString(), end: end.toISOString() },
      kpis: {
        grossRevenue,
        netRevenue,
        prevRevenue,
        revenueDeltaPct: prevRevenue > 0 ? Number((((netRevenue - prevRevenue) / prevRevenue) * 100).toFixed(1)) : 0,
        totalExpenses,
        cogs,
        discounts,
        taxes,
        deliveryRevenue,
        totalRefunds,
        estimatedProfit,
        orderCount: ordersInWindow.length,
        validOrderCount: validOrders.length,
        cancelledCount: cancelledOrders.length,
        cancellationRate: ordersInWindow.length > 0 ? Number(((cancelledOrders.length / ordersInWindow.length) * 100).toFixed(1)) : 0,
        avgOrderValue,
        prevAov,
        totalCustomers,
        newCustomers,
        returningCustomers,
        retentionRate: totalCustomers > 0 ? Number(((returningCustomers / totalCustomers) * 100).toFixed(1)) : 0,
        avgSpending,
        avgPrepMins: prepCount > 0 ? Number((prepTotal / prepCount).toFixed(1)) : store.systemConfig.delivery.avgPrepMins,
        avgDeliveryMins: store.systemConfig.delivery.avgDeliveryMins,
        reservationCount: resInWindow.length,
        tableUtilizationPct: utilizationPct,
      },
      timelineSeries,
      paymentBreakdown: Array.from(payMap.values()),
      categoryPerformance: Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue),
      bestSellers: dishPerf.slice(0, 10),
      leastSellers,
      popularCombos: Array.from(comboMap.entries()).map(([pair, count]) => ({ pair, count })).sort((a, b) => b.count - a.count).slice(0, 6),
      statusDistribution: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
      peakHours: hourBuckets.filter((h) => h.orders > 0 || Number(h.hour.slice(0, 2)) >= 11 && Number(h.hour.slice(0, 2)) <= 22),
      weekdayDistribution: weekdayBuckets,
      fulfillmentSplit: [
        { type: 'Delivery', count: deliveryCount },
        { type: 'Pickup', count: pickupCount },
      ],
      topCustomers,
      expenseBreakdown: Array.from(expCatMap.entries()).map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount),
    });
  });

  // CSV Exports
  app.get('/api/admin/reports/export', requirePermission('reports.export'), (req, res) => {
    const store = loadStore();
    const type = String(req.query.type || 'orders');
    if (type === 'orders') {
      sendCsv(
        res,
        'qinglin-orders.csv',
        ['Order #', 'Date', 'Customer', 'Email', 'Type', 'Payment', 'Status', 'Subtotal', 'Discount', 'Tax', 'Delivery Fee', 'Total'],
        store.orders.map((o) => [o.orderNumber, o.createdAt, o.customerName, o.customerEmail, o.type, o.paymentMethod, o.status, o.subtotal, o.discount, o.tax, o.deliveryFee, o.total])
      );
      return;
    }
    if (type === 'menu') {
      sendCsv(
        res,
        'qinglin-menu.csv',
        ['ID', 'Name', 'Chinese', 'Category', 'Price', 'Cost', 'Discount Price', 'Available', 'Featured', 'Seasonal'],
        store.menu.map((m) => [m.id, m.name, m.chineseName, m.category, m.price, m.costPrice ?? '', m.discountPrice ?? '', m.available ? 'Yes' : 'No', m.featured ? 'Yes' : 'No', m.seasonal ? 'Yes' : 'No'])
      );
      return;
    }
    if (type === 'expenses') {
      sendCsv(
        res,
        'qinglin-expenses.csv',
        ['Date', 'Category', 'Vendor', 'Description', 'Payment Method', 'Amount'],
        store.expenses.map((e) => [e.date, e.category, e.vendor, e.description, e.paymentMethod, e.amount])
      );
      return;
    }
    if (type === 'inventory') {
      sendCsv(
        res,
        'qinglin-inventory.csv',
        ['SKU', 'Ingredient', 'Category', 'Stock Qty', 'Unit', 'Reorder Level', 'Unit Cost', 'Supplier', 'Auto Disable Dish'],
        store.ingredients.map((i) => [i.sku, i.name, i.category, i.stockQty, i.unit, i.reorderLevel, i.unitCost, i.supplierName, i.autoDisableDish ? 'Yes' : 'No'])
      );
      return;
    }
    if (type === 'customers') {
      const custs = new Map<string, { name: string; email: string; orders: number; spent: number }>();
      for (const o of store.orders.filter((x) => x.status !== 'cancelled')) {
        const k = o.customerEmail.toLowerCase();
        const c = custs.get(k) || { name: o.customerName, email: k, orders: 0, spent: 0 };
        c.orders += 1;
        c.spent = Number((c.spent + o.total).toFixed(2));
        custs.set(k, c);
      }
      sendCsv(
        res,
        'qinglin-customers.csv',
        ['Name', 'Email', 'Completed Orders', 'Total Spent'],
        Array.from(custs.values()).map((c) => [c.name, c.email, c.orders, c.spent])
      );
      return;
    }
    res.status(400).json({ error: 'Unknown export type.' });
  });

  // -------------------------------------------------------------------------
  // Dashboard Widget Layout Persistence
  // -------------------------------------------------------------------------
  app.put('/api/admin/dashboard-layout', requirePermission('dashboard.view'), (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      layout: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          type: z.string(),
          visible: z.boolean(),
          order: z.number(),
          size: z.enum(['sm', 'md', 'lg']),
        })
      ),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid widget layout.' });
      return;
    }
    const store = loadStore();
    store.cmsDraft.dashboardLayout = parsed.data.layout as CmsSiteConfig['dashboardLayout'];
    store.cmsPublished.dashboardLayout = parsed.data.layout as CmsSiteConfig['dashboardLayout'];
    recordAudit(store, { ...actorOf(req), action: 'UPDATE_DASHBOARD_LAYOUT', entity: 'dashboard', details: `Updated ${parsed.data.layout.length} dashboard widgets.` });
    saveStore(store);
    res.json({ layout: store.cmsPublished.dashboardLayout });
  });

  // -------------------------------------------------------------------------
  // Notifications & Audit Logs
  // -------------------------------------------------------------------------
  app.get('/api/admin/notifications', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({
      notifications: store.notifications,
      unreadCount: store.notifications.filter((n) => !n.read).length,
    });
  });

  app.post('/api/admin/notifications/read-all', requireAdmin, (_req, res) => {
    const store = loadStore();
    for (const n of store.notifications) n.read = true;
    saveStore(store);
    res.json({ ok: true });
  });

  app.patch('/api/admin/notifications/:id/read', requireAdmin, (req, res) => {
    const store = loadStore();
    const item = store.notifications.find((n) => n.id === req.params.id);
    if (item) item.read = true;
    saveStore(store);
    res.json({ ok: true });
  });

  app.get('/api/admin/audit-logs', requirePermission('audit.view'), (req, res) => {
    const store = loadStore();
    const q = String(req.query.q || '').toLowerCase();
    const logs = q
      ? store.auditLogs.filter((l) => `${l.actorName} ${l.action} ${l.entity} ${l.details}`.toLowerCase().includes(q))
      : store.auditLogs;
    res.json({ logs: logs.slice(0, 200) });
  });

  // -------------------------------------------------------------------------
  // Enhanced Order Operations (driver, priority, prep timer timestamps)
  // -------------------------------------------------------------------------
  app.patch('/api/admin/orders/:id/meta', requirePermission('orders.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({
      priority: z.enum(['normal', 'high', 'rush']).optional(),
      assignedDriver: z.string().trim().max(80).optional(),
      notes: z.string().trim().max(300).optional(),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order update.' });
      return;
    }
    const store = loadStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    Object.assign(order, parsed.data);
    order.updatedAt = new Date().toISOString();
    recordAudit(store, { ...actorOf(req), action: 'UPDATE_ORDER_META', entity: 'order', entityId: order.id, details: `Updated ${order.orderNumber} dispatch details.` });
    saveStore(store);
    broadcastAdminEvent('order_updated', order);
    res.json({ order });
  });

  // -------------------------------------------------------------------------
  // Categories CRUD
  // -------------------------------------------------------------------------
  app.get('/api/admin/categories', requirePermission('menu.view'), (_req, res) => {
    const store = loadStore();
    res.json({ categories: store.categories });
  });

  const categorySchema = z.object({
    id: z.string().trim().min(2).max(50).optional(),
    name: z.string().trim().min(2).max(60),
    chineseName: z.string().trim().max(24).default(''),
    description: z.string().trim().max(240).default(''),
    image: z.string().trim().max(400).optional(),
    visible: z.boolean().default(true),
    sortOrder: z.number().int().optional(),
  });

  app.post('/api/admin/categories', requirePermission('menu.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid category fields.' });
      return;
    }
    const store = loadStore();
    const slug = parsed.data.id || parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (store.categories.some((c) => c.id === slug)) {
      res.status(409).json({ error: 'Category slug already exists.' });
      return;
    }
    const cat = { ...parsed.data, id: slug, sortOrder: parsed.data.sortOrder ?? store.categories.length };
    store.categories.push(cat);
    recordAudit(store, { ...actorOf(req), action: 'CREATE_CATEGORY', entity: 'category', entityId: slug, details: `Added category "${cat.name}".` });
    saveStore(store);
    res.status(201).json({ category: cat });
  });

  app.put('/api/admin/categories/:id', requirePermission('menu.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = categorySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid category update.' });
      return;
    }
    const store = loadStore();
    const idx = store.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    store.categories[idx] = { ...store.categories[idx], ...parsed.data };
    recordAudit(store, { ...actorOf(req), action: 'UPDATE_CATEGORY', entity: 'category', entityId: req.params.id, details: `Updated category "${store.categories[idx].name}".` });
    saveStore(store);
    res.json({ category: store.categories[idx] });
  });

  app.delete('/api/admin/categories/:id', requirePermission('menu.manage'), (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    store.categories = store.categories.filter((c) => c.id !== req.params.id);
    recordAudit(store, { ...actorOf(req), action: 'DELETE_CATEGORY', entity: 'category', entityId: req.params.id, details: `Removed category ${req.params.id}.` });
    saveStore(store);
    res.json({ deleted: true });
  });

  // -------------------------------------------------------------------------
  // Inventory: Ingredients, Suppliers, Purchase Records
  // -------------------------------------------------------------------------
  app.get('/api/admin/inventory', requirePermission('inventory.manage'), (_req, res) => {
    const store = loadStore();
    res.json({ ingredients: store.ingredients, suppliers: store.suppliers, purchases: store.purchases });
  });

  const ingredientSchema = z.object({
    name: z.string().trim().min(2).max(80),
    sku: z.string().trim().min(2).max(30),
    category: z.string().trim().min(2).max(40),
    unit: z.string().trim().min(1).max(20),
    stockQty: z.number().min(0),
    reorderLevel: z.number().min(0),
    unitCost: z.number().min(0),
    supplierName: z.string().trim().min(2).max(80),
    supplierId: z.string().optional(),
    linkedDishIds: z.array(z.string()).default([]),
    autoDisableDish: z.boolean().default(true),
  });

  app.post('/api/admin/inventory/ingredients', requirePermission('inventory.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = ingredientSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid ingredient details.' });
      return;
    }
    const store = loadStore();
    const ing = { id: `ing-${crypto.randomUUID().slice(0, 8)}`, ...parsed.data, lastRestockedAt: new Date().toISOString() };
    store.ingredients.unshift(ing);
    const disabled = syncIngredientAvailability(store, ing.id);
    recordAudit(store, { ...actorOf(req), action: 'CREATE_INGREDIENT', entity: 'ingredient', entityId: ing.id, details: `Created ingredient "${ing.name}".` });
    saveStore(store);
    res.status(201).json({ ingredient: ing, disabledDishes: disabled });
  });

  app.patch('/api/admin/inventory/ingredients/:id', requirePermission('inventory.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = ingredientSchema.partial().extend({ adjustDelta: z.number().optional() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid ingredient update.' });
      return;
    }
    const store = loadStore();
    const ing = store.ingredients.find((i) => i.id === req.params.id);
    if (!ing) {
      res.status(404).json({ error: 'Ingredient not found.' });
      return;
    }
    const { adjustDelta, ...rest } = parsed.data;
    Object.assign(ing, rest);
    if (typeof adjustDelta === 'number') {
      ing.stockQty = Number(Math.max(0, ing.stockQty + adjustDelta).toFixed(2));
      if (adjustDelta > 0) ing.lastRestockedAt = new Date().toISOString();
    }
    const disabledDishes = syncIngredientAvailability(store, ing.id);
    if (ing.stockQty > 0 && ing.autoDisableDish) {
      // Optional info note without silently overriding manual dish toggles
    }
    recordAudit(store, { ...actorOf(req), action: 'ADJUST_STOCK', entity: 'ingredient', entityId: ing.id, details: `${ing.name} stock set to ${ing.stockQty} ${ing.unit}.` });
    saveStore(store);
    res.json({ ingredient: ing, disabledDishes });
  });

  app.post('/api/admin/inventory/suppliers', requirePermission('inventory.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({
      name: z.string().trim().min(2).max(80),
      contactName: z.string().trim().min(2).max(80),
      email: z.string().trim().email(),
      phone: z.string().trim().min(5).max(30),
      category: z.string().trim().min(2).max(50),
      leadTimeDays: z.number().int().min(1).max(90),
      rating: z.number().min(1).max(5).default(4.8),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid supplier details.' });
      return;
    }
    const store = loadStore();
    const sup = { id: `sup-${crypto.randomUUID().slice(0, 8)}`, ...parsed.data };
    store.suppliers.unshift(sup);
    recordAudit(store, { ...actorOf(req), action: 'CREATE_SUPPLIER', entity: 'supplier', entityId: sup.id, details: `Added supplier "${sup.name}".` });
    saveStore(store);
    res.status(201).json({ supplier: sup });
  });

  app.post('/api/admin/inventory/purchases', requirePermission('inventory.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({
      supplierId: z.string().min(1),
      ingredientId: z.string().min(1),
      quantity: z.number().positive(),
      totalCost: z.number().nonnegative(),
      notes: z.string().max(240).optional(),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid purchase record.' });
      return;
    }
    const store = loadStore();
    const sup = store.suppliers.find((s) => s.id === parsed.data.supplierId);
    const ing = store.ingredients.find((i) => i.id === parsed.data.ingredientId);
    if (!sup || !ing) {
      res.status(404).json({ error: 'Supplier or ingredient not found.' });
      return;
    }
    const purchase = {
      id: `pur-${crypto.randomUUID().slice(0, 8)}`,
      supplierId: sup.id,
      supplierName: sup.name,
      ingredientId: ing.id,
      ingredientName: ing.name,
      quantity: parsed.data.quantity,
      unit: ing.unit,
      totalCost: parsed.data.totalCost,
      purchasedAt: new Date().toISOString(),
      notes: parsed.data.notes,
    };
    store.purchases.unshift(purchase);
    ing.stockQty = Number((ing.stockQty + parsed.data.quantity).toFixed(2));
    ing.lastRestockedAt = purchase.purchasedAt;
    // Also record as an ingredient expense for accurate financial tracking
    store.expenses.unshift({
      id: `exp-${crypto.randomUUID().slice(0, 8)}`,
      category: 'ingredients',
      vendor: sup.name,
      description: `Restocked ${parsed.data.quantity} ${ing.unit} ${ing.name}`,
      amount: parsed.data.totalCost,
      date: purchase.purchasedAt.slice(0, 10),
      paymentMethod: 'bank',
      createdAt: purchase.purchasedAt,
    });
    recordAudit(store, { ...actorOf(req), action: 'RECORD_PURCHASE', entity: 'purchase', entityId: purchase.id, details: `Purchased ${purchase.quantity} ${purchase.unit} ${ing.name} ($${purchase.totalCost}).` });
    saveStore(store);
    res.status(201).json({ purchase, ingredient: ing });
  });

  // -------------------------------------------------------------------------
  // Tables Extended Management
  // -------------------------------------------------------------------------
  app.post('/api/admin/tables', requirePermission('tables.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({
      code: z.string().trim().min(1).max(10),
      name: z.string().trim().min(2).max(60),
      zone: z.enum(['Courtyard', 'Main Hall', 'Tea Room', 'Private Suite']),
      capacity: z.number().int().min(1).max(20),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid table data.' });
      return;
    }
    const store = loadStore();
    const table = { id: `t-${crypto.randomUUID().slice(0, 6)}`, ...parsed.data, available: true, occupancyStatus: 'open' as const };
    store.tables.push(table);
    recordAudit(store, { ...actorOf(req), action: 'CREATE_TABLE', entity: 'table', entityId: table.id, details: `Added table ${table.code} (${table.name}).` });
    saveStore(store);
    res.status(201).json({ table });
  });

  app.patch('/api/admin/tables/:id/status', requirePermission('tables.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({
      available: z.boolean().optional(),
      occupancyStatus: z.enum(['open', 'reserved', 'occupied', 'cleaning']).optional(),
      currentGuest: z.string().max(80).optional(),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid table status.' });
      return;
    }
    const store = loadStore();
    const table = store.tables.find((t) => t.id === req.params.id);
    if (!table) {
      res.status(404).json({ error: 'Table not found.' });
      return;
    }
    Object.assign(table, parsed.data);
    saveStore(store);
    res.json({ table });
  });

  // -------------------------------------------------------------------------
  // Reviews & Feedback
  // -------------------------------------------------------------------------
  app.get('/api/admin/reviews', requirePermission('reviews.manage'), (_req, res) => {
    const store = loadStore();
    res.json({ reviews: store.reviews, messages: store.messages });
  });

  app.patch('/api/admin/reviews/:id', requirePermission('reviews.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({
      status: z.enum(['published', 'pending', 'hidden']).optional(),
      reply: z.string().max(500).optional(),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid review update.' });
      return;
    }
    const store = loadStore();
    const rev = store.reviews.find((r) => r.id === req.params.id);
    if (!rev) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    Object.assign(rev, parsed.data);
    recordAudit(store, { ...actorOf(req), action: 'MODERATE_REVIEW', entity: 'review', entityId: rev.id, details: `Updated review by ${rev.customerName} (${rev.status}).` });
    saveStore(store);
    res.json({ review: rev });
  });

  app.delete('/api/admin/reviews/:id', requirePermission('reviews.manage'), (req, res) => {
    const store = loadStore();
    store.reviews = store.reviews.filter((r) => r.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });

  // -------------------------------------------------------------------------
  // Marketing: Campaigns, Loyalty, Newsletter
  // -------------------------------------------------------------------------
  app.get('/api/admin/marketing', requirePermission('marketing.manage'), (_req, res) => {
    const store = loadStore();
    res.json({
      campaigns: store.campaigns,
      coupons: store.coupons,
      newsletter: store.newsletter,
      loyaltyMembers: store.loyaltyMembers,
      loyaltyConfig: store.systemConfig.loyalty,
    });
  });

  const campaignSchema = z.object({
    name: z.string().trim().min(2).max(90),
    channel: z.enum(['banner', 'email', 'popup', 'social', 'loyalty']),
    status: z.enum(['draft', 'active', 'scheduled', 'paused', 'ended']).default('draft'),
    headline: z.string().trim().min(3).max(200),
    couponCode: z.string().trim().max(32).optional(),
    targetSegment: z.enum(['all', 'vip', 'returning', 'new']).default('all'),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    budget: z.number().min(0).default(0),
  });

  app.post('/api/admin/campaigns', requirePermission('marketing.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = campaignSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid campaign details.' });
      return;
    }
    const store = loadStore();
    const cmp = { id: `cmp-${crypto.randomUUID().slice(0, 8)}`, ...parsed.data, impressions: 0, clicks: 0, conversions: 0, createdAt: new Date().toISOString() };
    store.campaigns.unshift(cmp);
    recordAudit(store, { ...actorOf(req), action: 'CREATE_CAMPAIGN', entity: 'campaign', entityId: cmp.id, details: `Created campaign "${cmp.name}".` });
    saveStore(store);
    res.status(201).json({ campaign: cmp });
  });

  app.patch('/api/admin/campaigns/:id', requirePermission('marketing.manage'), (req, res) => {
    const parsed = campaignSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid campaign update.' });
      return;
    }
    const store = loadStore();
    const cmp = store.campaigns.find((c) => c.id === req.params.id);
    if (!cmp) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    Object.assign(cmp, parsed.data);
    saveStore(store);
    res.json({ campaign: cmp });
  });

  app.delete('/api/admin/campaigns/:id', requirePermission('marketing.manage'), (req, res) => {
    const store = loadStore();
    store.campaigns = store.campaigns.filter((c) => c.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });

  app.post('/api/admin/loyalty/:id/adjust', requirePermission('marketing.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({ delta: z.number().int().min(-50000).max(50000) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid points adjustment.' });
      return;
    }
    const store = loadStore();
    const member = store.loyaltyMembers.find((m) => m.id === req.params.id);
    if (!member) {
      res.status(404).json({ error: 'Loyalty member not found.' });
      return;
    }
    member.points = Math.max(0, member.points + parsed.data.delta);
    const lc = store.systemConfig.loyalty;
    member.tier =
      member.points >= lc.platinumThreshold
        ? 'Imperial'
        : member.points >= lc.goldThreshold
          ? 'Obsidian'
          : member.points >= lc.silverThreshold
            ? 'Celadon'
            : 'Jade';
    member.updatedAt = new Date().toISOString();
    recordAudit(store, { ...actorOf(req), action: 'ADJUST_LOYALTY', entity: 'loyalty', entityId: member.id, details: `Adjusted ${member.name} by ${parsed.data.delta} pts.` });
    saveStore(store);
    res.json({ member });
  });

  app.delete('/api/admin/newsletter/:id', requirePermission('marketing.manage'), (req, res) => {
    const store = loadStore();
    store.newsletter = store.newsletter.filter((n) => n.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });

  // -------------------------------------------------------------------------
  // Finance: Revenue, Expenses, Refunds, Tax & Discounts
  // -------------------------------------------------------------------------
  app.get('/api/admin/finance', requirePermission('finance.view'), (_req, res) => {
    const store = loadStore();
    const menuCostMap = new Map(store.menu.map((m) => [m.id, estimateDishCost(m)]));
    const validOrders = store.orders.filter((o) => o.status !== 'cancelled');
    const grossSales = Number(validOrders.reduce((s, o) => s + o.subtotal, 0).toFixed(2));
    const totalDiscounts = Number(validOrders.reduce((s, o) => s + o.discount, 0).toFixed(2));
    const totalTax = Number(validOrders.reduce((s, o) => s + o.tax, 0).toFixed(2));
    const totalDeliveryFees = Number(validOrders.reduce((s, o) => s + o.deliveryFee, 0).toFixed(2));
    const totalCollected = Number(validOrders.reduce((s, o) => s + o.total, 0).toFixed(2));
    const totalExpenses = Number(store.expenses.reduce((s, e) => s + e.amount, 0).toFixed(2));
    const totalCogs = Number(validOrders.reduce((s, o) => s + calcOrderCost(o, menuCostMap), 0).toFixed(2));
    const processedRefunds = Number(store.refunds.filter((r) => r.status === 'processed').reduce((s, r) => s + r.amount, 0).toFixed(2));

    res.json({
      summary: {
        grossSales,
        totalDiscounts,
        totalTax,
        totalDeliveryFees,
        totalCollected,
        totalCogs,
        totalExpenses,
        processedRefunds,
        estimatedProfit: Number((grossSales - totalDiscounts - processedRefunds - totalCogs - totalExpenses).toFixed(2)),
        taxRate: store.settings.taxRate,
      },
      expenses: store.expenses,
      refunds: store.refunds,
      payments: store.orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        total: o.total,
        tax: o.tax,
        discount: o.discount,
        couponCode: o.couponCode,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt,
      })),
    });
  });

  app.post('/api/admin/finance/expenses', requirePermission('finance.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({
      category: z.enum(['ingredients', 'payroll', 'rent', 'utilities', 'marketing', 'equipment', 'delivery', 'other']),
      vendor: z.string().trim().min(2).max(90),
      description: z.string().trim().min(2).max(200),
      amount: z.number().positive(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      paymentMethod: z.enum(['bank', 'card', 'cash']),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid expense details.' });
      return;
    }
    const store = loadStore();
    const exp = { id: `exp-${crypto.randomUUID().slice(0, 8)}`, ...parsed.data, createdAt: new Date().toISOString() };
    store.expenses.unshift(exp);
    recordAudit(store, { ...actorOf(req), action: 'ADD_EXPENSE', entity: 'expense', entityId: exp.id, details: `Logged ${exp.category} expense: ${exp.vendor} ($${exp.amount}).` });
    saveStore(store);
    res.status(201).json({ expense: exp });
  });

  app.delete('/api/admin/finance/expenses/:id', requirePermission('finance.manage'), (req, res) => {
    const store = loadStore();
    store.expenses = store.expenses.filter((e) => e.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });

  app.post('/api/admin/finance/refunds', requirePermission('finance.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({
      orderId: z.string().min(1),
      amount: z.number().positive(),
      reason: z.string().trim().min(3).max(240),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid refund request.' });
      return;
    }
    const store = loadStore();
    const order = store.orders.find((o) => o.id === parsed.data.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const refund = {
      id: `ref-${crypto.randomUUID().slice(0, 8)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      amount: Math.min(order.total, parsed.data.amount),
      reason: parsed.data.reason,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    store.refunds.unshift(refund);
    pushNotification(store, { category: 'refund', severity: 'warning', title: `Refund Requested: ${order.orderNumber}`, message: `$${refund.amount.toFixed(2)} — ${refund.reason}`, entityRoute: 'refunds' });
    recordAudit(store, { ...actorOf(req), action: 'CREATE_REFUND', entity: 'refund', entityId: refund.id, details: `Refund $${refund.amount} opened for ${order.orderNumber}.` });
    saveStore(store);
    res.status(201).json({ refund });
  });

  app.patch('/api/admin/finance/refunds/:id', requirePermission('finance.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({ status: z.enum(['pending', 'approved', 'processed', 'rejected']) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid refund status.' });
      return;
    }
    const store = loadStore();
    const refund = store.refunds.find((r) => r.id === req.params.id);
    if (!refund) {
      res.status(404).json({ error: 'Refund not found.' });
      return;
    }
    refund.status = parsed.data.status;
    if (parsed.data.status === 'processed') {
      refund.processedAt = new Date().toISOString();
      const order = store.orders.find((o) => o.id === refund.orderId);
      if (order) {
        order.refundedAmount = Number(((order.refundedAmount || 0) + refund.amount).toFixed(2));
        if (order.refundedAmount >= order.total) order.paymentStatus = 'refunded';
      }
    }
    recordAudit(store, { ...actorOf(req), action: 'UPDATE_REFUND', entity: 'refund', entityId: refund.id, details: `Marked refund ${refund.orderNumber} as ${refund.status}.` });
    saveStore(store);
    res.json({ refund });
  });

  // -------------------------------------------------------------------------
  // Website CMS (Draft / Publish / Version History / Restore / Media Library)
  // -------------------------------------------------------------------------
  app.get('/api/admin/cms', requirePermission('cms.view'), (_req, res) => {
    const store = loadStore();
    const hasUnpublishedChanges = JSON.stringify(store.cmsDraft) !== JSON.stringify(store.cmsPublished);
    res.json({
      draft: store.cmsDraft,
      published: store.cmsPublished,
      hasUnpublishedChanges,
      versions: store.cmsVersions.map((v) => ({ id: v.id, version: v.version, label: v.label, author: v.author, createdAt: v.createdAt })),
      mediaLibrary: store.mediaLibrary,
    });
  });

  app.put('/api/admin/cms/draft', requirePermission('cms.edit'), (req: AuthenticatedRequest, res) => {
    const body = req.body as Partial<CmsSiteConfig>;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid CMS payload.' });
      return;
    }
    const store = loadStore();
    store.cmsDraft = {
      ...store.cmsDraft,
      ...body,
      design: body.design
        ? {
            ...store.cmsDraft.design,
            ...body.design,
            themes: body.design.themes
              ? { ...store.cmsDraft.design.themes, ...body.design.themes }
              : store.cmsDraft.design.themes,
            components: body.design.components
              ? { ...store.cmsDraft.design.components, ...body.design.components }
              : store.cmsDraft.design.components,
          }
        : store.cmsDraft.design,
      updatedAt: new Date().toISOString(),
      updatedBy: actorOf(req).actorName,
    };
    recordAudit(store, { ...actorOf(req), action: 'SAVE_CMS_DRAFT', entity: 'cms', details: 'Saved draft changes to Website CMS.' });
    saveStore(store);
    res.json({ draft: store.cmsDraft, hasUnpublishedChanges: true });
  });

  app.post('/api/admin/cms/publish', requirePermission('cms.publish'), (req: AuthenticatedRequest, res) => {
    const label = typeof req.body?.label === 'string' && req.body.label.trim() ? req.body.label.trim().slice(0, 80) : `Publish ${new Date().toLocaleDateString()}`;
    const store = loadStore();
    const actor = actorOf(req);
    store.cmsDraft.updatedAt = new Date().toISOString();
    store.cmsDraft.updatedBy = actor.actorName;
    store.cmsPublished = structuredClone(store.cmsDraft);
    const nextVer = (store.cmsVersions[0]?.version || 0) + 1;
    const snap = {
      id: `ver-${nextVer}-${crypto.randomUUID().slice(0, 4)}`,
      version: nextVer,
      label,
      author: actor.actorName,
      createdAt: new Date().toISOString(),
      snapshot: structuredClone(store.cmsPublished),
    };
    store.cmsVersions.unshift(snap);
    if (store.cmsVersions.length > 30) store.cmsVersions = store.cmsVersions.slice(0, 30);
    recordAudit(store, { ...actor, action: 'PUBLISH_CMS', entity: 'cms', entityId: snap.id, details: `Published CMS version v${nextVer}: "${label}".` });
    pushNotification(store, { category: 'system', severity: 'success', title: `Site Published (v${nextVer})`, message: `${actor.actorName} published "${label}".`, entityRoute: 'homepage-builder' });
    saveStore(store);
    broadcastAdminEvent('cms_published', { version: nextVer, label });
    res.json({
      published: store.cmsPublished,
      draft: store.cmsDraft,
      version: { id: snap.id, version: snap.version, label: snap.label, author: snap.author, createdAt: snap.createdAt },
    });
  });

  app.post('/api/admin/cms/reset-theme', requirePermission('design.manage'), (req: AuthenticatedRequest, res) => {
    const themeKey = req.body?.themeKey as ResolvedTimeTheme | 'all' | undefined;
    const fresh = createDefaultCmsConfig();
    const store = loadStore();
    if (!themeKey || themeKey === 'all') {
      store.cmsDraft.design = fresh.design;
    } else if (fresh.design.themes[themeKey]) {
      store.cmsDraft.design.themes[themeKey] = fresh.design.themes[themeKey];
    }
    recordAudit(store, { ...actorOf(req), action: 'RESET_THEME', entity: 'design', details: `Reset ${themeKey || 'all'} theme tokens to default.` });
    saveStore(store);
    res.json({ draft: store.cmsDraft });
  });

  app.post('/api/admin/cms/versions/:id/restore', requirePermission('cms.publish'), (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const ver = store.cmsVersions.find((v) => v.id === req.params.id);
    if (!ver) {
      res.status(404).json({ error: 'Version snapshot not found.' });
      return;
    }
    store.cmsDraft = structuredClone(ver.snapshot);
    store.cmsDraft.updatedAt = new Date().toISOString();
    store.cmsDraft.updatedBy = actorOf(req).actorName;
    recordAudit(store, { ...actorOf(req), action: 'RESTORE_CMS_VERSION', entity: 'cms', entityId: ver.id, details: `Loaded snapshot v${ver.version} ("${ver.label}") into draft.` });
    saveStore(store);
    res.json({ draft: store.cmsDraft });
  });

  app.get('/api/admin/cms/versions/:id', requirePermission('cms.view'), (req, res) => {
    const store = loadStore();
    const ver = store.cmsVersions.find((v) => v.id === req.params.id);
    if (!ver) {
      res.status(404).json({ error: 'Version not found.' });
      return;
    }
    res.json({ version: ver });
  });

  // Media library registration
  app.get('/api/admin/media', requirePermission('cms.view'), (_req, res) => {
    const store = loadStore();
    res.json({ media: store.mediaLibrary });
  });

  app.post('/api/admin/media', requirePermission('cms.edit'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({
      url: z.string().min(4).max(500),
      filename: z.string().min(1).max(120),
      label: z.string().min(1).max(100),
      alt: z.string().max(180).default(''),
      folder: z.enum(['hero', 'dishes', 'gallery', 'team', 'uploads']).default('uploads'),
      mimeType: z.string().default('image/jpeg'),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid media asset data.' });
      return;
    }
    const store = loadStore();
    const asset = { id: `med-${crypto.randomUUID().slice(0, 8)}`, ...parsed.data, uploadedAt: new Date().toISOString() };
    store.mediaLibrary.unshift(asset);
    recordAudit(store, { ...actorOf(req), action: 'ADD_MEDIA', entity: 'media', entityId: asset.id, details: `Added "${asset.label}" to media library.` });
    saveStore(store);
    res.status(201).json({ asset });
  });

  app.delete('/api/admin/media/:id', requirePermission('cms.edit'), (req, res) => {
    const store = loadStore();
    const asset = store.mediaLibrary.find((m) => m.id === req.params.id);
    if (asset && asset.url.startsWith('/uploads/')) {
      const target = path.resolve(uploadsDir, path.basename(asset.url));
      if (target.startsWith(uploadsDir + path.sep) && fs.existsSync(target)) {
        try {
          fs.unlinkSync(target);
        } catch {
          // ignore
        }
      }
    }
    store.mediaLibrary = store.mediaLibrary.filter((m) => m.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });

  // -------------------------------------------------------------------------
  // Staff Accounts, Roles & Permissions
  // -------------------------------------------------------------------------
  app.get('/api/admin/users', requirePermission('users.manage'), (_req, res) => {
    const store = loadStore();
    res.json({
      staff: store.adminStaff.map(toPublicStaff),
      allPermissions: ALL_PERMISSIONS,
      roleDefaults: ROLE_DEFAULT_PERMISSIONS,
    });
  });

  const staffCreateSchema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(120),
    password: z.string().min(8).max(128),
    role: z.enum(['super_admin', 'restaurant_manager', 'order_manager', 'kitchen_staff', 'marketing_manager', 'content_editor', 'financial_manager']),
    permissions: z.array(z.string()).optional(),
    active: z.boolean().default(true),
  });

  app.post('/api/admin/users', requirePermission('users.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = staffCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide valid name, email, role, and 8+ char password.' });
      return;
    }
    const store = loadStore();
    const email = parsed.data.email.toLowerCase();
    if (store.adminStaff.some((s) => s.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'A staff account with this email already exists.' });
      return;
    }
    const perms = (parsed.data.permissions?.filter((p) => ALL_PERMISSIONS.includes(p as PermissionKey)) as PermissionKey[]) || ROLE_DEFAULT_PERMISSIONS[parsed.data.role];
    const staff = {
      id: `stf-${crypto.randomUUID().slice(0, 8)}`,
      name: parsed.data.name,
      email,
      passwordHash: hashPassword(parsed.data.password),
      role: parsed.data.role,
      permissions: perms.length > 0 ? perms : ROLE_DEFAULT_PERMISSIONS[parsed.data.role],
      active: parsed.data.active,
      lastLoginAt: null,
      createdAt: new Date().toISOString(),
    };
    store.adminStaff.unshift(staff);
    recordAudit(store, { ...actorOf(req), action: 'CREATE_STAFF', entity: 'staff', entityId: staff.id, details: `Created staff account ${staff.email} (${staff.role}).` });
    saveStore(store);
    res.status(201).json({ staff: toPublicStaff(staff) });
  });

  app.patch('/api/admin/users/:id', requirePermission('users.manage'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({
      name: z.string().trim().min(2).max(80).optional(),
      role: z.enum(['super_admin', 'restaurant_manager', 'order_manager', 'kitchen_staff', 'marketing_manager', 'content_editor', 'financial_manager']).optional(),
      permissions: z.array(z.string()).optional(),
      active: z.boolean().optional(),
      password: z.string().min(8).max(128).optional(),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid staff update.' });
      return;
    }
    const store = loadStore();
    const staff = store.adminStaff.find((s) => s.id === req.params.id);
    if (!staff) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }
    if (parsed.data.name) staff.name = parsed.data.name;
    if (parsed.data.role) staff.role = parsed.data.role;
    if (parsed.data.permissions) {
      staff.permissions = parsed.data.permissions.filter((p) => ALL_PERMISSIONS.includes(p as PermissionKey)) as PermissionKey[];
    }
    if (typeof parsed.data.active === 'boolean') staff.active = parsed.data.active;
    if (parsed.data.password) staff.passwordHash = hashPassword(parsed.data.password);
    recordAudit(store, { ...actorOf(req), action: 'UPDATE_STAFF', entity: 'staff', entityId: staff.id, details: `Updated permissions/status for ${staff.email}.` });
    saveStore(store);
    res.json({ staff: toPublicStaff(staff) });
  });

  app.delete('/api/admin/users/:id', requirePermission('users.manage'), (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    store.adminStaff = store.adminStaff.filter((s) => s.id !== req.params.id);
    recordAudit(store, { ...actorOf(req), action: 'DELETE_STAFF', entity: 'staff', entityId: req.params.id, details: `Deleted staff member ${req.params.id}.` });
    saveStore(store);
    res.json({ deleted: true });
  });

  // -------------------------------------------------------------------------
  // System Config & Database Backup
  // -------------------------------------------------------------------------
  app.get('/api/admin/system', requirePermission('settings.manage'), (_req, res) => {
    const store = loadStore();
    res.json({
      systemConfig: store.systemConfig,
      stats: {
        menuItems: store.menu.length,
        orders: store.orders.length,
        reservations: store.reservations.length,
        customers: store.users.length,
        ingredients: store.ingredients.length,
        auditLogs: store.auditLogs.length,
        cmsVersions: store.cmsVersions.length,
      },
    });
  });

  app.put('/api/admin/system', requirePermission('settings.manage'), (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const body = req.body || {};
    store.systemConfig = {
      ...store.systemConfig,
      ...body,
      paymentMethods: { ...store.systemConfig.paymentMethods, ...(body.paymentMethods || {}) },
      delivery: { ...store.systemConfig.delivery, ...(body.delivery || {}) },
      notifications: { ...store.systemConfig.notifications, ...(body.notifications || {}) },
      loyalty: { ...store.systemConfig.loyalty, ...(body.loyalty || {}) },
      security: { ...store.systemConfig.security, ...(body.security || {}) },
    };
    recordAudit(store, { ...actorOf(req), action: 'UPDATE_SYSTEM_CONFIG', entity: 'system', details: 'Updated system operations, delivery, payment, or security configuration.' });
    saveStore(store);
    res.json({ systemConfig: store.systemConfig });
  });

  app.get('/api/admin/system/backup', requirePermission('system.backup'), (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    store.systemConfig.lastBackupAt = new Date().toISOString();
    recordAudit(store, { ...actorOf(req), action: 'EXPORT_BACKUP', entity: 'system', details: 'Exported sanitized JSON database backup.' });
    saveStore(store);

    // Strip password hashes before export
    const sanitized = {
      ...store,
      adminCredentialHash: '[REDACTED]',
      adminStaff: store.adminStaff.map(toPublicStaff),
      users: store.users.map(({ passwordHash: _pw, ...u }) => u),
      exportedAt: new Date().toISOString(),
    };
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="qinglin-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    res.send(JSON.stringify(sanitized, null, 2));
  });
}
