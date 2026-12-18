import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Plus, Search, X } from 'lucide-react';
import type { CategoryMeta, MenuItem } from '../types';
import { DishMedia } from './DishPlateArt';
import { useTimeTheme } from '../lib/theme';

const POPULAR_SEARCHES = ['Peking Duck', 'Xiaolongbao', 'Lobster', 'Wagyu', 'Oolong', 'Vegetarian'];

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  menu: MenuItem[];
  categories: CategoryMeta[];
  onSelectDish: (dish: MenuItem) => void;
  onQuickAdd: (dish: MenuItem) => void;
  onSelectCategory: (categoryId: string) => void;
}

export function SearchOverlay({
  open,
  onClose,
  menu,
  categories,
  onSelectDish,
  onQuickAdd,
  onSelectCategory,
}: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { reducedMotion } = useTimeTheme();

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return menu.filter((m) => m.featured || m.popular).slice(0, 6);
    }
    return menu
      .filter((m) => {
        const hay = `${m.name} ${m.chineseName} ${m.description} ${m.ingredients.join(' ')} ${m.dietary.join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 8);
  }, [menu, query]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search menu"
            initial={reducedMotion ? false : { opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-4xl overflow-hidden rounded-[34px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-2xl"
          >
            {/* Capsule Search Input Bar */}
            <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4 sm:px-7">
              <div className="flex flex-1 items-center gap-3 rounded-full border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 focus-within:border-[var(--accent)]">
                <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Peking duck, dumplings, tea, or ingredients…"
                  className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close search overlay"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text)] transition-colors hover:bg-[var(--surface-alt)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[72vh] overflow-y-auto px-5 py-6 sm:px-7">
              {/* Popular Searches */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-medium text-[var(--text-muted)]">Popular:</span>
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {term}
                  </button>
                ))}
              </div>

              {/* Category Shortcuts */}
              <div className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1">
                {categories.slice(0, 7).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.id);
                      onClose();
                    }}
                    className="flex shrink-0 items-center gap-2 rounded-full bg-[var(--surface-alt)] px-4 py-2 text-xs font-medium transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
                  >
                    <span>{cat.chineseName}</span>
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>

              {/* Live Results */}
              <div className="mt-7">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    {query.trim()
                      ? `${results.length} matching ${results.length === 1 ? 'dish' : 'dishes'}`
                      : 'Suggested Plates'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory('all');
                      onClose();
                    }}
                    className="flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    <span>Full Menu</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

                {results.length === 0 ? (
                  <div className="rounded-[24px] border border-[var(--border)] bg-[var(--bg)] py-10 text-center">
                    <p className="font-display text-2xl">No dishes found for “{query}”</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Try searching by ingredient such as crab, Wagyu, mushroom, or oolong.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {results.map((dish) => (
                      <div
                        key={dish.id}
                        className="group flex items-center gap-4 rounded-[24px] border border-[var(--border)] bg-[var(--bg)] p-3 transition-colors hover:border-[var(--accent)]/60"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDish(dish);
                            onClose();
                          }}
                          className="shrink-0"
                        >
                          <DishMedia dish={dish} shape="circle" aspectClass="h-18 w-18" />
                        </button>

                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectDish(dish);
                              onClose();
                            }}
                            className="block truncate text-left font-display text-xl font-semibold hover:text-[var(--accent)]"
                          >
                            {dish.name}
                          </button>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {dish.chineseName}
                            {dish.dietary.length > 0 ? ` · ${dish.dietary[0]}` : ''}
                          </p>
                          <p className="font-mono-num mt-1 text-xs font-semibold">
                            ${(dish.discountPrice ?? dish.price).toFixed(2)}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={!dish.available}
                          aria-label={`Add ${dish.name} to bag`}
                          onClick={() => {
                            if (dish.customizations?.length) {
                              onSelectDish(dish);
                              onClose();
                            } else {
                              onQuickAdd(dish);
                            }
                          }}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] transition-transform hover:scale-105 hover:bg-[var(--accent-hover)] disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
