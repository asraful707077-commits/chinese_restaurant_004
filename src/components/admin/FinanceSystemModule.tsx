import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Download, Plus, Shield, Trash2 } from 'lucide-react';
import type {
  AdminRole,
  AdminStaffUser,
  ExpenseRecord,
  PermissionKey,
  RefundRecord,
  RestaurantSettings,
  SystemConfig,
} from '../../types';
import { apiRequest, getAdminToken } from '../../lib/api';
import {
  AdminPanelCard,
  ExportBtn,
  PERMISSION_LABELS,
  ROLE_LABELS,
  StatusPill,
  downloadWithAuth,
  fmtMoney,
} from './adminNav';

interface FinancePayload {
  summary: {
    grossSales: number;
    totalDiscounts: number;
    totalTax: number;
    totalDeliveryFees: number;
    totalCollected: number;
    totalCogs: number;
    totalExpenses: number;
    processedRefunds: number;
    estimatedProfit: number;
    taxRate: number;
  };
  expenses: ExpenseRecord[];
  refunds: RefundRecord[];
  payments: {
    id: string;
    orderNumber: string;
    customerName: string;
    total: number;
    tax: number;
    discount: number;
    couponCode?: string;
    paymentMethod: string;
    paymentStatus: string;
    createdAt: string;
  }[];
}

