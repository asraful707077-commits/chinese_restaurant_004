import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Calendar, Clock, Users } from 'lucide-react';
import type { DiningTable, PublicUser, ReservationRecord, RestaurantSettings } from '../types';
import { apiRequest } from '../lib/api';

interface TableAvailability extends DiningTable {
  isAvailableForSlot: boolean;
  booked: boolean;
  tooSmall: boolean;
}

const TIME_SLOTS = [
  '11:30',
  '12:30',
  '13:30',
  '17:30',
  '18:30',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '21:15',
];

function defaultDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

interface ReservePageProps {
  settings: RestaurantSettings;
  user: PublicUser | null;
  onReservationCreated: (res: ReservationRecord) => void;
}

export function ReservePage({ settings, user, onReservationCreated }: ReservePageProps) {
  const [date, setDate] = useState(defaultDateStr());
  const [time, setTime] = useState('19:00');
  const [guests, setGuests] = useState(2);
  const [tables, setTables] = useState<TableAvailability[]>([]);
  const [loadingTables, setLoadingTables] = useState(false);
  const [selectedTableId, setSelectedTableId] = useState<string>('');

  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [occasion, setOccasion] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<ReservationRecord | null>(null);

  useEffect(() => {
    if (user) {
      setGuestName((prev) => prev || user.name);
      setGuestEmail((prev) => prev || user.email);
      setGuestPhone((prev) => prev || user.phone);
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    setLoadingTables(true);
    setError('');
    apiRequest<{ tables: TableAvailability[] }>(
      `/api/reservations/availability?date=${encodeURIComponent(date)}&time=${encodeURIComponent(time)}&guests=${guests}`
    )
      .then((res) => {
        if (cancelled) return;
        setTables(res.tables);
        const stillValid = res.tables.find((t) => t.id === selectedTableId && t.isAvailableForSlot);
        if (!stillValid) {
          const firstOpen = res.tables.find((t) => t.isAvailableForSlot);
          setSelectedTableId(firstOpen ? firstOpen.id : '');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to check table availability.');
      })
      .finally(() => {
        if (!cancelled) setLoadingTables(false);
      });
    return () => {
      cancelled = true;
    };
  }, [date, time, guests, selectedTableId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTableId) {
      setError('Please select an available table.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<{ reservation: ReservationRecord }>('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          guestName,
          guestEmail,
          guestPhone,
          date,
          time,
          guests,
          tableId: selectedTableId,
          occasion: occasion.trim() || undefined,
          specialRequests: specialRequests.trim() || undefined,
        }),
      });
      setConfirmed(res.reservation);
      onReservationCreated(res.reservation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="theme-transition min-h-screen pt-28 pb-24">
        <div className="mx-auto max-w-xl px-5 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--accent)]" />
          <p className="mt-4 font-mono-num text-xs text-[var(--text-muted)]">
            Confirmation {confirmed.confirmationCode}
          </p>
          <h1 className="font-display mt-2 text-4xl font-medium">
            Your Table Awaits, {confirmed.guestName}
          </h1>
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            We look forward to welcoming your party to {settings.name}. A confirmation summary is stored in your account history.
          </p>

          <div className="mt-8 rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-7 text-left text-sm space-y-3">
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Date & Time</span>
              <span className="font-mono-num font-medium">{confirmed.date} · {confirmed.time}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Party Size</span>
              <span className="font-mono-num">{confirmed.guests} guests</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Seating</span>
              <span>{confirmed.tableName} ({confirmed.zone})</span>
            </div>
            {confirmed.occasion && (
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Occasion</span>
                <span>{confirmed.occasion}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmed(null);
              setSpecialRequests('');
              setOccasion('');
            }}
            className="mt-8 min-h-[46px] rounded-full bg-[var(--accent)] px-8 text-xs font-semibold text-[var(--accent-ink)]"
          >
            Make Another Reservation
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="theme-transition min-h-screen pt-24 pb-24">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="border-b border-[var(--border)] pb-8">
          <p className="text-xs font-medium text-[var(--text-muted)]">Table Reservations</p>
          <h1 className="font-display mt-2 text-[clamp(2.25rem,4vw,3.75rem)] font-medium leading-tight">
            Reserve a Seat in the House
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
            Choose your preferred service date, hour, and dining room zone. Availability updates directly from our live seating ledger.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-10 grid gap-12 lg:grid-cols-12">
          {/* Left: Availability Controls & Table Grid */}
          <div className="space-y-8 lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="res-date" className="flex items-center gap-1.5 text-xs font-semibold">
                  <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Date</span>
                </label>
                <input
                  id="res-date"
                  type="date"
                  required
                  value={date}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono-num text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="res-time" className="flex items-center gap-1.5 text-xs font-semibold">
                  <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Time</span>
                </label>
                <select
                  id="res-time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono-num text-sm focus:border-[var(--accent)] focus:outline-none"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="res-guests" className="flex items-center gap-1.5 text-xs font-semibold">
                  <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Guests</span>
                </label>
                <select
                  id="res-guests"
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono-num text-sm focus:border-[var(--accent)] focus:outline-none"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-xs font-semibold">Select Available Seating</h2>
                {loadingTables && <span className="text-xs text-[var(--text-muted)]">Checking ledger…</span>}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {tables.map((t) => {
                  const selected = selectedTableId === t.id;
                  const statusText = t.booked
                    ? 'Reserved'
                    : t.tooSmall
                      ? `Seats up to ${t.capacity}`
                      : !t.available
                        ? 'Closed'
                        : 'Available';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!t.isAvailableForSlot}
                      onClick={() => setSelectedTableId(t.id)}
                      className={`flex flex-col justify-between rounded-[24px] border p-5 text-left transition-all ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--surface-alt)]'
                          : t.isAvailableForSlot
                            ? 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--text-muted)]'
                            : 'cursor-not-allowed border-[var(--border)] bg-[var(--bg)] opacity-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                        <span>{t.zone} · {t.code}</span>
                        <span className={t.isAvailableForSlot ? 'font-medium text-[var(--accent)]' : ''}>
                          {statusText}
                        </span>
                      </div>
                      <p className="mt-2 font-display text-xl font-semibold">{t.name}</p>
                      <p className="mt-1 font-mono-num text-xs text-[var(--text-muted)]">
                        Capacity: {t.capacity} guests
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Guest Details */}
          <div className="lg:col-span-5">
            <div className="rounded-[32px] border border-[var(--border)] bg-[var(--surface)] p-7 sm:p-9 space-y-5">
              <h2 className="font-display text-2xl font-semibold">Guest Information</h2>

              {error && (
                <div className="border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="res-name" className="text-xs font-semibold">Full Name</label>
                <input
                  id="res-name"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="res-email" className="text-xs font-semibold">Email</label>
                  <input
                    id="res-email"
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="res-phone" className="text-xs font-semibold">Phone</label>
                  <input
                    id="res-phone"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="res-occasion" className="text-xs font-semibold">Occasion (Optional)</label>
                <select
                  id="res-occasion"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="">Evening Dining</option>
                  <option value="Anniversary">Anniversary</option>
                  <option value="Birthday">Birthday</option>
                  <option value="Business Dinner">Business Dinner</option>
                  <option value="Private Celebration">Private Celebration</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="res-notes" className="text-xs font-semibold">Special Requests</label>
                <textarea
                  id="res-notes"
                  rows={3}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Dietary notes, tea preferences, or pre-ordering Peking duck"
                  className="w-full resize-none border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedTableId}
                className="flex h-12 w-full items-center justify-center rounded-full bg-[var(--accent)] text-xs font-semibold tracking-wide text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Confirming Reservation…' : 'Confirm Reservation'}
              </button>

              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                For private dining parties exceeding 10 guests, please write to {settings.email} or call {settings.phone}.
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
