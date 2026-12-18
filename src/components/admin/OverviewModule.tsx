import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Clock,
  DollarSign,
  Eye,
  EyeOff,
  FileBarChart2,
  Printer,
  Settings2,
  ShoppingBag,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  AdminOverviewData,
  AuditLogEntry,
  DashboardWidgetConfig,
  IngredientRecord,
  ReviewRecord,
} from '../../types';
import { apiRequest, getAdminToken } from '../../lib/api';
import {
  AdminPanelCard,
  AdminSearchInput,
  ExportBtn,
  StatusPill,
  downloadWithAuth,
  fmtMoney,
} from './adminNav';

const CHART_COLORS = ['#059669', '#4f46e5', '#d97706', '#0ea5e9', '#ec4899', '#64748b'];

interface AnalyticsData {
  range: string;
  kpis: {
    grossRevenue: number;
    netRevenue: number;
    prevRevenue: number;
    revenueDeltaPct: number;
    totalExpenses: number;
    cogs: number;
    discounts: number;
    taxes: number;
    deliveryRevenue: number;
    totalRefunds: number;
    estimatedProfit: number;
    orderCount: number;
    validOrderCount: number;
    cancelledCount: number;
    cancellationRate: number;
    avgOrderValue: number;
    prevAov: number;
    totalCustomers: number;
    newCustomers: number;
    returningCustomers: number;
    retentionRate: number;
    avgSpending: number;
    avgPrepMins: number;
    avgDeliveryMins: number;
    reservationCount: number;
    tableUtilizationPct: number;
  };
  timelineSeries: { date: string; revenue: number; expenses: number; cogs: number; profit: number; orders: number; cancelled: number }[];
  paymentBreakdown: { method: string; revenue: number; count: number }[];
  categoryPerformance: { category: string; revenue: number; quantity: number; cost: number; profit: number }[];
  bestSellers: { id: string; name: string; category: string; quantity: number; revenue: number; cost: number; profit: number; marginPct: number }[];
  leastSellers: { id: string; name: string; category: string; quantity: number; revenue: number }[];
  popularCombos: { pair: string; count: number }[];
  statusDistribution: { status: string; count: number }[];
  peakHours: { hour: string; orders: number; revenue: number }[];
  weekdayDistribution: { day: string; orders: number; revenue: number }[];
  fulfillmentSplit: { type: string; count: number }[];
  topCustomers: { email: string; name: string; orders: number; spent: number; lastAt: string }[];
  expenseBreakdown: { category: string; amount: number }[];
}

interface OverviewModuleProps {
  section: string;
  dark: boolean;
  overview: AdminOverviewData | null;
  widgets: DashboardWidgetConfig[];
  onSaveWidgets: (next: DashboardWidgetConfig[]) => Promise<void>;
  onNavigate: (id: string) => void;
}

