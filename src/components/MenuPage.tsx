import { useMemo, useState } from 'react';
import { LayoutGrid, List, Search } from 'lucide-react';
import type { CategoryMeta, MenuItem } from '../types';
import type { DishShape } from './DishPlateArt';
import { CompactMenuCard, EditorialFoodCard, SignatureFoodCard } from './Cards';

interface MenuPageProps {
  menu: MenuItem[];
  categories: CategoryMeta[];
  initialCategory?: string;
  favorites: string[];
  onToggleFavorite: (dishId: string) => void;
  onSelectDish: (dish: MenuItem) => void;
  onQuickAdd: (dish: MenuItem) => void;
}

const DIETARY_FILTERS = ['Vegetarian', 'Vegan', 'Gluten-Free', 'Shellfish'] as const;
const CARD_SHAPES: DishShape[] = ['circle', 'organic-1', 'organic-2', 'asym', 'rounded'];

export function MenuPage({
  menu,
  categories,
  initialCategory = 'all',
  favorites,
  onToggleFavorite,
  onSelectDish,
  onQuickAdd,
}: MenuPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [search, setSearch] = useState('');
  const [dietary, setDietary] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [onlySeasonal, setOnlySeasonal] = useState(false);
  const [viewMode, setViewMode] = useState<'signature' | 'compact'>('signature');

  const toggleDietary = (tag: string) => {
    setDietary((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of menu) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, [menu]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu
      .filter((item) => {
        if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
        if (onlySeasonal && !item.seasonal) return false;
        if (dietary.length > 0 && !dietary.every((d) => item.dietary.includes(d as MenuItem['dietary'][number]))) {
          return false;
        }
        if (q) {
          const hay = `${item.name} ${item.chineseName} ${item.description} ${item.ingredients.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price);
        if (sortBy === 'price_desc') return (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price);
        return Number(b.featured) - Number(a.featured) || Number(b.popular) - Number(a.popular);
      });
  }, [menu, selectedCategory, search, dietary, sortBy, onlySeasonal]);

  const activeCategoryMeta = categories.find((c) => c.id === selectedCategory);
  const categoryNameMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const showEditorialLead =
    selectedCategory === 'all' && !search.trim() && dietary.length === 0 && !onlySeasonal && filtered[0];

  const remainingItems = showEditorialLead ? filtered.slice(1) : filtered;

  return (
    <div className="theme-transition min-h-screen pt-28 pb-28">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Dining Menu · {menu.length} Dishes Across {categories.length} Chapters
            </p>
            <h1 className="font-display mt-2 text-[clamp(2.3rem,4.2vw,3.9rem)] font-medium leading-tight text-balance">
              {activeCategoryMeta ? activeCategoryMeta.name : 'Complete Seasonal Menu'}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
              {activeCategoryMeta
                ? activeCategoryMeta.description
                : 'Discover regional dishes through circular culinary cards, editorial chef spotlights, or compact browse view.'}
            </p>
          </div>

          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes, ingredients, or Chinese name"
              aria-label="Search menu"
              className="h-12 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-11 pr-5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        {/* Circular Category Navigation */}
        <div className="no-scrollbar -mx-5 flex items-center gap-4 overflow-x-auto px-5 py-3 sm:mx-0 sm:px-0">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className="group flex shrink-0 flex-col items-center gap-2"
          >
            <span
              className={`flex h-16 w-16 items-center justify-center rounded-full border-2 font-mono-num text-xs font-semibold transition-all ${
                selectedCategory === 'all'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-lg'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] group-hover:border-[var(--accent)]'
              }`}
            >
              All
            </span>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">{menu.length} items</span>
          </button>

          {categories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className="group flex shrink-0 flex-col items-center gap-2"
              >
                <span
                  className={`relative flex h-16 w-16 items-center justify-center rounded-full border-2 font-display text-xl transition-all ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-lg'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] group-hover:border-[var(--accent)]'
                  }`}
                >
                  {cat.chineseName}
                  <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--surface-alt)] font-mono-num text-[9px] font-semibold text-[var(--text)]">
                    {categoryCounts[cat.id] || 0}
                  </span>
                </span>
                <span className="max-w-[92px] truncate text-[11px] font-medium text-[var(--text-muted)]">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Dietary Filter + View Switcher */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-y border-[var(--border)] py-4">
          <div className="flex flex-wrap items-center gap-2">
            {DIETARY_FILTERS.map((tag) => {
              const active = dietary.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleDietary(tag)}
                  className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setOnlySeasonal((s) => !s)}
              className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-medium transition-colors ${
                onlySeasonal
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              Seasonal Only
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5">
              <button
                type="button"
                aria-label="Signature card view"
                onClick={() => setViewMode('signature')}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                  viewMode === 'signature' ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Compact horizontal view"
                onClick={() => setViewMode('compact')}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                  viewMode === 'compact' ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
            <select
              aria-label="Sort menu"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-9 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Results */}
        {filtered.length === 0 ? (
          <div className="mt-16 rounded-[36px] border border-[var(--border)] bg-[var(--surface)] py-20 text-center">
            <p className="font-display text-2xl">No dishes match your current filters</p>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Try clearing your search or dietary selection to view the full kitchen repertoire.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearch('');
                setDietary([]);
                setOnlySeasonal(false);
              }}
              className="mt-6 min-h-[44px] rounded-full bg-[var(--accent)] px-7 text-xs font-semibold text-[var(--accent-ink)]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-12 space-y-12">
            {showEditorialLead && (
              <EditorialFoodCard
                dish={filtered[0]}
                isFavorite={favorites.includes(filtered[0].id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectDish}
                onQuickAdd={onQuickAdd}
              />
            )}

            {viewMode === 'signature' ? (
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {remainingItems.map((dish, idx) => (
                  <SignatureFoodCard
                    key={dish.id}
                    dish={dish}
                    categoryName={categoryNameMap[dish.category]}
                    shape={CARD_SHAPES[idx % CARD_SHAPES.length]}
                    isFavorite={favorites.includes(dish.id)}
                    onToggleFavorite={onToggleFavorite}
                    onSelect={onSelectDish}
                    onQuickAdd={onQuickAdd}
                  />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {remainingItems.map((dish) => (
                  <CompactMenuCard
                    key={dish.id}
                    dish={dish}
                    onSelect={onSelectDish}
                    onQuickAdd={onQuickAdd}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
