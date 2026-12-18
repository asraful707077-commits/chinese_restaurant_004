import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ChefHat,
  Clock,
  Flame,
  Plus,
  RefreshCcw,
  Truck,
} from 'lucide-react';
import type { DiningTable, OrderRecord, OrderStatus, ReservationRecord, ReservationStatus } from '../../types';
import { apiRequest, getAdminToken } from '../../lib/api';
import { AdminPanelCard, AdminSearchInput, ExportBtn, StatusPill, downloadWithAuth, fmtMoney } from './adminNav';

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'completed',
  'cancelled',
];

const RES_STATUSES: ReservationStatus[] = ['pending', 'confirmed', 'seated', 'completed', 'cancelled'];

function elapsedMins(iso?: string) {
  if (!iso) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

export function OperationsModule({
  section,
  dark,
  liveTick,
  onMutated,
}: {
  section: string;
  dark: boolean;
  liveTick: number;
  onMutated: () => void;
}) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [nowTick, setNowTick] = useState(0);
  const [newTable, setNewTable] = useState({ code: '', name: '', zone: 'Courtyard' as DiningTable['zone'], capacity: 4 });
  const [driverInputs, setDriverInputs] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    try {
      const [ordRes, resRes] = await Promise.all([
        apiRequest<{ orders: OrderRecord[] }>('/api/admin/orders', { useAdminToken: true }),
        apiRequest<{ reservations: ReservationRecord[]; tables: DiningTable[] }>('/api/admin/reservations', { useAdminToken: true }),
      ]);
      setOrders(ordRes.orders);
      setReservations(resRes.reservations);
      setTables(resRes.tables);
    } catch {
      // ignore quietly
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, liveTick]);

  // Live timer tick for KDS screen
  useEffect(() => {
    if (section !== 'kitchen') return;
    const t = window.setInterval(() => setNowTick((n) => n + 1), 15000);
    return () => window.clearInterval(t);
  }, [section]);

  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    await apiRequest(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      useAdminToken: true,
      body: JSON.stringify({ status }),
    });
    await loadData();
    onMutated();
  };

  const updateOrderMeta = async (id: string, patch: { priority?: 'normal' | 'high' | 'rush'; assignedDriver?: string }) => {
    await apiRequest(`/api/admin/orders/${id}/meta`, {
      method: 'PATCH',
      useAdminToken: true,
      body: JSON.stringify(patch),
    });
    await loadData();
  };

  const updateReservation = async (id: string, patch: { status?: ReservationStatus; tableId?: string }) => {
    await apiRequest(`/api/admin/reservations/${id}`, {
      method: 'PATCH',
      useAdminToken: true,
      body: JSON.stringify(patch),
    });
    await loadData();
    onMutated();
  };

  const updateTable = async (id: string, patch: { available?: boolean; occupancyStatus?: DiningTable['occupancyStatus']; currentGuest?: string }) => {
    await apiRequest(`/api/admin/tables/${id}/status`, {
      method: 'PATCH',
      useAdminToken: true,
      body: JSON.stringify(patch),
    });
    await loadData();
  };

  const handleAddTable = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTable.code.trim() || !newTable.name.trim()) return;
    await apiRequest('/api/admin/tables', {
      method: 'POST',
      useAdminToken: true,
      body: JSON.stringify(newTable),
    });
    setNewTable({ code: '', name: '', zone: 'Courtyard', capacity: 4 });
    await loadData();
  };

  // ------------------- DEDICATED KITCHEN DISPLAY SYSTEM (KDS) -------------------
  if (section === 'kitchen') {
    const activeKitchen = orders.filter((o) => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status));
    const lanes: { key: OrderStatus; title: string; color: string }[] = [
      { key: 'pending', title: 'Incoming / New', color: 'border-amber-500' },
      { key: 'confirmed', title: 'Queued', color: 'border-sky-500' },
      { key: 'preparing', title: 'On the Wok / Hearth', color: 'border-indigo-500' },
      { key: 'ready', title: 'Ready for Pass', color: 'border-emerald-500' },
    ];
    void nowTick;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-950 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <ChefHat className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold tracking-wide">Kitchen Display System (KDS)</h2>
              <p className="text-[11px] text-slate-400">{activeKitchen.length} active tickets · Live elapsed prep timers</p>
            </div>
          </div>
          <button type="button" onClick={loadData} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-medium hover:bg-slate-700">
            <RefreshCcw className="h-3.5 w-3.5" /> Refresh Tickets
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {lanes.map((lane) => {
            const items = activeKitchen
              .filter((o) => o.status === lane.key)
              .sort((a, b) => (b.priority === 'rush' ? 2 : b.priority === 'high' ? 1 : 0) - (a.priority === 'rush' ? 2 : a.priority === 'high' ? 1 : 0));
            return (
              <div key={lane.key} className="rounded-2xl border border-slate-800 bg-slate-950 p-3 text-slate-100">
                <div className={`mb-3 flex items-center justify-between border-l-4 pl-2.5 ${lane.color}`}>
                  <span className="text-xs font-bold uppercase tracking-wider">{lane.title}</span>
                  <span className="font-mono-num rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-bold">{items.length}</span>
                </div>
                <div className="space-y-3">
                  {items.map((o) => {
                    const mins = elapsedMins(o.prepStartedAt || o.createdAt);
                    const nextStatus: OrderStatus =
                      lane.key === 'pending' ? 'confirmed' : lane.key === 'confirmed' ? 'preparing' : lane.key === 'preparing' ? 'ready' : 'completed';
                    const nextLabel =
                      lane.key === 'pending' ? 'Accept Ticket' : lane.key === 'confirmed' ? 'Start Prep' : lane.key === 'preparing' ? 'Mark Ready' : 'Complete';
                    return (
                      <div key={o.id} className={`rounded-xl border p-3.5 ${o.priority === 'rush' ? 'border-rose-500/70 bg-rose-950/25' : 'border-slate-800 bg-slate-900'}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num text-sm font-bold">{o.orderNumber}</span>
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono-num text-[11px] font-bold ${mins >= 20 ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-800 text-slate-300'}`}>
                            <Clock className="h-3 w-3" /> {mins}m
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                          <span className="capitalize">{o.type} · {o.customerName}</span>
                          <button
                            type="button"
                            onClick={() => updateOrderMeta(o.id, { priority: o.priority === 'rush' ? 'normal' : o.priority === 'high' ? 'rush' : 'high' })}
                            className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-bold uppercase ${o.priority === 'rush' ? 'bg-rose-500 text-white' : o.priority === 'high' ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-400'}`}
                          >
                            <Flame className="h-2.5 w-2.5" /> {o.priority || 'normal'}
                          </button>
                        </div>
                        <ul className="mt-3 space-y-1.5 border-t border-slate-800 pt-2.5 text-xs">
                          {o.items.map((item, idx) => (
                            <li key={idx}>
                              <span className="font-mono-num font-bold text-emerald-400">{item.quantity}×</span>{' '}
                              <span className="font-medium">{item.name}</span>
                              {item.specialInstructions && (
                                <p className="mt-0.5 text-[11px] italic text-amber-300">Note: {item.specialInstructions}</p>
                              )}
                            </li>
                          ))}
                        </ul>
                        {o.notes && <p className="mt-2 rounded bg-amber-500/10 px-2 py-1 text-[11px] text-amber-300">{o.notes}</p>}
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(o.id, nextStatus)}
                          className="mt-3 w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          {nextLabel}
                        </button>
                      </div>
                    );
                  })}
                  {items.length === 0 && <p className="py-8 text-center text-xs text-slate-500">No tickets</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ------------------- DELIVERY MANAGEMENT -------------------
  if (section === 'delivery') {
    const deliveries = orders.filter((o) => o.type === 'delivery' && o.status !== 'cancelled');
    return (
      <AdminPanelCard dark={dark} title="Delivery Dispatch & Driver Assignment" subtitle="Assign couriers and track active delivery orders.">
        <div className="space-y-3">
          {deliveries.map((o) => (
            <div key={o.id} className={`flex flex-col gap-3 rounded-xl border p-4 lg:flex-row lg:items-center lg:justify-between ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-emerald-500" />
                  <span className="font-mono-num font-bold">{o.orderNumber}</span>
                  <StatusPill status={o.status} />
                </div>
                <p className="font-medium">{o.customerName} · {o.customerPhone}</p>
                <p className="text-slate-400">{o.address || 'No address provided'}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={driverInputs[o.id] ?? o.assignedDriver ?? ''}
                  onChange={(e) => setDriverInputs((p) => ({ ...p, [o.id]: e.target.value }))}
                  placeholder="Assign driver name..."
                  className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}
                />
                <button
                  type="button"
                  onClick={() => updateOrderMeta(o.id, { assignedDriver: driverInputs[o.id] ?? o.assignedDriver ?? '' })}
                  className="h-9 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white"
                >
                  Save Driver
                </button>
                <select
                  value={o.status}
                  onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                  className={`h-9 rounded-xl border px-2 text-xs font-medium ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}
                >
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
            </div>
          ))}
          {deliveries.length === 0 && <p className="py-8 text-center text-xs text-slate-400">No delivery orders yet.</p>}
        </div>
      </AdminPanelCard>
    );
  }

  // ------------------- TABLE MANAGEMENT -------------------
  if (section === 'tables') {
    return (
      <div className="space-y-6">
        <AdminPanelCard dark={dark} title="Floor & Table Management" subtitle="Live seating zones, capacity, occupancy status, and availability control.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tables.map((t) => {
              const occ = t.occupancyStatus || (t.available ? 'open' : 'occupied');
              const linkedRes = reservations.find((r) => r.tableId === t.id && (r.status === 'confirmed' || r.status === 'seated'));
              return (
                <div key={t.id} className={`rounded-xl border p-4 ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-sm font-bold">{t.code}</span>
                    <StatusPill status={occ} />
                  </div>
                  <p className="mt-1.5 text-sm font-semibold">{t.name}</p>
                  <p className="text-[11px] text-slate-400">{t.zone} · Seats {t.capacity}</p>
                  {linkedRes && (
                    <p className="mt-2 rounded-lg bg-indigo-500/10 px-2 py-1 text-[11px] text-indigo-600 dark:text-indigo-300">
                      Next: {linkedRes.guestName} ({linkedRes.date} {linkedRes.time})
                    </p>
                  )}
                  <div className="mt-3 flex items-center gap-2">
                    <select
                      value={occ}
                      onChange={(e) => updateTable(t.id, { occupancyStatus: e.target.value as DiningTable['occupancyStatus'], available: e.target.value === 'open' })}
                      className={`h-8 flex-1 rounded-lg border px-2 text-[11px] font-medium ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}
                    >
                      <option value="open">Open</option>
                      <option value="reserved">Reserved</option>
                      <option value="occupied">Occupied</option>
                      <option value="cleaning">Cleaning</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </AdminPanelCard>

        <AdminPanelCard dark={dark} title="Add New Dining Table">
          <form onSubmit={handleAddTable} className="grid gap-3 sm:grid-cols-5">
            <input required placeholder="Code (e.g. C4)" value={newTable.code} onChange={(e) => setNewTable((p) => ({ ...p, code: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input required placeholder="Table name" value={newTable.name} onChange={(e) => setNewTable((p) => ({ ...p, name: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs sm:col-span-2 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <select value={newTable.zone} onChange={(e) => setNewTable((p) => ({ ...p, zone: e.target.value as DiningTable['zone'] }))} className={`h-9 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
              <option>Courtyard</option>
              <option>Main Hall</option>
              <option>Tea Room</option>
              <option>Private Suite</option>
            </select>
            <button type="submit" className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Add Table
            </button>
          </form>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- RESERVATIONS -------------------
  if (section === 'reservations') {
    const filteredRes = reservations.filter((r) => `${r.guestName} ${r.confirmationCode} ${r.tableName}`.toLowerCase().includes(search.toLowerCase()));
    return (
      <AdminPanelCard
        dark={dark}
        title="Table Reservations"
        subtitle="Manage bookings, seating statuses, and live table allocation."
        action={<div className="w-60"><AdminSearchInput dark={dark} value={search} onChange={setSearch} placeholder="Search guest or code..." /></div>}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">Guest</th>
                <th className="py-2 pr-3">Date / Time</th>
                <th className="py-2 pr-3">Party</th>
                <th className="py-2 pr-3">Table</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredRes.map((r) => (
                <tr key={r.id} className={`border-b last:border-0 ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                  <td className="py-2.5 pr-3 font-mono-num font-bold">{r.confirmationCode}</td>
                  <td className="py-2.5 pr-3">
                    <div className="font-medium">{r.guestName}</div>
                    <div className="text-[11px] text-slate-400">{r.guestEmail}</div>
                  </td>
                  <td className="py-2.5 pr-3 font-mono-num">{r.date} · {r.time}</td>
                  <td className="py-2.5 pr-3 font-mono-num">{r.guests}</td>
                  <td className="py-2.5 pr-3">
                    <select
                      value={r.tableId}
                      onChange={(e) => updateReservation(r.id, { tableId: e.target.value })}
                      className={`h-8 rounded-lg border px-2 text-[11px] ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'}`}
                    >
                      {tables.map((t) => <option key={t.id} value={t.id}>{t.code} · {t.name}</option>)}
                    </select>
                  </td>
                  <td className="py-2.5">
                    <select
                      value={r.status}
                      onChange={(e) => updateReservation(r.id, { status: e.target.value as ReservationStatus })}
                      className={`h-8 rounded-lg border px-2 text-[11px] font-medium ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'}`}
                    >
                      {RES_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminPanelCard>
    );
  }

  // ------------------- LIVE ORDERS / ALL ORDERS / ORDER HISTORY -------------------
  const baseOrders =
    section === 'live-orders'
      ? orders.filter((o) => !['completed', 'cancelled'].includes(o.status))
      : section === 'order-history'
        ? orders.filter((o) => ['completed', 'cancelled'].includes(o.status))
        : orders;

  const filtered = baseOrders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search.trim()) {
      const hay = `${o.orderNumber} ${o.customerName} ${o.customerEmail}`.toLowerCase();
      if (!hay.includes(search.trim().toLowerCase())) return false;
    }
    return true;
  });

  const title =
    section === 'live-orders' ? 'Live Active Orders' : section === 'order-history' ? 'Order History Archive' : 'All Orders';

  return (
    <AdminPanelCard
      dark={dark}
      title={title}
      subtitle={`${filtered.length} orders shown · Status changes broadcast live to KDS and audit log.`}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-52">
            <AdminSearchInput dark={dark} value={search} onChange={setSearch} placeholder="Order # or guest..." />
          </div>
          {section === 'all-orders' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`h-9 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'}`}
            >
              <option value="all">All Statuses</option>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
            </select>
          )}
          <ExportBtn dark={dark} label="Export CSV" onClick={() => downloadWithAuth('/api/admin/reports/export?type=orders', 'qinglin-orders.csv', getAdminToken())} />
        </div>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
              <th className="py-2 pr-3">Order #</th>
              <th className="py-2 pr-3">Guest</th>
              <th className="py-2 pr-3">Items</th>
              <th className="py-2 pr-3">Type</th>
              <th className="py-2 pr-3">Total</th>
              <th className="py-2 pr-3">Payment</th>
              <th className="py-2">Status Control</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id} className={`border-b last:border-0 ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                <td className="py-3 pr-3">
                  <div className="font-mono-num font-bold">{o.orderNumber}</div>
                  <div className="text-[10px] text-slate-400">{new Date(o.createdAt).toLocaleString()}</div>
                </td>
                <td className="py-3 pr-3">
                  <div className="font-medium">{o.customerName}</div>
                  <div className="text-[11px] text-slate-400">{o.customerEmail}</div>
                </td>
                <td className="py-3 pr-3 max-w-[220px]">
                  <div className="truncate">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</div>
                </td>
                <td className="py-3 pr-3 capitalize">{o.type}</td>
                <td className="py-3 pr-3 font-mono-num font-semibold">{fmtMoney(o.total)}</td>
                <td className="py-3 pr-3"><StatusPill status={o.paymentStatus} /></td>
                <td className="py-3">
                  <select
                    value={o.status}
                    onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                    className={`h-8 rounded-lg border px-2 text-[11px] font-semibold ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'}`}
                  >
                    {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="py-10 text-center text-slate-400">No orders match this view.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminPanelCard>
  );
}
