import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { CampaignRecord, CouponRecord, LoyaltyMember, NewsletterSubscriber, ReviewRecord } from '../../types';
import { apiRequest, getAdminToken } from '../../lib/api';
import { AdminPanelCard, AdminSearchInput, ExportBtn, StatusPill, downloadWithAuth, fmtMoney } from './adminNav';

interface CustomerRow {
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

export function CustomersMarketingModule({
  section,
  dark,
}: {
  section: string;
  dark: boolean;
}) {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [messages, setMessages] = useState<{ id: string; name: string; email: string; subject: string; message: string; createdAt: string }[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [newsletter, setNewsletter] = useState<NewsletterSubscriber[]>([]);
  const [loyalty, setLoyalty] = useState<LoyaltyMember[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCust, setSelectedCust] = useState<CustomerRow | null>(null);
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});

  const [newCoupon, setNewCoupon] = useState({ code: '', description: '', type: 'percent' as 'percent' | 'fixed', value: 15, minOrder: 50 });
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    channel: 'banner' as CampaignRecord['channel'],
    status: 'active' as CampaignRecord['status'],
    headline: '',
    couponCode: '',
    targetSegment: 'all' as CampaignRecord['targetSegment'],
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
    budget: 300,
  });

  const loadAll = useCallback(async () => {
    try {
      if (['customer-directory', 'customer-profiles', 'customer-segments', 'customer-feedback'].includes(section)) {
        const r = await apiRequest<{ customers: CustomerRow[]; messages: typeof messages }>('/api/admin/customers', { useAdminToken: true });
        setCustomers(r.customers);
        setMessages(r.messages);
      }
      if (section === 'reviews' || section === 'customer-feedback') {
        const r = await apiRequest<{ reviews: ReviewRecord[] }>('/api/admin/reviews', { useAdminToken: true });
        setReviews(r.reviews);
      }
      if (['promotions', 'coupons', 'campaigns', 'loyalty', 'newsletter'].includes(section)) {
        const r = await apiRequest<{ coupons: CouponRecord[]; campaigns: CampaignRecord[]; newsletter: NewsletterSubscriber[]; loyaltyMembers: LoyaltyMember[] }>('/api/admin/marketing', { useAdminToken: true });
        setCoupons(r.coupons);
        setCampaigns(r.campaigns);
        setNewsletter(r.newsletter);
        setLoyalty(r.loyaltyMembers);
      }
    } catch {
      // ignore
    }
  }, [section]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const moderateReview = async (id: string, status: ReviewRecord['status'], reply?: string) => {
    await apiRequest(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      useAdminToken: true,
      body: JSON.stringify({ status, ...(reply !== undefined ? { reply } : {}) }),
    });
    loadAll();
  };

  const addCoupon = async (e: FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/coupons', { method: 'POST', useAdminToken: true, body: JSON.stringify({ ...newCoupon, active: true }) });
    setNewCoupon({ code: '', description: '', type: 'percent', value: 15, minOrder: 50 });
    loadAll();
  };

  const toggleCoupon = async (c: CouponRecord) => {
    await apiRequest(`/api/admin/coupons/${c.id}`, { method: 'PATCH', useAdminToken: true, body: JSON.stringify({ active: !c.active }) });
    loadAll();
  };

  const deleteCoupon = async (id: string) => {
    await apiRequest(`/api/admin/coupons/${id}`, { method: 'DELETE', useAdminToken: true });
    loadAll();
  };

  const addCampaign = async (e: FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/campaigns', { method: 'POST', useAdminToken: true, body: JSON.stringify(newCampaign) });
    setNewCampaign((p) => ({ ...p, name: '', headline: '', couponCode: '' }));
    loadAll();
  };

  const adjustLoyalty = async (id: string, delta: number) => {
    await apiRequest(`/api/admin/loyalty/${id}/adjust`, { method: 'POST', useAdminToken: true, body: JSON.stringify({ delta }) });
    loadAll();
  };

  // ------------------- REVIEWS & RATINGS -------------------
  if (section === 'reviews') {
    return (
      <AdminPanelCard dark={dark} title="Reviews & Ratings Moderation" subtitle="Publish, hide, or reply directly to customer dining reviews.">
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className={`rounded-xl border p-4 text-xs ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold">{r.customerName}</span>
                  {r.dishName && <span className="ml-2 text-slate-400">on {r.dishName}</span>}
                  <span className="ml-2 font-mono-num text-amber-500">{'★'.repeat(r.rating)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill status={r.status} />
                  <select
                    value={r.status}
                    onChange={(e) => moderateReview(r.id, e.target.value as ReviewRecord['status'])}
                    className={`h-8 rounded-lg border px-2 text-[11px] ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}
                  >
                    <option value="published">Published</option>
                    <option value="pending">Pending</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </div>
              </div>
              <p className="mt-2 leading-relaxed">{r.comment}</p>
              <div className="mt-3 flex gap-2">
                <input
                  value={replyDraft[r.id] ?? r.reply ?? ''}
                  onChange={(e) => setReplyDraft((p) => ({ ...p, [r.id]: e.target.value }))}
                  placeholder="Write a restaurant reply..."
                  className={`h-8 flex-1 rounded-lg border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}
                />
                <button
                  type="button"
                  onClick={() => moderateReview(r.id, r.status, replyDraft[r.id] ?? r.reply ?? '')}
                  className="h-8 rounded-lg bg-emerald-600 px-3 text-[11px] font-semibold text-white"
                >
                  Save Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminPanelCard>
    );
  }

  // ------------------- CUSTOMER FEEDBACK -------------------
  if (section === 'customer-feedback') {
    return (
      <AdminPanelCard dark={dark} title="Guest Contact Messages & Inquiries">
        <div className="space-y-3 text-xs">
          {messages.map((m) => (
            <div key={m.id} className={`rounded-xl border p-4 ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
              <div className="flex justify-between font-semibold">
                <span>{m.subject} — {m.name} ({m.email})</span>
                <span className="font-mono-num text-slate-400">{new Date(m.createdAt).toLocaleDateString()}</span>
              </div>
              <p className="mt-1.5 text-slate-400">{m.message}</p>
            </div>
          ))}
          {messages.length === 0 && <p className="py-8 text-center text-slate-400">No contact inquiries yet.</p>}
        </div>
      </AdminPanelCard>
    );
  }

  // ------------------- CUSTOMER SEGMENTATION -------------------
  if (section === 'customer-segments') {
    const vip = customers.filter((c) => c.totalSpent >= 150);
    const returning = customers.filter((c) => c.orderCount >= 2 && c.totalSpent < 150);
    const newcomers = customers.filter((c) => c.orderCount === 1);
    const segs = [
      { label: 'VIP Guests ($150+ LTV)', count: vip.length, desc: 'Ideal for private dining & tasting menu previews.', color: 'border-amber-500/40 bg-amber-500/10' },
      { label: 'Returning Diners (2+ orders)', count: returning.length, desc: 'High retention cohort eligible for loyalty bonuses.', color: 'border-emerald-500/40 bg-emerald-500/10' },
      { label: 'First-Time Guests (1 order)', count: newcomers.length, desc: 'Send welcome delivery coupons to drive repeat visits.', color: 'border-indigo-500/40 bg-indigo-500/10' },
    ];
    return (
      <div className="grid gap-5 md:grid-cols-3">
        {segs.map((s) => (
          <div key={s.label} className={`rounded-2xl border p-5 ${s.color}`}>
            <p className="text-xs font-semibold">{s.label}</p>
            <p className="font-mono-num mt-2 text-3xl font-bold">{s.count}</p>
            <p className="mt-1 text-xs opacity-80">{s.desc}</p>
          </div>
        ))}
      </div>
    );
  }

  // ------------------- COUPONS & PROMOTIONS -------------------
  if (section === 'coupons' || section === 'promotions') {
    return (
      <div className="space-y-6">
        <AdminPanelCard dark={dark} title="Coupon Builder & Active Promotions" subtitle="Server-validated promo codes applied at checkout.">
          <div className="grid gap-3 md:grid-cols-2">
            {coupons.map((c) => (
              <div key={c.id} className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-xs ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400">{c.code}</span>
                    <StatusPill status={c.active ? 'active' : 'paused'} />
                  </div>
                  <p className="mt-1">{c.description}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {c.type === 'percent' ? `${c.value}% off` : `$${c.value} off`} · Min {fmtMoney(c.minOrder)} · Used {c.usageCount}×
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => toggleCoupon(c)} className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${dark ? 'border-slate-700' : 'border-slate-300 bg-white'}`}>
                    {c.active ? 'Pause' : 'Enable'}
                  </button>
                  <button type="button" onClick={() => deleteCoupon(c.id)} className="text-slate-400 hover:text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </AdminPanelCard>

        <AdminPanelCard dark={dark} title="Create New Coupon Code">
          <form onSubmit={addCoupon} className="grid gap-3 sm:grid-cols-5">
            <input required placeholder="CODE (e.g. WINTER10)" value={newCoupon.code} onChange={(e) => setNewCoupon((p) => ({ ...p, code: e.target.value.toUpperCase() }))} className={`h-9 rounded-xl border px-3 text-xs font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input required placeholder="Description" value={newCoupon.description} onChange={(e) => setNewCoupon((p) => ({ ...p, description: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <select value={newCoupon.type} onChange={(e) => setNewCoupon((p) => ({ ...p, type: e.target.value as 'percent' | 'fixed' }))} className={`h-9 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
              <option value="percent">Percent %</option>
              <option value="fixed">Fixed $</option>
            </select>
            <input required type="number" step="1" placeholder="Value" value={newCoupon.value} onChange={(e) => setNewCoupon((p) => ({ ...p, value: Number(e.target.value) }))} className={`h-9 rounded-xl border px-3 text-xs font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <button type="submit" className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Create</button>
          </form>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- CAMPAIGNS -------------------
  if (section === 'campaigns') {
    return (
      <div className="space-y-6">
        <AdminPanelCard dark={dark} title="Marketing Campaigns" subtitle="Impressions, clicks, and conversions reflect real tracked events only.">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                  <th className="py-2 pr-3">Campaign</th>
                  <th className="py-2 pr-3">Channel</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3 text-right">Impressions</th>
                  <th className="py-2 pr-3 text-right">Clicks</th>
                  <th className="py-2 pr-3 text-right">Conversions</th>
                  <th className="py-2 text-right">Budget</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id} className={`border-b last:border-0 ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold">{c.name}</div>
                      <div className="text-[11px] text-slate-400">{c.headline}</div>
                    </td>
                    <td className="py-2.5 pr-3 capitalize">{c.channel}</td>
                    <td className="py-2.5 pr-3"><StatusPill status={c.status} /></td>
                    <td className="py-2.5 pr-3 text-right font-mono-num">{c.impressions}</td>
                    <td className="py-2.5 pr-3 text-right font-mono-num">{c.clicks}</td>
                    <td className="py-2.5 pr-3 text-right font-mono-num font-semibold text-emerald-600">{c.conversions}</td>
                    <td className="py-2.5 text-right font-mono-num">{fmtMoney(c.budget)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminPanelCard>

        <AdminPanelCard dark={dark} title="Launch New Campaign">
          <form onSubmit={addCampaign} className="grid gap-3 sm:grid-cols-3">
            <input required placeholder="Campaign name" value={newCampaign.name} onChange={(e) => setNewCampaign((p) => ({ ...p, name: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input required placeholder="Headline copy" value={newCampaign.headline} onChange={(e) => setNewCampaign((p) => ({ ...p, headline: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input placeholder="Coupon code (optional)" value={newCampaign.couponCode} onChange={(e) => setNewCampaign((p) => ({ ...p, couponCode: e.target.value.toUpperCase() }))} className={`h-9 rounded-xl border px-3 text-xs font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <button type="submit" className="sm:col-span-3 h-9 rounded-xl bg-emerald-600 text-xs font-semibold text-white">Create Campaign</button>
          </form>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- LOYALTY -------------------
  if (section === 'loyalty') {
    return (
      <AdminPanelCard dark={dark} title="Loyalty Program Members" subtitle="Points accrue automatically on every order based on your System Settings.">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                <th className="py-2 pr-3">Guest</th>
                <th className="py-2 pr-3">Tier</th>
                <th className="py-2 pr-3 text-right">Points</th>
                <th className="py-2 pr-3 text-right">Lifetime Spend</th>
                <th className="py-2 text-right">Adjust Points</th>
              </tr>
            </thead>
            <tbody>
              {loyalty.map((m) => (
                <tr key={m.id} className={`border-b last:border-0 ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                  <td className="py-2.5 pr-3"><strong>{m.name}</strong> <span className="text-slate-400">· {m.email}</span></td>
                  <td className="py-2.5 pr-3"><StatusPill status={m.tier} /></td>
                  <td className="py-2.5 pr-3 text-right font-mono-num font-bold text-indigo-500">{m.points}</td>
                  <td className="py-2.5 pr-3 text-right font-mono-num">{fmtMoney(m.lifetimeSpent)}</td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex gap-1">
                      <button type="button" onClick={() => adjustLoyalty(m.id, -50)} className={`rounded border px-2 py-0.5 text-[11px] ${dark ? 'border-slate-700' : 'border-slate-300'}`}>-50</button>
                      <button type="button" onClick={() => adjustLoyalty(m.id, 100)} className="rounded bg-emerald-600 px-2 py-0.5 text-[11px] text-white">+100</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminPanelCard>
    );
  }

  // ------------------- NEWSLETTER -------------------
  if (section === 'newsletter') {
    return (
      <AdminPanelCard dark={dark} title="Newsletter Subscribers" subtitle="Real signups captured from the live footer & popup forms.">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Source</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Subscribed</th>
              </tr>
            </thead>
            <tbody>
              {newsletter.map((n) => (
                <tr key={n.id} className={`border-b last:border-0 ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                  <td className="py-2.5 pr-3 font-medium">{n.email}</td>
                  <td className="py-2.5 pr-3 capitalize text-slate-400">{n.source}</td>
                  <td className="py-2.5 pr-3"><StatusPill status={n.status} /></td>
                  <td className="py-2.5 text-right font-mono-num text-slate-400">{n.subscribedAt.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminPanelCard>
    );
  }

  // ------------------- CUSTOMER DIRECTORY / PROFILES -------------------
  const filteredCust = customers.filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <AdminPanelCard
        dark={dark}
        title="Customer Directory & Profiles"
        className={selectedCust ? 'lg:col-span-8' : 'lg:col-span-12'}
        action={
          <div className="flex items-center gap-2">
            <div className="w-56"><AdminSearchInput dark={dark} value={search} onChange={setSearch} placeholder="Search guest..." /></div>
            <ExportBtn dark={dark} label="CSV" onClick={() => downloadWithAuth('/api/admin/reports/export?type=customers', 'qinglin-customers.csv', getAdminToken())} />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                <th className="py-2 pr-3">Guest</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3 text-right">Orders</th>
                <th className="py-2 pr-3 text-right">Bookings</th>
                <th className="py-2 text-right">Lifetime Spend</th>
              </tr>
            </thead>
            <tbody>
              {filteredCust.map((c) => (
                <tr key={c.email} onClick={() => setSelectedCust(c)} className={`cursor-pointer border-b last:border-0 hover:bg-emerald-500/5 ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-[11px] text-slate-400">{c.email}</div>
                  </td>
                  <td className="py-2.5 pr-3"><StatusPill status={c.registered ? 'active' : 'pending'} /></td>
                  <td className="py-2.5 pr-3 text-right font-mono-num">{c.orderCount}</td>
                  <td className="py-2.5 pr-3 text-right font-mono-num">{c.reservationCount}</td>
                  <td className="py-2.5 text-right font-mono-num font-semibold">{fmtMoney(c.totalSpent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminPanelCard>

      {selectedCust && (
        <AdminPanelCard
          dark={dark}
          title={selectedCust.name}
          subtitle={selectedCust.email}
          className="lg:col-span-4"
          action={<button type="button" onClick={() => setSelectedCust(null)} className="text-xs text-slate-400">Close</button>}
        >
          <div className="space-y-3 text-xs">
            <p><strong>Phone:</strong> {selectedCust.phone || 'Not provided'}</p>
            <p><strong>Orders Completed:</strong> {selectedCust.orderCount}</p>
            <p><strong>Reservations:</strong> {selectedCust.reservationCount}</p>
            <p><strong>Lifetime Value:</strong> <span className="font-mono-num font-bold text-emerald-600">{fmtMoney(selectedCust.totalSpent)}</span></p>
            <p><strong>Last Order:</strong> {selectedCust.lastOrderAt ? new Date(selectedCust.lastOrderAt).toLocaleString() : '—'}</p>
          </div>
        </AdminPanelCard>
      )}
    </div>
  );
}
