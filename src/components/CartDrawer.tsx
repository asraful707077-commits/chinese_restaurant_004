import { useState, useEffect, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import type { CartItem, OrderRecord, PublicUser, RestaurantSettings } from '../types';
import { apiRequest } from '../lib/api';
import { useTimeTheme } from '../lib/theme';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemove: (cartKey: string) => void;
  onClearCart: () => void;
  settings: RestaurantSettings;
  user: PublicUser | null;
  onOrderCreated: (order: OrderRecord) => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onClearCart,
  settings,
  user,
  onOrderCreated,
}: CartDrawerProps) {
  const { reducedMotion } = useTimeTheme();
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>('delivery');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; description: string } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'apple_pay' | 'cash_on_pickup'>('card');

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
      setCustomerPhone((prev) => prev || user.phone);
      if (user.addresses[0] && !address) {
        setAddress(`${user.addresses[0].street}, ${user.addresses[0].city} ${user.addresses[0].postalCode}`);
      }
    }
  }, [user, address]);

  useEffect(() => {
    if (!open && step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
    }
  }, [open, step]);

  const subtotal = Number(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0).toFixed(2));
  const discount = appliedCoupon ? Math.min(appliedCoupon.discount, subtotal) : 0;
  const deliveryFee =
    fulfillment === 'delivery' && subtotal > 0 && subtotal < settings.freeDeliveryThreshold
      ? settings.deliveryFee
      : 0;
  const tax = Number((Math.max(0, subtotal - discount) * settings.taxRate).toFixed(2));
  const total = Number((Math.max(0, subtotal - discount) + deliveryFee + tax).toFixed(2));

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const res = await apiRequest<{ code: string; discount: number; description: string }>(
        '/api/coupons/validate',
        {
          method: 'POST',
          body: JSON.stringify({ code: couponInput.trim(), subtotal }),
        }
      );
      setAppliedCoupon(res);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Unable to apply code.');
    }
  };

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: OrderRecord }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          type: fulfillment,
          address: fulfillment === 'delivery' ? address : undefined,
          couponCode: appliedCoupon?.code,
          paymentMethod,
          notes: notes.trim() || undefined,
          items: items.map((i) => ({
            menuItemId: i.menuItemId,
            quantity: i.quantity,
            selectedOptions: i.selectedOptions,
            specialInstructions: i.specialInstructions,
          })),
        }),
      });
      setConfirmedOrder(res.order);
      onOrderCreated(res.order);
      onClearCart();
      setAppliedCoupon(null);
      setCouponInput('');
      setStep('confirmed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Order bag"
            initial={reducedMotion ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reducedMotion ? undefined : { x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col overflow-hidden rounded-l-[34px] border-l border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-5">
              <div>
                <h2 className="font-display text-2xl font-semibold">
                  {step === 'bag' ? 'Order Bag' : step === 'checkout' ? 'Checkout' : 'Order Confirmed'}
                </h2>
                {step === 'bag' && items.length > 0 && (
                  <p className="text-xs text-[var(--text-muted)]">
                    {items.reduce((s, i) => s + i.quantity, 0)} items selected
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close order bag"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] hover:bg-[var(--surface-alt)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {step === 'confirmed' && confirmedOrder ? (
                <div className="space-y-6 py-6 text-center">
                  <CheckCircle2 className="mx-auto h-11 w-11 text-[var(--accent)]" />
                  <div>
                    <p className="font-mono-num text-xs text-[var(--text-muted)]">
                      Order {confirmedOrder.orderNumber}
                    </p>
                    <h3 className="mt-1 font-display text-3xl font-semibold">
                      Thank you, {confirmedOrder.customerName}
                    </h3>
                    <p className="mt-2 text-sm text-[var(--text-muted)]">
                      Our kitchen has received your {confirmedOrder.type} order and started preparation.
                    </p>
                  </div>

                  <div className="rounded-[24px] border border-[var(--border)] bg-[var(--bg)] p-5 text-left text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Status</span>
                      <span className="font-semibold capitalize">{confirmedOrder.status}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Fulfillment</span>
                      <span className="capitalize">{confirmedOrder.type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Payment</span>
                      <span className="capitalize">{confirmedOrder.paymentStatus}</span>
                    </div>
                    <div className="border-t border-[var(--border)] pt-2 flex justify-between font-medium">
                      <span>Total Charged</span>
                      <span className="font-mono-num">${confirmedOrder.total.toFixed(2)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    className="h-12 w-full rounded-full bg-[var(--accent)] text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                  >
                    Return to Dining House
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <p className="font-display text-2xl text-[var(--text)]">Your bag is empty</p>
                  <p className="mt-2 max-w-xs text-sm text-[var(--text-muted)]">
                    Explore our seasonal dumplings, wok dishes, and single-origin teas to begin an order.
                  </p>
                </div>
              ) : step === 'bag' ? (
                <div className="space-y-6">
                  {/* Fulfillment segmented control */}
                  <div className="grid grid-cols-2 rounded-full border border-[var(--border)] bg-[var(--bg)] p-1">
                    {(['delivery', 'pickup'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setFulfillment(mode)}
                        className={`min-h-[38px] rounded-full text-xs font-semibold capitalize transition-colors ${
                          fulfillment === mode
                            ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                            : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>

                  <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
                    {items.map((item) => (
                      <li key={item.cartKey} className="flex items-start justify-between gap-4 py-4">
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-semibold">{item.name}</h4>
                          {Object.values(item.selectedOptions).length > 0 && (
                            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                              {Object.values(item.selectedOptions).join(' · ')}
                            </p>
                          )}
                          {item.specialInstructions && (
                            <p className="mt-0.5 text-xs italic text-[var(--text-muted)]">
                              {item.specialInstructions}
                            </p>
                          )}
                          <div className="mt-3 flex items-center gap-3">
                            <div className="flex h-8 items-center border border-[var(--border)]">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => onUpdateQty(item.cartKey, -1)}
                                className="flex h-full w-8 items-center justify-center hover:bg-[var(--surface-alt)]"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="font-mono-num w-6 text-center text-xs">{item.quantity}</span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() => onUpdateQty(item.cartKey, 1)}
                                className="flex h-full w-8 items-center justify-center hover:bg-[var(--surface-alt)]"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemove(item.cartKey)}
                              aria-label={`Remove ${item.name}`}
                              className="text-[var(--text-muted)] hover:text-[var(--text)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <span className="font-mono-num shrink-0 text-sm font-medium">
                          ${(item.unitPrice * item.quantity).toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* Coupon code */}
                  <div className="space-y-2">
                    <label htmlFor="coupon-field" className="text-xs font-semibold">
                      Promo Code
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="coupon-field"
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="AUTUMN15"
                        className="h-10 flex-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 font-mono-num text-xs uppercase text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="h-10 rounded-full border border-[var(--border)] px-5 text-xs font-semibold hover:bg-[var(--surface-alt)]"
                      >
                        Apply
                      </button>
                    </div>
                    {couponError && <p className="text-xs text-red-600 dark:text-red-400">{couponError}</p>}
                    {appliedCoupon && (
                      <div className="flex items-center justify-between text-xs text-[var(--accent)]">
                        <span>{appliedCoupon.code} applied · -${appliedCoupon.discount.toFixed(2)}</span>
                        <button
                          type="button"
                          onClick={() => setAppliedCoupon(null)}
                          className="underline"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Summary */}
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-[var(--text-muted)]">
                      <span>Subtotal</span>
                      <span className="font-mono-num">${subtotal.toFixed(2)}</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-[var(--accent)]">
                        <span>Discount</span>
                        <span className="font-mono-num">-${discount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[var(--text-muted)]">
                      <span>
                        {fulfillment === 'delivery'
                          ? `Delivery${subtotal >= settings.freeDeliveryThreshold ? ' (Complimentary)' : ''}`
                          : 'Pickup'}
                      </span>
                      <span className="font-mono-num">${deliveryFee.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[var(--text-muted)]">
                      <span>Tax</span>
                      <span className="font-mono-num">${tax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between border-t border-[var(--border)] pt-3 text-sm font-semibold">
                      <span>Total</span>
                      <span className="font-mono-num">${total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setStep('bag')}
                    className="text-xs font-medium text-[var(--text-muted)] underline hover:text-[var(--text)]"
                  >
                    Back to bag
                  </button>

                  {error && (
                    <div className="border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                      {error}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="chk-name" className="text-xs font-semibold">Full Name</label>
                    <input
                      id="chk-name"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="chk-email" className="text-xs font-semibold">Email</label>
                      <input
                        id="chk-email"
                        type="email"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="chk-phone" className="text-xs font-semibold">Phone</label>
                      <input
                        id="chk-phone"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                  </div>

                  {fulfillment === 'delivery' && (
                    <div className="space-y-1.5">
                      <label htmlFor="chk-address" className="text-xs font-semibold">Delivery Address</label>
                      <input
                        id="chk-address"
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Street, apartment, city, postal code"
                        className="h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold">Payment Method</span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'card' as const, label: 'Card' },
                        { id: 'apple_pay' as const, label: 'Apple Pay' },
                        { id: 'cash_on_pickup' as const, label: fulfillment === 'pickup' ? 'At Pickup' : 'On Delivery' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPaymentMethod(opt.id)}
                          className={`min-h-[40px] border text-xs font-medium transition-colors ${
                            paymentMethod === opt.id
                              ? 'border-[var(--accent)] bg-[var(--surface-alt)] text-[var(--text)]'
                              : 'border-[var(--border)] text-[var(--text-muted)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Order totals are verified by our server. Online card payment is simulated in preview.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="chk-notes" className="text-xs font-semibold">Delivery or Cutlery Notes</label>
                    <textarea
                      id="chk-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Gate code, extra chopsticks, or timing preference"
                      className="w-full resize-none border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </form>
              )}
            </div>

            {items.length > 0 && step !== 'confirmed' && (
              <div className="border-t border-[var(--border)] p-6">
                {step === 'bag' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="flex h-12 w-full items-center justify-between rounded-full bg-[var(--accent)] px-7 text-xs font-semibold tracking-wide text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                  >
                    <span>Proceed to Checkout</span>
                    <span className="font-mono-num">${total.toFixed(2)}</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="checkout-form"
                    disabled={submitting}
                    className="flex h-12 w-full items-center justify-center rounded-full bg-[var(--accent)] px-7 text-xs font-semibold tracking-wide text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
                  >
                    {submitting ? 'Placing Order…' : `Place Order · $${total.toFixed(2)}`}
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
