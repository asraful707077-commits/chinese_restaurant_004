import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Minus, Plus, X, Flame } from 'lucide-react';
import type { CartItem, MenuItem } from '../types';
import { DishMedia } from './DishPlateArt';
import { useTimeTheme } from '../lib/theme';

interface DishDetailModalProps {
  dish: MenuItem | null;
  categoryName?: string;
  isFavorite: boolean;
  onToggleFavorite: (dishId: string) => void;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

export function DishDetailModal({
  dish,
  categoryName,
  isFavorite,
  onToggleFavorite,
  onClose,
  onAddToCart,
}: DishDetailModalProps) {
  const { reducedMotion } = useTimeTheme();
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [specialInstructions, setSpecialInstructions] = useState('');

  useEffect(() => {
    if (!dish) return;
    setQuantity(1);
    setSpecialInstructions('');
    const defaults: Record<string, string> = {};
    if (dish.customizations) {
      for (const group of dish.customizations) {
        if (group.options[0]) {
          defaults[group.name] = group.options[0].label;
        }
      }
    }
    setSelectedOptions(defaults);
  }, [dish]);

  useEffect(() => {
    if (!dish) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dish, onClose]);

  const unitPrice = useMemo(() => {
    if (!dish) return 0;
    let total = dish.discountPrice ?? dish.price;
    if (dish.customizations) {
      for (const group of dish.customizations) {
        const chosen = group.options.find((o) => o.label === selectedOptions[group.name]);
        if (chosen) total += chosen.priceDelta;
      }
    }
    return Number(total.toFixed(2));
  }, [dish, selectedOptions]);

  const handleAdd = () => {
    if (!dish || !dish.available) return;
    const optionKey = Object.entries(selectedOptions)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v}`)
      .join('|');
    const cartKey = `${dish.id}::${optionKey}::${specialInstructions.trim()}`;
    onAddToCart({
      cartKey,
      menuItemId: dish.id,
      name: dish.name,
      unitPrice,
      quantity,
      image: dish.image,
      artVariant: dish.artVariant,
      selectedOptions,
      specialInstructions: specialInstructions.trim() || undefined,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {dish && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={dish.name}
            initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 grid max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[36px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-2xl md:grid-cols-12"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dish details"
              className="absolute top-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg)]/90 text-[var(--text)] backdrop-blur-sm transition-colors hover:bg-[var(--surface-alt)]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="p-3 md:col-span-6 md:p-4">
              <DishMedia dish={dish} shape="organic-1" aspectClass="aspect-[4/3] md:aspect-auto md:h-full md:min-h-[460px]" />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-6">
              <div className="space-y-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span>{categoryName || 'Menu Selection'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{dish.prepTimeMins} min preparation</span>
                    {dish.seasonal && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Seasonal</span>
                      </>
                    )}
                  </div>

                  <div className="mt-2 flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-3xl font-semibold leading-tight text-balance">
                        {dish.name}
                      </h2>
                      <p className="mt-0.5 font-display text-base text-[var(--text-muted)]">
                        {dish.chineseName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(dish.id)}
                      aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border)] transition-colors hover:bg-[var(--surface-alt)]"
                    >
                      <Heart
                        className={`h-4 w-4 ${isFavorite ? 'fill-[var(--accent)] text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}
                      />
                    </button>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2.5">
                    <span className="font-mono-num text-xl font-medium">
                      ${(dish.discountPrice ?? dish.price).toFixed(2)}
                    </span>
                    {dish.discountPrice != null && (
                      <span className="font-mono-num text-sm text-[var(--text-muted)] line-through">
                        ${dish.price.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  {dish.description}
                </p>

                {/* Dietary & Spice unboxed metadata */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-[var(--border)] py-3 text-xs text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    {dish.spiceLevel === 0 ? (
                      'Mild · No Heat'
                    ) : (
                      <>
                        {Array.from({ length: dish.spiceLevel }).map((_, i) => (
                          <Flame key={i} className="h-3.5 w-3.5 text-[var(--highlight)]" />
                        ))}
                        <span>{dish.spiceLevel === 1 ? 'Gentle Heat' : dish.spiceLevel === 2 ? 'Medium Spice' : 'Sichuan Bold'}</span>
                      </>
                    )}
                  </span>
                  {dish.dietary.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{dish.dietary.join(' · ')}</span>
                    </>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[var(--text)]">Key Ingredients</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                    {dish.ingredients.join(', ')}
                  </p>
                </div>

                {dish.customizations?.map((group) => (
                  <div key={group.id} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--text)]">{group.name}</span>
                      {group.required && <span className="text-[var(--text-muted)]">Required</span>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {group.options.map((opt) => {
                        const checked = selectedOptions[group.name] === opt.label;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setSelectedOptions((prev) => ({ ...prev, [group.name]: opt.label }))
                            }
                            className={`flex min-h-[44px] items-center justify-between rounded-full border px-5 py-2 text-left text-xs transition-colors ${
                              checked
                                ? 'border-[var(--accent)] bg-[var(--surface-alt)] font-medium text-[var(--text)]'
                                : 'border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--text-muted)]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            <span className="font-mono-num">
                              {opt.priceDelta > 0 ? `+$${opt.priceDelta.toFixed(2)}` : 'Included'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <div>
                  <label htmlFor="dish-notes" className="block text-xs font-semibold text-[var(--text)]">
                    Kitchen Notes
                  </label>
                  <textarea
                    id="dish-notes"
                    rows={2}
                    maxLength={180}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Allergies, sauce on the side, or plating preference"
                    className="mt-1.5 w-full resize-none rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-[var(--border)] pt-5">
                <div className="flex h-12 items-center rounded-full border border-[var(--border)] px-1">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--surface-alt)]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-num w-8 text-center text-sm font-medium">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--surface-alt)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!dish.available}
                  onClick={handleAdd}
                  className="flex h-12 flex-1 items-center justify-center rounded-full bg-[var(--accent)] px-6 text-xs font-semibold tracking-wide text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {dish.available
                    ? `Add to Bag · $${(unitPrice * quantity).toFixed(2)}`
                    : 'Currently Unavailable'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