export function FinanceSystemModule({
  section,
  dark,
  settings,
  onSettingsSaved,
}: {
  section: string;
  dark: boolean;
  settings: RestaurantSettings;
  onSettingsSaved: () => void;
}) {
  const [finance, setFinance] = useState<FinancePayload | null>(null);
  const [newExp, setNewExp] = useState({ category: 'ingredients' as ExpenseRecord['category'], vendor: '', description: '', amount: 100, date: new Date().toISOString().slice(0, 10), paymentMethod: 'bank' as ExpenseRecord['paymentMethod'] });
  const [draftSettings, setDraftSettings] = useState<RestaurantSettings>(settings);
  const [sysConfig, setSysConfig] = useState<SystemConfig | null>(null);
  const [dbStats, setDbStats] = useState<Record<string, number>>({});
  const [staff, setStaff] = useState<AdminStaffUser[]>([]);
  const [allPerms, setAllPerms] = useState<PermissionKey[]>([]);
  const [roleDefaults, setRoleDefaults] = useState<Record<string, PermissionKey[]>>({});
  const [newStaff, setNewStaff] = useState({ name: '', email: '', password: '', role: 'restaurant_manager' as AdminRole });
  const [msg, setMsg] = useState('');

  const flash = (m: string) => {
    setMsg(m);
    window.setTimeout(() => setMsg(''), 2800);
  };

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const loadFinance = useCallback(async () => {
    try {
      const r = await apiRequest<FinancePayload>('/api/admin/finance', { useAdminToken: true });
      setFinance(r);
    } catch {
      // ignore
    }
  }, []);

  const loadSystem = useCallback(async () => {
    try {
      const r = await apiRequest<{ systemConfig: SystemConfig; stats: Record<string, number> }>('/api/admin/system', { useAdminToken: true });
      setSysConfig(r.systemConfig);
      setDbStats(r.stats);
    } catch {
      // ignore
    }
  }, []);

  const loadStaff = useCallback(async () => {
    try {
      const r = await apiRequest<{ staff: AdminStaffUser[]; allPermissions: PermissionKey[]; roleDefaults: Record<string, PermissionKey[]> }>('/api/admin/users', { useAdminToken: true });
      setStaff(r.staff);
      setAllPerms(r.allPermissions);
      setRoleDefaults(r.roleDefaults);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (['revenue', 'expenses', 'payments', 'refunds', 'tax-management', 'discounts', 'financial-reports'].includes(section)) {
      loadFinance();
    }
    if (['delivery-settings', 'payment-settings', 'notification-settings', 'security', 'database-backup', 'general-settings'].includes(section)) {
      loadSystem();
    }
    if (['user-roles', 'permissions'].includes(section)) {
      loadStaff();
    }
  }, [section, loadFinance, loadSystem, loadStaff]);

  const addExpense = async (e: FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/finance/expenses', { method: 'POST', useAdminToken: true, body: JSON.stringify(newExp) });
    setNewExp({ ...newExp, vendor: '', description: '', amount: 100 });
    await loadFinance();
    flash('Expense logged.');
  };

  const deleteExpense = async (id: string) => {
    await apiRequest(`/api/admin/finance/expenses/${id}`, { method: 'DELETE', useAdminToken: true });
    await loadFinance();
  };

  const updateRefund = async (id: string, status: RefundRecord['status']) => {
    await apiRequest(`/api/admin/finance/refunds/${id}`, { method: 'PATCH', useAdminToken: true, body: JSON.stringify({ status }) });
    await loadFinance();
    flash(`Refund updated to ${status}.`);
  };

  const saveSettings = async (e?: FormEvent) => {
    e?.preventDefault();
    await apiRequest('/api/admin/settings', { method: 'PUT', useAdminToken: true, body: JSON.stringify(draftSettings) });
    onSettingsSaved();
    flash('Restaurant settings saved.');
  };

  const saveSysConfig = async (patch: Partial<SystemConfig>) => {
    const next = { ...(sysConfig || {}), ...patch };
    const r = await apiRequest<{ systemConfig: SystemConfig }>('/api/admin/system', { method: 'PUT', useAdminToken: true, body: JSON.stringify(next) });
    setSysConfig(r.systemConfig);
    flash('System configuration saved.');
  };

  const createStaff = async (e: FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/users', { method: 'POST', useAdminToken: true, body: JSON.stringify(newStaff) });
    setNewStaff({ name: '', email: '', password: '', role: 'restaurant_manager' });
    await loadStaff();
    flash('Staff account created.');
  };

  const toggleStaffPerm = async (member: AdminStaffUser, perm: PermissionKey) => {
    const has = member.permissions.includes(perm);
    const nextPerms = has ? member.permissions.filter((p) => p !== perm) : [...member.permissions, perm];
    await apiRequest(`/api/admin/users/${member.id}`, { method: 'PATCH', useAdminToken: true, body: JSON.stringify({ permissions: nextPerms }) });
    await loadStaff();
  };

  // ------------------- FINANCE VIEWS -------------------
  if (['revenue', 'expenses', 'payments', 'refunds', 'tax-management', 'discounts', 'financial-reports'].includes(section)) {
    const s = finance?.summary;
    return (
      <div className="space-y-6">
        {msg && <div className="rounded-xl bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">{msg}</div>}
        {s && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FinBox dark={dark} label="Gross Sales" value={fmtMoney(s.grossSales)} />
            <FinBox dark={dark} label="COGS (Dish Costs)" value={fmtMoney(s.totalCogs)} />
            <FinBox dark={dark} label="Operating Expenses" value={fmtMoney(s.totalExpenses)} />
            <FinBox dark={dark} label="Estimated Profit" value={fmtMoney(s.estimatedProfit)} accent />
          </div>
        )}

        {section === 'expenses' && (
          <div className="space-y-6">
            <AdminPanelCard
              dark={dark}
              title="Operating Expenses Ledger"
              action={<ExportBtn dark={dark} label="Export CSV" onClick={() => downloadWithAuth('/api/admin/reports/export?type=expenses', 'qinglin-expenses.csv', getAdminToken())} />}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Category</th>
                      <th className="py-2 pr-3">Vendor</th>
                      <th className="py-2 pr-3">Description</th>
                      <th className="py-2 pr-3 text-right">Amount</th>
                      <th className="py-2 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(finance?.expenses || []).map((e) => (
                      <tr key={e.id} className={`border-b last:border-0 ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                        <td className="py-2.5 pr-3 font-mono-num text-slate-400">{e.date}</td>
                        <td className="py-2.5 pr-3 capitalize">{e.category}</td>
                        <td className="py-2.5 pr-3 font-medium">{e.vendor}</td>
                        <td className="py-2.5 pr-3 text-slate-400">{e.description}</td>
                        <td className="py-2.5 pr-3 text-right font-mono-num font-semibold">{fmtMoney(e.amount)}</td>
                        <td className="py-2.5 text-right"><button type="button" onClick={() => deleteExpense(e.id)} className="text-slate-400 hover:text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AdminPanelCard>

            <AdminPanelCard dark={dark} title="Log New Expense">
              <form onSubmit={addExpense} className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <select value={newExp.category} onChange={(e) => setNewExp((p) => ({ ...p, category: e.target.value as ExpenseRecord['category'] }))} className={`h-9 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                  {['ingredients', 'payroll', 'rent', 'utilities', 'marketing', 'equipment', 'delivery', 'other'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input required placeholder="Vendor" value={newExp.vendor} onChange={(e) => setNewExp((p) => ({ ...p, vendor: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                <input required placeholder="Description" value={newExp.description} onChange={(e) => setNewExp((p) => ({ ...p, description: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                <input required type="number" step="0.01" placeholder="Amount" value={newExp.amount} onChange={(e) => setNewExp((p) => ({ ...p, amount: Number(e.target.value) }))} className={`h-9 rounded-xl border px-3 text-xs font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                <input required type="date" value={newExp.date} onChange={(e) => setNewExp((p) => ({ ...p, date: e.target.value }))} className={`h-9 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                <button type="submit" className="h-9 rounded-xl bg-emerald-600 text-xs font-semibold text-white">Add Expense</button>
              </form>
            </AdminPanelCard>
          </div>
        )}

        {section === 'refunds' && (
          <AdminPanelCard dark={dark} title="Refund Management Queue">
            <div className="space-y-3 text-xs">
              {(finance?.refunds || []).map((r) => (
                <div key={r.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <p className="font-semibold"><span className="font-mono-num">{r.orderNumber}</span> · {r.customerName} — <span className="text-rose-500">{fmtMoney(r.amount)}</span></p>
                    <p className="text-slate-400">{r.reason}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={r.status} />
                    <select value={r.status} onChange={(e) => updateRefund(r.id, e.target.value as RefundRecord['status'])} className={`h-8 rounded-lg border px-2 text-[11px] ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}>
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="processed">Processed</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </AdminPanelCard>
        )}

        {['revenue', 'payments', 'tax-management', 'discounts', 'financial-reports'].includes(section) && (
          <AdminPanelCard
            dark={dark}
            title={section === 'tax-management' ? `Tax Ledger (${((s?.taxRate || 0) * 100).toFixed(3)}%)` : section === 'discounts' ? 'Discounts & Promo Impact' : 'Payments & Cash Flow Ledger'}
            subtitle="Distinct separation between Gross Sales, Tax Collected, Discounts, COGS, Expenses, and Profit."
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                    <th className="py-2 pr-3">Order</th>
                    <th className="py-2 pr-3">Guest</th>
                    <th className="py-2 pr-3">Method</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3 text-right">Discount</th>
                    <th className="py-2 pr-3 text-right">Tax</th>
                    <th className="py-2 text-right">Collected</th>
                  </tr>
                </thead>
                <tbody>
                  {(finance?.payments || []).map((p) => (
                    <tr key={p.id} className={`border-b last:border-0 ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                      <td className="py-2.5 pr-3 font-mono-num font-bold">{p.orderNumber}</td>
                      <td className="py-2.5 pr-3">{p.customerName}</td>
                      <td className="py-2.5 pr-3 capitalize">{p.paymentMethod.replace(/_/g, ' ')}</td>
                      <td className="py-2.5 pr-3"><StatusPill status={p.paymentStatus} /></td>
                      <td className="py-2.5 pr-3 text-right font-mono-num text-amber-600">{p.discount > 0 ? `-${fmtMoney(p.discount)}` : '—'}</td>
                      <td className="py-2.5 pr-3 text-right font-mono-num text-slate-400">{fmtMoney(p.tax)}</td>
                      <td className="py-2.5 text-right font-mono-num font-semibold">{fmtMoney(p.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AdminPanelCard>
        )}
      </div>
    );
  }

  // ------------------- USERS & ROLES / PERMISSIONS MATRIX -------------------
  if (section === 'user-roles' || section === 'permissions') {
    return (
      <div className="space-y-6">
        {msg && <div className="rounded-xl bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">{msg}</div>}
        <AdminPanelCard dark={dark} title="Admin Staff Accounts & RBAC Roles" subtitle="Create staff accounts across 7 roles with server-enforced granular permissions.">
          <form onSubmit={createStaff} className="mb-6 grid gap-3 sm:grid-cols-5">
            <input required placeholder="Full Name" value={newStaff.name} onChange={(e) => setNewStaff((p) => ({ ...p, name: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input required type="email" placeholder="staff@qinglinhouse.com" value={newStaff.email} onChange={(e) => setNewStaff((p) => ({ ...p, email: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input required type="password" minLength={8} placeholder="Password (8+ chars)" value={newStaff.password} onChange={(e) => setNewStaff((p) => ({ ...p, password: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <select value={newStaff.role} onChange={(e) => setNewStaff((p) => ({ ...p, role: e.target.value as AdminRole }))} className={`h-9 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
              {(Object.keys(ROLE_LABELS) as AdminRole[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
            <button type="submit" className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-emerald-600 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Add Staff</button>
          </form>

          <div className="space-y-4">
            {staff.map((m) => (
              <div key={m.id} className={`rounded-xl border p-4 text-xs ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <span className="font-semibold">{m.name}</span> <span className="text-slate-400">({m.email})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={ROLE_LABELS[m.role]} />
                    <StatusPill status={m.active ? 'active' : 'paused'} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {allPerms.map((p) => {
                    const active = m.permissions.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => toggleStaffPerm(m, p)}
                        className={`rounded-lg border px-2 py-0.5 text-[10px] font-medium transition-colors ${active ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : dark ? 'border-slate-700 text-slate-500' : 'border-slate-200 text-slate-400'}`}
                      >
                        {PERMISSION_LABELS[p]}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {staff.length === 0 && <p className="text-xs text-slate-400">No additional staff accounts created yet. Super Admin passcode always retains full access.</p>}
          </div>
        </AdminPanelCard>

        <AdminPanelCard dark={dark} title="Default Role Permission Matrix">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            {(Object.keys(roleDefaults) as AdminRole[]).map((role) => (
              <div key={role} className={`rounded-xl border p-3.5 ${dark ? 'border-slate-800' : 'border-slate-200'}`}>
                <p className="flex items-center gap-1.5 font-semibold"><Shield className="h-3.5 w-3.5 text-emerald-500" /> {ROLE_LABELS[role]}</p>
                <p className="mt-1 text-[11px] text-slate-400">{roleDefaults[role].length} permissions enabled by default</p>
              </div>
            ))}
          </div>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- DATABASE & BACKUP -------------------
  if (section === 'database-backup') {
    return (
      <AdminPanelCard
        dark={dark}
        title="Database Health & Backup Export"
        subtitle="Sanitized JSON export excludes password hashes and tokens."
        action={
          <button
            type="button"
            onClick={() => downloadWithAuth('/api/admin/system/backup', `qinglin-backup-${new Date().toISOString().slice(0, 10)}.json`, getAdminToken())}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <Download className="h-3.5 w-3.5" /> Download JSON Backup
          </button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4 text-xs">
          {Object.entries(dbStats).map(([k, v]) => (
            <div key={k} className={`rounded-xl border p-4 ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
              <p className="capitalize text-slate-400">{k.replace(/([A-Z])/g, ' $1')}</p>
              <p className="font-mono-num mt-1 text-2xl font-bold">{v}</p>
            </div>
          ))}
        </div>
        {sysConfig?.lastBackupAt && (
          <p className="mt-4 text-xs text-slate-400">Last backup exported: {new Date(sysConfig.lastBackupAt).toLocaleString()}</p>
        )}
      </AdminPanelCard>
    );
  }

  // ------------------- SYSTEM CONFIG TOGGLES (Delivery, Payment, Notifications, Security) -------------------
  if (sysConfig && ['delivery-settings', 'payment-settings', 'notification-settings', 'security'].includes(section)) {
    return (
      <AdminPanelCard dark={dark} title={section.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase())}>
        {msg && <div className="mb-4 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">{msg}</div>}
        {section === 'payment-settings' && (
          <div className="space-y-3 text-xs">
            {(['card', 'applePay', 'cashOnPickup'] as const).map((k) => (
              <label key={k} className="flex items-center gap-2 font-medium capitalize">
                <input type="checkbox" checked={sysConfig.paymentMethods[k]} onChange={(e) => saveSysConfig({ paymentMethods: { ...sysConfig.paymentMethods, [k]: e.target.checked } })} />
                Enable {k.replace(/([A-Z])/g, ' $1')}
              </label>
            ))}
          </div>
        )}
        {section === 'delivery-settings' && (
          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <label className="flex items-center gap-2"><input type="checkbox" checked={sysConfig.delivery.enabled} onChange={(e) => saveSysConfig({ delivery: { ...sysConfig.delivery, enabled: e.target.checked } })} /> Delivery Enabled</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={sysConfig.delivery.pickupEnabled} onChange={(e) => saveSysConfig({ delivery: { ...sysConfig.delivery, pickupEnabled: e.target.checked } })} /> Pickup Enabled</label>
            <div>
              <label className="text-slate-400">Avg Prep Time (mins)</label>
              <input type="number" value={sysConfig.delivery.avgPrepMins} onChange={(e) => saveSysConfig({ delivery: { ...sysConfig.delivery, avgPrepMins: Number(e.target.value) } })} className={`mt-1 h-9 w-full rounded-xl border px-3 font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            </div>
            <div>
              <label className="text-slate-400">Avg Delivery Time (mins)</label>
              <input type="number" value={sysConfig.delivery.avgDeliveryMins} onChange={(e) => saveSysConfig({ delivery: { ...sysConfig.delivery, avgDeliveryMins: Number(e.target.value) } })} className={`mt-1 h-9 w-full rounded-xl border px-3 font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            </div>
          </div>
        )}
        {section === 'notification-settings' && (
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            {(Object.keys(sysConfig.notifications) as (keyof SystemConfig['notifications'])[]).map((k) => (
              <label key={k} className="flex items-center gap-2 font-medium capitalize">
                <input type="checkbox" checked={sysConfig.notifications[k]} onChange={(e) => saveSysConfig({ notifications: { ...sysConfig.notifications, [k]: e.target.checked } })} />
                {k.replace(/([A-Z])/g, ' $1')} alerts
              </label>
            ))}
          </div>
        )}
        {section === 'security' && (
          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <label className="flex items-center gap-2"><input type="checkbox" checked={sysConfig.security.requireStrongPasswords} onChange={(e) => saveSysConfig({ security: { ...sysConfig.security, requireStrongPasswords: e.target.checked } })} /> Require Strong Passwords (8+ chars)</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={sysConfig.security.allowGuestCheckout} onChange={(e) => saveSysConfig({ security: { ...sysConfig.security, allowGuestCheckout: e.target.checked } })} /> Allow Guest Checkout</label>
          </div>
        )}
      </AdminPanelCard>
    );
  }

  // ------------------- GENERAL / RESTAURANT INFO / OPENING HOURS -------------------
  return (
    <AdminPanelCard dark={dark} title="Restaurant Settings & Opening Hours" subtitle="Updates live contact details, hours, tax rate, and delivery fees.">
      {msg && <div className="mb-4 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">{msg}</div>}
      <form onSubmit={saveSettings} className="grid gap-4 sm:grid-cols-2 text-xs">
        <div>
          <label className="font-semibold text-slate-500">Restaurant Name</label>
          <input value={draftSettings.name} onChange={(e) => setDraftSettings((p) => ({ ...p, name: e.target.value }))} className={`mt-1 h-9 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
        </div>
        <div>
          <label className="font-semibold text-slate-500">Chinese Name</label>
          <input value={draftSettings.chineseName} onChange={(e) => setDraftSettings((p) => ({ ...p, chineseName: e.target.value }))} className={`mt-1 h-9 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
        </div>
        <div>
          <label className="font-semibold text-slate-500">Address</label>
          <input value={draftSettings.address} onChange={(e) => setDraftSettings((p) => ({ ...p, address: e.target.value }))} className={`mt-1 h-9 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
        </div>
        <div>
          <label className="font-semibold text-slate-500">Phone</label>
          <input value={draftSettings.phone} onChange={(e) => setDraftSettings((p) => ({ ...p, phone: e.target.value }))} className={`mt-1 h-9 w-full rounded-xl border px-3 font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
        </div>
        <div>
          <label className="font-semibold text-slate-500">Tax Rate (decimal, e.g. 0.08875)</label>
          <input type="number" step="0.0001" value={draftSettings.taxRate} onChange={(e) => setDraftSettings((p) => ({ ...p, taxRate: Number(e.target.value) }))} className={`mt-1 h-9 w-full rounded-xl border px-3 font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
        </div>
        <div>
          <label className="font-semibold text-slate-500">Delivery Fee ($)</label>
          <input type="number" step="0.5" value={draftSettings.deliveryFee} onChange={(e) => setDraftSettings((p) => ({ ...p, deliveryFee: Number(e.target.value) }))} className={`mt-1 h-9 w-full rounded-xl border px-3 font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
        </div>
        <div>
          <label className="font-semibold text-slate-500">Morning Hours</label>
          <input value={draftSettings.hours.morning} onChange={(e) => setDraftSettings((p) => ({ ...p, hours: { ...p.hours, morning: e.target.value } }))} className={`mt-1 h-9 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
        </div>
        <div>
          <label className="font-semibold text-slate-500">Evening Hours</label>
          <input value={draftSettings.hours.evening} onChange={(e) => setDraftSettings((p) => ({ ...p, hours: { ...p.hours, evening: e.target.value } }))} className={`mt-1 h-9 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500">
            <Check className="h-4 w-4" /> Save Settings
          </button>
        </div>
      </form>
    </AdminPanelCard>
  );
}

function FinBox({ dark, label, value, accent = false }: { dark: boolean; label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${accent ? 'border-emerald-500/40 bg-emerald-500/10' : dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
      <p className={`text-[11px] font-medium ${accent ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-400'}`}>{label}</p>
      <p className="font-mono-num mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}
