import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, Trash2, Heart } from 'lucide-react';
import type { MenuItem, OrderRecord, PublicUser, ReservationRecord } from '../types';
import { apiRequest, setCustomerToken } from '../lib/api';

interface AccountPageProps {
  user: PublicUser | null;
  menu: MenuItem[];
  onAuthChange: (user: PublicUser | null) => void;
  onSelectDish: (dish: MenuItem) => void;
  onToggleFavorite: (dishId: string) => void;
}

export function AccountPage({
  user,
  menu,
  onAuthChange,
  onSelectDish,
  onToggleFavorite,
}: AccountPageProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<'orders' | 'reservations' | 'favorites' | 'profile'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);

  const [profName, setProfName] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [profSaved, setProfSaved] = useState(false);

  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('New York, NY');
  const [addrPostal, setAddrPostal] = useState('');

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setReservations([]);
      return;
    }
    setProfName(user.name);
    setProfPhone(user.phone);
    apiRequest<{ orders: OrderRecord[]; reservations: ReservationRecord[] }>('/api/account/history')
      .then((res) => {
        setOrders(res.orders);
        setReservations(res.reservations);
      })
      .catch(() => {});
  }, [user]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = authMode === 'login' ? { email, password } : { name, email, phone, password };
      const res = await apiRequest<{ token: string; user: PublicUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setCustomerToken(res.token);
      onAuthChange(res.user);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    setCustomerToken(null);
    onAuthChange(null);
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfSaved(false);
    const res = await apiRequest<{ user: PublicUser }>('/api/account/profile', {
      method: 'PUT',
      body: JSON.stringify({ name: profName, phone: profPhone }),
    });
    onAuthChange(res.user);
    setProfSaved(true);
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ user: PublicUser }>('/api/account/addresses', {
      method: 'POST',
      body: JSON.stringify({
        label: addrLabel,
        street: addrStreet,
        city: addrCity,
        postalCode: addrPostal,
      }),
    });
    onAuthChange(res.user);
    setAddrStreet('');
    setAddrPostal('');
  };

  const handleDeleteAddress = async (id: string) => {
    const res = await apiRequest<{ user: PublicUser }>(`/api/account/addresses/${id}`, {
      method: 'DELETE',
    });
    onAuthChange(res.user);
  };

  if (!user) {
    return (
      <div className="theme-transition min-h-screen pt-28 pb-24">
        <div className="mx-auto max-w-md px-5">
          <div className="rounded-[34px] border border-[var(--border)] bg-[var(--surface)] p-8">
            <p className="text-xs font-medium text-[var(--text-muted)]">Guest Account</p>
            <h1 className="font-display mt-2 text-3xl font-semibold">
              {authMode === 'login' ? 'Welcome Back' : 'Create an Account'}
            </h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Track orders, manage saved delivery addresses, view reservations, and curate favorite dishes.
            </p>

            <div className="mt-6 grid grid-cols-2 rounded-full border border-[var(--border)] bg-[var(--bg)] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`min-h-[38px] rounded-full text-xs font-semibold ${
                  authMode === 'login' ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm' : 'text-[var(--text-muted)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
                className={`min-h-[38px] rounded-full text-xs font-semibold ${
                  authMode === 'register' ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm' : 'text-[var(--text-muted)]'
                }`}
              >
                Register
              </button>
            </div>

            {authError && (
              <div className="mt-4 border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              {authMode === 'register' && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="acc-name" className="text-xs font-semibold">Full Name</label>
                    <input
                      id="acc-name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="acc-phone" className="text-xs font-semibold">Phone (Optional)</label>
                    <input
                      id="acc-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label htmlFor="acc-email" className="text-xs font-semibold">Email</label>
                <input
                  id="acc-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="acc-password" className="text-xs font-semibold">
                  Password {authMode === 'register' && '(8+ characters)'}
                </label>
                <input
                  id="acc-password"
                  type="password"
                  required
                  minLength={authMode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="h-11 w-full rounded-full bg-[var(--accent)] text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {authBusy ? 'Please wait…' : authMode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const favoriteDishes = menu.filter((m) => user.favorites.includes(m.id));

  return (
    <div className="theme-transition min-h-screen pt-24 pb-24">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Member Account</p>
            <h1 className="font-display mt-1 text-4xl font-medium">{user.name}</h1>
            <p className="text-sm text-[var(--text-muted)]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[40px] items-center gap-2 border border-[var(--border)] px-4 text-xs font-semibold hover:bg-[var(--surface-alt)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-6 border-b border-[var(--border)]">
          {[
            { id: 'orders' as const, label: `Orders (${orders.length})` },
            { id: 'reservations' as const, label: `Reservations (${reservations.length})` },
            { id: 'favorites' as const, label: `Favorites (${favoriteDishes.length})` },
            { id: 'profile' as const, label: 'Profile & Addresses' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative pb-3 text-sm font-medium ${
                tab === t.id ? 'text-[var(--text)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {t.label}
              {tab === t.id && <span className="absolute right-0 bottom-0 left-0 h-[2px] bg-[var(--accent)]" />}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {tab === 'orders' && (
            orders.length === 0 ? (
              <p className="py-12 text-center text-sm text-[var(--text-muted)]">
                No orders yet. Once you place an online order, its status and receipt will appear here.
              </p>
            ) : (
              <div className="space-y-4">
                {orders.map((ord) => (
                  <div key={ord.id} className="border border-[var(--border)] bg-[var(--surface)] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3 text-xs">
                      <span className="font-mono-num font-semibold">{ord.orderNumber}</span>
                      <span className="text-[var(--text-muted)]">
                        {ord.type.toUpperCase()} · {ord.status.replace(/_/g, ' ')} · {ord.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <ul className="mt-3 space-y-1 text-sm">
                      {ord.items.map((item, idx) => (
                        <li key={idx} className="flex justify-between">
                          <span>{item.quantity} × {item.name}</span>
                          <span className="font-mono-num">${(item.unitPrice * item.quantity).toFixed(2)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex justify-between border-t border-[var(--border)] pt-3 text-sm font-semibold">
                      <span>Total</span>
                      <span className="font-mono-num">${ord.total.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'reservations' && (
            reservations.length === 0 ? (
              <p className="py-12 text-center text-sm text-[var(--text-muted)]">
                No reservations found for {user.email}.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {reservations.map((r) => (
                  <div key={r.id} className="border border-[var(--border)] bg-[var(--surface)] p-5 text-sm">
                    <div className="flex justify-between text-xs text-[var(--text-muted)]">
                      <span className="font-mono-num">{r.confirmationCode}</span>
                      <span className="capitalize font-medium text-[var(--accent)]">{r.status}</span>
                    </div>
                    <p className="mt-2 font-display text-2xl font-semibold">{r.date} · {r.time}</p>
                    <p className="mt-1 text-[var(--text-muted)]">{r.guests} guests · {r.tableName} ({r.zone})</p>
                    {r.specialRequests && (
                      <p className="mt-2 text-xs italic text-[var(--text-muted)]">{r.specialRequests}</p>
                    )}
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'favorites' && (
            favoriteDishes.length === 0 ? (
              <p className="py-12 text-center text-sm text-[var(--text-muted)]">
                Save dishes from the menu using the heart button to build your personal list.
              </p>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {favoriteDishes.map((dish) => (
                  <div key={dish.id} className="border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectDish(dish)}
                          className="font-display text-xl font-semibold text-left hover:text-[var(--accent)]"
                        >
                          {dish.name}
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${dish.name} from favorites`}
                          onClick={() => onToggleFavorite(dish.id)}
                          className="text-[var(--accent)]"
                        >
                          <Heart className="h-4 w-4 fill-current" />
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">{dish.description}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs">
                      <span className="font-mono-num font-medium">${(dish.discountPrice ?? dish.price).toFixed(2)}</span>
                      <button type="button" onClick={() => onSelectDish(dish)} className="font-semibold text-[var(--accent)]">
                        Order Dish
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'profile' && (
            <div className="grid gap-8 lg:grid-cols-2">
              <form onSubmit={handleSaveProfile} className="border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold">Profile Details</h2>
                <div className="space-y-1.5">
                  <label htmlFor="prof-name" className="text-xs font-semibold">Full Name</label>
                  <input
                    id="prof-name"
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="prof-phone" className="text-xs font-semibold">Phone</label>
                  <input
                    id="prof-phone"
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                  />
                </div>
                <div className="flex items-center gap-4">
                  <button type="submit" className="h-10 bg-[var(--accent)] px-5 text-xs font-semibold text-[var(--accent-ink)]">
                    Save Changes
                  </button>
                  {profSaved && <span className="text-xs text-[var(--accent)]">Saved</span>}
                </div>
              </form>

              <div className="border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
                <h2 className="font-display text-2xl font-semibold">Saved Addresses</h2>
                {user.addresses.length > 0 && (
                  <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
                    {user.addresses.map((a) => (
                      <li key={a.id} className="flex items-center justify-between py-3 text-sm">
                        <div>
                          <div className="font-semibold">{a.label}</div>
                          <div className="text-xs text-[var(--text-muted)]">
                            {a.street}, {a.city} {a.postalCode}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(a.id)}
                          aria-label={`Delete ${a.label} address`}
                          className="p-2 text-[var(--text-muted)] hover:text-[var(--text)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <form onSubmit={handleAddAddress} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      required
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Label (Home / Office)"
                      className="h-9 border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                    />
                    <input
                      required
                      value={addrPostal}
                      onChange={(e) => setAddrPostal(e.target.value)}
                      placeholder="Postal code"
                      className="h-9 border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                    />
                  </div>
                  <input
                    required
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="Street & apartment"
                    className="h-9 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                  />
                  <input
                    required
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="City & state"
                    className="h-9 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                  />
                  <button type="submit" className="h-9 border border-[var(--border)] px-4 text-xs font-semibold hover:bg-[var(--surface-alt)]">
                    Add Address
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