export function OverviewModule({
  section,
  dark,
  overview,
  widgets,
  onSaveWidgets,
  onNavigate,
}: OverviewModuleProps) {
  const [customizeMode, setCustomizeMode] = useState(false);
  const [draftWidgets, setDraftWidgets] = useState<DashboardWidgetConfig[]>(widgets);
  const [range, setRange] = useState<string>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [analyticsTab, setAnalyticsTab] = useState<'revenue' | 'orders' | 'products' | 'customers' | 'financial' | 'operational'>('revenue');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [lowStock, setLowStock] = useState<IngredientRecord[]>([]);
  const [recentReviews, setRecentReviews] = useState<ReviewRecord[]>([]);

  useEffect(() => {
    setDraftWidgets(widgets);
  }, [widgets]);

  const loadAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const qs = new URLSearchParams({ range });
      if (range === 'custom' && customStart && customEnd) {
        qs.set('start', customStart);
        qs.set('end', customEnd);
      }
      const res = await apiRequest<AnalyticsData>(`/api/admin/analytics?${qs.toString()}`, { useAdminToken: true });
      setAnalytics(res);
    } catch {
      // handled gracefully
    } finally {
      setLoadingAnalytics(false);
    }
  }, [range, customStart, customEnd]);

  useEffect(() => {
    if (section === 'analytics' || section === 'dashboard' || section === 'reports') {
      loadAnalytics();
    }
  }, [section, loadAnalytics]);

  useEffect(() => {
    if (section === 'dashboard') {
      apiRequest<{ ingredients: IngredientRecord[] }>('/api/admin/inventory', { useAdminToken: true })
        .then((r) => setLowStock(r.ingredients.filter((i) => i.stockQty <= i.reorderLevel)))
        .catch(() => {});
      apiRequest<{ reviews: ReviewRecord[] }>('/api/admin/reviews', { useAdminToken: true })
        .then((r) => setRecentReviews(r.reviews.slice(0, 4)))
        .catch(() => {});
    }
    if (section === 'activity-logs') {
      apiRequest<{ logs: AuditLogEntry[] }>(`/api/admin/audit-logs?q=${encodeURIComponent(auditSearch)}`, { useAdminToken: true })
        .then((r) => setAuditLogs(r.logs))
        .catch(() => {});
    }
  }, [section, auditSearch]);

  const moveWidget = (index: number, delta: number) => {
    const sorted = [...draftWidgets].sort((a, b) => a.order - b.order);
    const target = index + delta;
    if (target < 0 || target >= sorted.length) return;
    [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
    setDraftWidgets(sorted.map((w, i) => ({ ...w, order: i })));
  };

  const toggleWidget = (id: string) => {
    setDraftWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)));
  };

  const cycleSize = (id: string) => {
    setDraftWidgets((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const next = w.size === 'sm' ? 'md' : w.size === 'md' ? 'lg' : 'sm';
        return { ...w, size: next };
      })
    );
  };

  const persistWidgets = async () => {
    await onSaveWidgets(draftWidgets);
    setCustomizeMode(false);
  };

  // ------------------- ACTIVITY LOGS -------------------
  if (section === 'activity-logs') {
    return (
      <AdminPanelCard
        dark={dark}
        title="Audit & Activity Logs"
        subtitle="Immutable record of staff sign-ins, CMS publishes, menu edits, inventory syncs, and financial actions."
        action={
          <div className="w-64">
            <AdminSearchInput dark={dark} value={auditSearch} onChange={setAuditSearch} placeholder="Filter by actor, action, entity..." />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b text-[11px] uppercase tracking-wider ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                <th className="py-2.5 pr-4">Timestamp</th>
                <th className="py-2.5 pr-4">Actor</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Action</th>
                <th className="py-2.5 pr-4">Entity</th>
                <th className="py-2.5">Details</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id} className={`border-b ${dark ? 'border-slate-800/70' : 'border-slate-100'}`}>
                  <td className="py-2.5 pr-4 font-mono-num whitespace-nowrap text-slate-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-4 font-medium">{log.actorName}</td>
                  <td className="py-2.5 pr-4"><StatusPill status={log.actorRole} /></td>
                  <td className="py-2.5 pr-4 font-mono-num text-[11px] text-emerald-600 dark:text-emerald-400">{log.action}</td>
                  <td className="py-2.5 pr-4 capitalize">{log.entity}</td>
                  <td className={`py-2.5 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>{log.details}</td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">No matching activity records.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </AdminPanelCard>
    );
  }

  // ------------------- REPORTS CENTER -------------------
  if (section === 'reports') {
    const token = getAdminToken();
    const exports = [
      { id: 'orders', title: 'Orders & Fulfillment Ledger', desc: 'Complete orders with payment method, tax, discounts, and statuses.' },
      { id: 'menu', title: 'Menu & Costing Sheet', desc: 'All dishes with pricing, cost price, categories, and availability flags.' },
      { id: 'expenses', title: 'Operating Expenses Report', desc: 'Categorized supplier invoices, utilities, marketing, and overhead.' },
      { id: 'inventory', title: 'Ingredient Inventory Snapshot', desc: 'Current stock quantities, reorder thresholds, unit costs, and suppliers.' },
      { id: 'customers', title: 'Customer Spending Summary', desc: 'Unique guests ranked by completed orders and lifetime value.' },
    ];
    return (
      <div className="space-y-6">
        <AdminPanelCard
          dark={dark}
          title="Downloadable Reports & Print Center"
          subtitle="Export database-backed operational and financial reports in CSV format or print executive summaries."
          action={
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Summary
            </button>
          }
        >
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {exports.map((ex) => (
              <div
                key={ex.id}
                className={`flex flex-col justify-between rounded-xl border p-4 ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50/70'}`}
              >
                <div>
                  <FileBarChart2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <h4 className="mt-2.5 text-sm font-semibold">{ex.title}</h4>
                  <p className={`mt-1 text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{ex.desc}</p>
                </div>
                <div className="mt-4">
                  <ExportBtn
                    dark={dark}
                    label="Export CSV"
                    onClick={() => downloadWithAuth(`/api/admin/reports/export?type=${ex.id}`, `qinglin-${ex.id}.csv`, token)}
                  />
                </div>
              </div>
            ))}
          </div>
        </AdminPanelCard>

        {analytics && (
          <AdminPanelCard dark={dark} title="Executive Snapshot (30-Day Real Database Totals)">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { l: 'Gross Revenue', v: fmtMoney(analytics.kpis.grossRevenue) },
                { l: 'Net Collected', v: fmtMoney(analytics.kpis.netRevenue) },
                { l: 'Estimated Profit (excl. tax)', v: fmtMoney(analytics.kpis.estimatedProfit) },
                { l: 'Total Expenses + COGS', v: fmtMoney(analytics.kpis.totalExpenses + analytics.kpis.cogs) },
              ].map((row) => (
                <div key={row.l} className={`rounded-xl border p-4 ${dark ? 'border-slate-800' : 'border-slate-200'}`}>
                  <p className="text-[11px] text-slate-400">{row.l}</p>
                  <p className="font-mono-num mt-1 text-xl font-bold">{row.v}</p>
                </div>
              ))}
            </div>
          </AdminPanelCard>
        )}
      </div>
    );
  }

  // ------------------- ANALYTICS CENTER (6 Sub-Tabs) -------------------
  if (section === 'analytics') {
    const token = getAdminToken();
    const k = analytics?.kpis;
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            {(['revenue', 'orders', 'products', 'customers', 'financial', 'operational'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setAnalyticsTab(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  analyticsTab === tab
                    ? 'bg-emerald-600 text-white'
                    : dark
                      ? 'text-slate-400 hover:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className={`h-9 rounded-xl border px-3 text-xs font-medium ${dark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-800'}`}
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="year">This year</option>
              <option value="custom">Custom range</option>
            </select>
            {range === 'custom' && (
              <>
                <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className={`h-9 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`} />
                <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className={`h-9 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`} />
              </>
            )}
            <ExportBtn dark={dark} label="CSV" onClick={() => downloadWithAuth('/api/admin/reports/export?type=orders', 'qinglin-analytics-orders.csv', token)} />
            <ExportBtn dark={dark} label="Print" onClick={() => window.print()} />
          </div>
        </div>

        {loadingAnalytics || !analytics || !k ? (
          <AdminPanelCard dark={dark}><div className="py-12 text-center text-xs text-slate-400">Computing analytics from database records…</div></AdminPanelCard>
        ) : (
          <>
            {analyticsTab === 'revenue' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <KpiMini dark={dark} label="Net Revenue" value={fmtMoney(k.netRevenue)} delta={k.revenueDeltaPct} />
                  <KpiMini dark={dark} label="Gross Sales" value={fmtMoney(k.grossRevenue)} />
                  <KpiMini dark={dark} label="Delivery Fees" value={fmtMoney(k.deliveryRevenue)} />
                  <KpiMini dark={dark} label="Avg Order Value" value={fmtMoney(k.avgOrderValue)} />
                </div>
                <div className="grid gap-6 lg:grid-cols-12">
                  <AdminPanelCard dark={dark} title="Revenue vs Expenses & Gross Profit" className="lg:col-span-8">
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={analytics.timelineSeries}>
                          <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1e293b' : '#e2e8f0'} />
                          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                          <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                          <Tooltip contentStyle={{ background: dark ? '#0f172a' : '#fff', borderRadius: 12, fontSize: 12 }} />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="revenue" name="Revenue" fill="#059669" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="expenses" name="Expenses" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                          <Line type="monotone" dataKey="profit" name="Est. Profit" stroke="#4f46e5" strokeWidth={2.5} dot={false} />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </AdminPanelCard>
                  <AdminPanelCard dark={dark} title="Revenue by Payment Method" className="lg:col-span-4">
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={analytics.paymentBreakdown} dataKey="revenue" nameKey="method" innerRadius={56} outerRadius={88} paddingAngle={4}>
                            {analytics.paymentBreakdown.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                          </Pie>
                          <Tooltip formatter={(val: unknown) => fmtMoney(Number(val))} />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </AdminPanelCard>
                </div>
                <AdminPanelCard dark={dark} title="Revenue & Margin by Food Category">
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.categoryPerformance} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1e293b' : '#e2e8f0'} />
                        <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <YAxis type="category" dataKey="category" width={130} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <Tooltip formatter={(val: unknown) => fmtMoney(Number(val))} />
                        <Bar dataKey="revenue" name="Revenue" fill="#059669" radius={[0, 6, 6, 0]} />
                        <Bar dataKey="profit" name="Gross Profit" fill="#4f46e5" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </AdminPanelCard>
              </div>
            )}

            {analyticsTab === 'orders' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <KpiMini dark={dark} label="Total Orders" value={String(k.orderCount)} />
                  <KpiMini dark={dark} label="Completed / Valid" value={String(k.validOrderCount)} />
                  <KpiMini dark={dark} label="Cancelled" value={String(k.cancelledCount)} />
                  <KpiMini dark={dark} label="Cancellation Rate" value={`${k.cancellationRate}%`} />
                </div>
                <div className="grid gap-6 lg:grid-cols-12">
                  <AdminPanelCard dark={dark} title="Peak Ordering Hours" className="lg:col-span-7">
                    <div className="h-[280px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.peakHours}>
                          <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1e293b' : '#e2e8f0'} />
                          <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                          <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} />
                          <Tooltip />
                          <Bar dataKey="orders" name="Orders" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </AdminPanelCard>
                  <AdminPanelCard dark={dark} title="Orders by Status" className="lg:col-span-5">
                    <div className="h-[280px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={analytics.statusDistribution} dataKey="count" nameKey="status" innerRadius={54} outerRadius={86} paddingAngle={3}>
                            {analytics.statusDistribution.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                          </Pie>
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </AdminPanelCard>
                </div>
                <div className="grid gap-6 lg:grid-cols-2">
                  <AdminPanelCard dark={dark} title="Orders by Weekday">
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={analytics.weekdayDistribution}>
                          <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1e293b' : '#e2e8f0'} />
                          <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                          <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} />
                          <Tooltip />
                          <Area type="monotone" dataKey="orders" stroke="#059669" fill="#059669" fillOpacity={0.18} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </AdminPanelCard>
                  <AdminPanelCard dark={dark} title="Delivery vs Pickup">
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={analytics.fulfillmentSplit} dataKey="count" nameKey="type" innerRadius={52} outerRadius={82}>
                            <Cell fill="#059669" />
                            <Cell fill="#0ea5e9" />
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </AdminPanelCard>
                </div>
              </div>
            )}

            {analyticsTab === 'products' && (
              <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-12">
                  <AdminPanelCard dark={dark} title="Best-Selling Dishes & Profitability" className="lg:col-span-8">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                            <th className="py-2 pr-3">Dish</th>
                            <th className="py-2 pr-3">Category</th>
                            <th className="py-2 pr-3 text-right">Qty</th>
                            <th className="py-2 pr-3 text-right">Revenue</th>
                            <th className="py-2 pr-3 text-right">COGS</th>
                            <th className="py-2 text-right">Margin</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analytics.bestSellers.map((d) => (
                            <tr key={d.id} className={`border-b ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                              <td className="py-2.5 pr-3 font-medium">{d.name}</td>
                              <td className="py-2.5 pr-3 text-slate-400">{d.category}</td>
                              <td className="py-2.5 pr-3 text-right font-mono-num">{d.quantity}</td>
                              <td className="py-2.5 pr-3 text-right font-mono-num font-semibold">{fmtMoney(d.revenue)}</td>
                              <td className="py-2.5 pr-3 text-right font-mono-num text-slate-400">{fmtMoney(d.cost)}</td>
                              <td className="py-2.5 text-right font-mono-num text-emerald-600 dark:text-emerald-400">{d.marginPct}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </AdminPanelCard>
                  <AdminPanelCard dark={dark} title="Popular Dish Combinations" className="lg:col-span-4">
                    <ul className="space-y-2.5 text-xs">
                      {analytics.popularCombos.map((c) => (
                        <li key={c.pair} className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                          <span className="font-medium">{c.pair}</span>
                          <span className="font-mono-num rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">{c.count}×</span>
                        </li>
                      ))}
                      {analytics.popularCombos.length === 0 && <li className="text-slate-400">More multi-item orders needed.</li>}
                    </ul>
                  </AdminPanelCard>
                </div>
                <AdminPanelCard dark={dark} title="Least-Selling Dishes (Review or Feature)">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {analytics.leastSellers.map((d) => (
                      <div key={d.id} className={`rounded-xl border p-3 text-xs ${dark ? 'border-slate-800' : 'border-slate-200'}`}>
                        <p className="font-semibold truncate">{d.name}</p>
                        <p className="text-slate-400">{d.category}</p>
                        <p className="font-mono-num mt-1.5">{d.quantity} sold · {fmtMoney(d.revenue)}</p>
                      </div>
                    ))}
                  </div>
                </AdminPanelCard>
              </div>
            )}

            {analyticsTab === 'customers' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <KpiMini dark={dark} label="Total Customers" value={String(k.totalCustomers)} />
                  <KpiMini dark={dark} label="New Customers" value={String(k.newCustomers)} />
                  <KpiMini dark={dark} label="Returning Guests" value={String(k.returningCustomers)} />
                  <KpiMini dark={dark} label="Retention Rate" value={`${k.retentionRate}%`} />
                </div>
                <AdminPanelCard dark={dark} title="Top Customers by Lifetime Revenue">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                          <th className="py-2 pr-3">Guest</th>
                          <th className="py-2 pr-3">Email</th>
                          <th className="py-2 pr-3 text-right">Orders</th>
                          <th className="py-2 pr-3 text-right">Total Spend</th>
                          <th className="py-2 text-right">Last Order</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.topCustomers.map((c) => (
                          <tr key={c.email} className={`border-b ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                            <td className="py-2.5 pr-3 font-medium">{c.name}</td>
                            <td className="py-2.5 pr-3 text-slate-400">{c.email}</td>
                            <td className="py-2.5 pr-3 text-right font-mono-num">{c.orders}</td>
                            <td className="py-2.5 pr-3 text-right font-mono-num font-semibold">{fmtMoney(c.spent)}</td>
                            <td className="py-2.5 text-right font-mono-num text-slate-400">{c.lastAt.slice(0, 10)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </AdminPanelCard>
              </div>
            )}

            {analyticsTab === 'financial' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <KpiMini dark={dark} label="Gross Revenue" value={fmtMoney(k.grossRevenue)} />
                  <KpiMini dark={dark} label="Food Cost (COGS)" value={fmtMoney(k.cogs)} />
                  <KpiMini dark={dark} label="Logged Expenses" value={fmtMoney(k.totalExpenses)} />
                  <KpiMini dark={dark} label="Estimated Profit" value={fmtMoney(k.estimatedProfit)} />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <KpiMini dark={dark} label="Discounts Applied" value={fmtMoney(k.discounts)} />
                  <KpiMini dark={dark} label="Taxes Collected" value={fmtMoney(k.taxes)} />
                  <KpiMini dark={dark} label="Refunds" value={fmtMoney(k.totalRefunds)} />
                </div>
                <AdminPanelCard dark={dark} title="Expense Allocation" subtitle="Calculated exclusively from recorded expenses in the Finance ledger.">
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.expenseBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1e293b' : '#e2e8f0'} />
                        <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <Tooltip formatter={(val: unknown) => fmtMoney(Number(val))} />
                        <Bar dataKey="amount" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </AdminPanelCard>
              </div>
            )}

            {analyticsTab === 'operational' && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <KpiMini dark={dark} label="Avg Kitchen Prep" value={`${k.avgPrepMins} min`} />
                <KpiMini dark={dark} label="Avg Delivery Time" value={`${k.avgDeliveryMins} min`} />
                <KpiMini dark={dark} label="Reservation Count" value={String(k.reservationCount)} />
                <KpiMini dark={dark} label="Table Utilization" value={`${k.tableUtilizationPct}%`} />
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // ------------------- CUSTOMIZABLE MAIN DASHBOARD -------------------
  const orderedWidgets = [...draftWidgets].sort((a, b) => a.order - b.order);
  const m = overview?.metrics;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Executive Operations Dashboard</h2>
          <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            Live metrics, order stream, inventory alerts, and customizable BI widgets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {customizeMode ? (
            <>
              <button type="button" onClick={() => { setDraftWidgets(widgets); setCustomizeMode(false); }} className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${dark ? 'border-slate-700' : 'border-slate-200 bg-white'}`}>
                Cancel
              </button>
              <button type="button" onClick={persistWidgets} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white">
                <Check className="h-3.5 w-3.5" /> Save Layout
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setCustomizeMode(true)} className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-medium ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}>
              <SlidersHorizontal className="h-3.5 w-3.5" /> Customize Widgets
            </button>
          )}
        </div>
      </div>

      {customizeMode && (
        <AdminPanelCard dark={dark} title="Widget Visibility, Order & Width" subtitle="Add, remove, reorder, or resize dashboard modules. Saved directly to the database.">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {orderedWidgets.map((w, idx) => (
              <div key={w.id} className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                <button type="button" onClick={() => toggleWidget(w.id)} className="flex items-center gap-2 truncate font-medium">
                  {w.visible ? <Eye className="h-3.5 w-3.5 text-emerald-500" /> : <EyeOff className="h-3.5 w-3.5 text-slate-400" />}
                  <span className={w.visible ? '' : 'text-slate-400 line-through'}>{w.title}</span>
                </button>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => cycleSize(w.id)} className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-300">{w.size}</button>
                  <button type="button" onClick={() => moveWidget(idx, -1)} className="p-1 hover:text-emerald-500"><ArrowUp className="h-3 w-3" /></button>
                  <button type="button" onClick={() => moveWidget(idx, 1)} className="p-1 hover:text-emerald-500"><ArrowDown className="h-3 w-3" /></button>
                </div>
              </div>
            ))}
          </div>
        </AdminPanelCard>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {orderedWidgets
          .filter((w) => w.visible)
          .map((w) => {
            const colSpan = w.size === 'lg' ? 'lg:col-span-8' : w.size === 'md' ? 'lg:col-span-4' : 'lg:col-span-3';
            if (w.type === 'revenue_overview') {
              return (
                <div key={w.id} className={colSpan}>
                  <KpiCard dark={dark} icon={DollarSign} label="Total Revenue" value={fmtMoney(m?.totalRevenue || 0)} sub={`AOV ${fmtMoney(m?.avgOrderValue || 0)}`} />
                </div>
              );
            }
            if (w.type === 'today_orders') {
              return (
                <div key={w.id} className={colSpan}>
                  <KpiCard dark={dark} icon={ShoppingBag} label="Today's Orders" value={String(m?.todayOrders || 0)} sub={`${m?.totalOrders || 0} all-time`} />
                </div>
              );
            }
            if (w.type === 'pending_orders') {
              return (
                <div key={w.id} className={colSpan}>
                  <KpiCard dark={dark} icon={Clock} label="Pending / Kitchen" value={String(m?.pendingOrders || 0)} sub={`${m?.completedOrders || 0} completed`} accent="amber" />
                </div>
              );
            }
            if (w.type === 'active_reservations') {
              return (
                <div key={w.id} className={colSpan}>
                  <KpiCard dark={dark} icon={CalendarDays} label="Upcoming Bookings" value={String(m?.upcomingReservations || 0)} sub={`${m?.activeCustomers || 0} active guests`} accent="indigo" />
                </div>
              );
            }
            if (w.type === 'sales_chart') {
              return (
                <div key={w.id} className={colSpan}>
                  <AdminPanelCard dark={dark} title="7-Day Revenue Trend" action={<button type="button" onClick={() => onNavigate('analytics')} className="text-xs font-medium text-emerald-600 hover:underline">Full Analytics →</button>}>
                    <div className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={overview?.revenueSeries || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1e293b' : '#e2e8f0'} />
                          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                          <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                          <Tooltip formatter={(val: unknown) => fmtMoney(Number(val))} />
                          <Area type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2.5} fill="#059669" fillOpacity={0.14} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </AdminPanelCard>
                </div>
              );
            }
            if (w.type === 'order_status') {
              const data = analytics?.statusDistribution || [{ status: 'pending', count: m?.pendingOrders || 0 }, { status: 'completed', count: m?.completedOrders || 0 }];
              return (
                <div key={w.id} className={colSpan}>
                  <AdminPanelCard dark={dark} title="Order Status Distribution">
                    <div className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={data} dataKey="count" nameKey="status" innerRadius={48} outerRadius={78} paddingAngle={3}>
                            {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                          </Pie>
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </AdminPanelCard>
                </div>
              );
            }
            if (w.type === 'popular_dishes') {
              return (
                <div key={w.id} className={colSpan}>
                  <AdminPanelCard dark={dark} title="Popular Dishes" action={<button type="button" onClick={() => onNavigate('all-dishes')} className="text-xs text-emerald-600 hover:underline">Manage</button>}>
                    <ul className="space-y-2.5 text-xs">
                      {(overview?.bestSellers || []).slice(0, 5).map((d) => (
                        <li key={d.id} className={`flex items-center justify-between gap-2 border-b pb-2 last:border-0 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                          <div>
                            <p className="font-medium">{d.name}</p>
                            <p className="text-[11px] text-slate-400">{d.quantity} sold</p>
                          </div>
                          <span className="font-mono-num font-semibold">{fmtMoney(d.revenue)}</span>
                        </li>
                      ))}
                    </ul>
                  </AdminPanelCard>
                </div>
              );
            }
            if (w.type === 'recent_transactions') {
              return (
                <div key={w.id} className={colSpan}>
                  <AdminPanelCard dark={dark} title="Recent Transactions" action={<button type="button" onClick={() => onNavigate('all-orders')} className="text-xs text-emerald-600 hover:underline">All Orders →</button>}>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                            <th className="py-2 pr-3">Order</th>
                            <th className="py-2 pr-3">Guest</th>
                            <th className="py-2 pr-3">Type</th>
                            <th className="py-2 pr-3">Status</th>
                            <th className="py-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(overview?.recentOrders || []).slice(0, 6).map((o) => (
                            <tr key={o.id} className={`border-b last:border-0 ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                              <td className="py-2.5 pr-3 font-mono-num font-semibold">{o.orderNumber}</td>
                              <td className="py-2.5 pr-3">{o.customerName}</td>
                              <td className="py-2.5 pr-3 capitalize text-slate-400">{o.type}</td>
                              <td className="py-2.5 pr-3"><StatusPill status={o.status} /></td>
                              <td className="py-2.5 text-right font-mono-num font-semibold">{fmtMoney(o.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </AdminPanelCard>
                </div>
              );
            }
            if (w.type === 'low_stock') {
              return (
                <div key={w.id} className={colSpan}>
                  <AdminPanelCard dark={dark} title="Low-Stock Alerts" action={<button type="button" onClick={() => onNavigate('inventory')} className="text-xs text-emerald-600 hover:underline">Restock</button>}>
                    <ul className="space-y-2 text-xs">
                      {lowStock.map((i) => (
                        <li key={i.id} className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2">
                          <span className="font-medium">{i.name}</span>
                          <span className="font-mono-num font-semibold text-amber-700 dark:text-amber-300">{i.stockQty} {i.unit}</span>
                        </li>
                      ))}
                      {lowStock.length === 0 && <li className="text-xs text-slate-400">All ingredients above reorder levels.</li>}
                    </ul>
                  </AdminPanelCard>
                </div>
              );
            }
            if (w.type === 'recent_reviews') {
              return (
                <div key={w.id} className={colSpan}>
                  <AdminPanelCard dark={dark} title="Recent Reviews" action={<button type="button" onClick={() => onNavigate('reviews')} className="text-xs text-emerald-600 hover:underline">Moderate</button>}>
                    <ul className="space-y-2.5 text-xs">
                      {recentReviews.map((r) => (
                        <li key={r.id} className={`border-b pb-2 last:border-0 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">{r.customerName}</span>
                            <span className="font-mono-num text-amber-500">{'★'.repeat(r.rating)}</span>
                          </div>
                          <p className={`mt-0.5 line-clamp-2 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{r.comment}</p>
                        </li>
                      ))}
                    </ul>
                  </AdminPanelCard>
                </div>
              );
            }
            if (w.type === 'customer_activity') {
              return (
                <div key={w.id} className={colSpan}>
                  <AdminPanelCard dark={dark} title="Customer Activity">
                    <div className="flex items-center gap-4">
                      <Users className="h-8 w-8 text-indigo-500" />
                      <div>
                        <p className="font-mono-num text-2xl font-bold">{m?.activeCustomers || 0}</p>
                        <p className="text-xs text-slate-400">Active diners across orders & accounts</p>
                      </div>
                    </div>
                  </AdminPanelCard>
                </div>
              );
            }
            return (
              <div key={w.id} className={colSpan}>
                <AdminPanelCard dark={dark} title="Business Performance Summary">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <KpiMini dark={dark} label="Estimated Profit" value={fmtMoney(analytics?.kpis.estimatedProfit || 0)} />
                    <KpiMini dark={dark} label="Retention Rate" value={`${analytics?.kpis.retentionRate || 0}%`} />
                    <KpiMini dark={dark} label="Table Utilization" value={`${analytics?.kpis.tableUtilizationPct || 0}%`} />
                  </div>
                </AdminPanelCard>
              </div>
            );
          })}
      </div>

      {/* Quick shortcut bar when customizing */}
      <div className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-[11px] ${dark ? 'border-slate-800 bg-slate-900/60 text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-500'}`}>
        <span className="flex items-center gap-1.5"><Settings2 className="h-3.5 w-3.5" /> Dashboard widgets & Analytics are computed live from your database store.</span>
        <button type="button" onClick={() => onNavigate('homepage-builder')} className="font-semibold text-emerald-600 hover:underline">Open Website CMS →</button>
      </div>
    </div>
  );
}

function KpiCard({
  dark,
  icon: Icon,
  label,
  value,
  sub,
  accent = 'emerald',
}: {
  dark: boolean;
  icon: typeof DollarSign;
  label: string;
  value: string;
  sub: string;
  accent?: 'emerald' | 'amber' | 'indigo';
}) {
  const iconCls =
    accent === 'amber'
      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
      : accent === 'indigo'
        ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
        : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';

  return (
    <div className={`rounded-2xl border p-5 ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-sm'}`}>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconCls}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="font-mono-num mt-3 text-2xl font-bold tracking-tight">{value}</div>
      <div className={`mt-1 text-[11px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{sub}</div>
    </div>
  );
}

function KpiMini({
  dark,
  label,
  value,
  delta,
}: {
  dark: boolean;
  label: string;
  value: string;
  delta?: number;
}) {
  return (
    <div className={`rounded-xl border p-4 ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-sm'}`}>
      <p className={`text-[11px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</p>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="font-mono-num text-xl font-bold">{value}</span>
        {typeof delta === 'number' && delta !== 0 && (
          <span className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${delta > 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
            {delta > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {delta > 0 ? '+' : ''}{delta}%
          </span>
        )}
      </div>
    </div>
  );
}
