import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Eye,
  Flame,
  Heart,
  Plus,
  Sparkles,
  Star,
} from 'lucide-react';
import type { MenuItem } from '../types';
import { DishMedia, type DishShape } from './DishPlateArt';
import { CircularRatingBadge, ConcentricRings } from './CircularElements';
import { getDishMeta } from '../lib/dishMeta';

// ---------------------------------------------------------------------------
// 1. SIGNATURE FOOD CARD (Circular/organic photo, overlapping rating & discount rings)
// ---------------------------------------------------------------------------
interface DishCardProps {
  dish: MenuItem;
  categoryName?: string;
  isFavorite: boolean;
  shape?: DishShape;
  onToggleFavorite: (id: string) => void;
  onSelect: (dish: MenuItem) => void;
  onQuickAdd: (dish: MenuItem) => void;
}

export function SignatureFoodCard({
  dish,
  categoryName,
  isFavorite,
  shape = 'circle',
  onToggleFavorite,
  onSelect,
  onQuickAdd,
}: DishCardProps) {
  const meta = getDishMeta(dish);
  const isCircle = shape === 'circle';

  return (
    <article className="group relative flex flex-col rounded-[36px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
      <div className={`relative ${isCircle ? 'mx-auto w-full max-w-[300px]' : ''}`}>
        <button
          type="button"
          onClick={() => onSelect(dish)}
          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
        >
          <DishMedia
            dish={dish}
            shape={shape}
            aspectClass={isCircle ? 'aspect-square' : 'aspect-[4/3]'}
          />
        </button>

        {/* Top-left circular rating ring */}
        <div className="absolute -top-2 -left-2">
          <CircularRatingBadge rating={meta.rating} />
        </div>

        {/* Top-right circular favorite & discount badge */}
        <div className="absolute top-2 right-2 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(dish.id)}
            aria-label={isFavorite ? `Remove ${dish.name} from favorites` : `Save ${dish.name}`}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-transform hover:scale-110"
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-white' : ''}`} />
          </button>
          {meta.discountPercent != null && (
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--highlight)] font-mono-num text-[11px] font-bold text-white shadow-md">
              -{meta.discountPercent}%
            </div>
          )}
        </div>

        {/* Overlapping price capsule */}
        <div className="absolute -bottom-3 left-3 flex items-baseline gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 shadow-lg">
          <span className="font-mono-num text-sm font-semibold">
            ${(dish.discountPrice ?? dish.price).toFixed(2)}
          </span>
          {dish.discountPrice != null && (
            <span className="font-mono-num text-[11px] text-[var(--text-muted)] line-through">
              ${dish.price.toFixed(0)}
            </span>
          )}
        </div>

        {/* Floating circular quick-view + add controls */}
        <div className="absolute -bottom-3 right-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelect(dish)}
            aria-label={`Quick view ${dish.name}`}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-md transition-transform hover:scale-110"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!dish.available}
            onClick={() => (dish.customizations?.length ? onSelect(dish) : onQuickAdd(dish))}
            aria-label={`Add ${dish.name} to bag`}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] shadow-lg transition-transform hover:scale-110 hover:bg-[var(--accent-hover)] disabled:opacity-40"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="mt-8 flex flex-1 flex-col justify-between px-1">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
            <span className="font-semibold text-[var(--accent)]">
              {dish.featured ? 'Popular Signature' : dish.seasonal ? 'Seasonal Special' : categoryName || 'Menu'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{meta.reviewCount} reviews</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono-num">
              <Clock className="h-3 w-3" /> {dish.prepTimeMins}m
            </span>
          </div>

          <h3 className="mt-2 font-display text-2xl font-semibold leading-snug">
            <button type="button" onClick={() => onSelect(dish)} className="text-left hover:text-[var(--accent)]">
              {dish.name}
            </button>
          </h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
            {dish.description}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-[11px]">
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <span
                className={`h-2 w-2 rounded-full ${meta.isVeg ? 'bg-emerald-600' : 'bg-amber-700'}`}
                aria-hidden="true"
              />
              {meta.isVeg ? 'Veg' : dish.dietary[0] || 'House'}
            </span>
            {dish.spiceLevel > 0 && (
              <span className="inline-flex items-center">
                {Array.from({ length: dish.spiceLevel }).map((_, i) => (
                  <Flame key={i} className="h-3 w-3 text-[var(--highlight)]" />
                ))}
              </span>
            )}
          </div>
          <span className="truncate text-[var(--text-muted)]">{dish.chineseName}</span>
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// 2. PREMIUM EDITORIAL FEATURED FOOD CARD (Large horizontal asymmetric card)
// ---------------------------------------------------------------------------
export function EditorialFoodCard({
  dish,
  isFavorite,
  onToggleFavorite,
  onSelect,
  onQuickAdd,
  reversed = false,
}: DishCardProps & { reversed?: boolean }) {
  const meta = getDishMeta(dish);

  return (
    <article className="group relative overflow-hidden rounded-[44px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm transition-shadow hover:shadow-2xl sm:p-9 lg:p-11">
      <ConcentricRings
        rings={3}
        className={`absolute -top-24 h-[420px] w-[420px] text-[var(--accent)] ${
          reversed ? '-left-24' : '-right-24'
        }`}
      />

      <div className={`relative z-10 grid items-center gap-10 lg:grid-cols-12 ${reversed ? 'lg:flex-row-reverse' : ''}`}>
        <div className={`relative lg:col-span-5 ${reversed ? 'lg:order-2' : ''}`}>
          <div className="mx-auto max-w-[380px] rounded-full border border-[var(--border)] p-3">
            <button type="button" onClick={() => onSelect(dish)} className="block w-full">
              <DishMedia dish={dish} shape="circle" aspectClass="aspect-square" />
            </button>
          </div>
          <div className="absolute top-3 left-3">
            <CircularRatingBadge rating={meta.rating} />
          </div>
          <div className="absolute right-4 bottom-4 rounded-full bg-[var(--accent)] px-5 py-2 font-mono-num text-sm font-semibold text-[var(--accent-ink)] shadow-lg">
            ${(dish.discountPrice ?? dish.price).toFixed(2)}
          </div>
        </div>

        <div className={`space-y-5 lg:col-span-7 ${reversed ? 'lg:order-1' : ''}`}>
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-alt)] px-3.5 py-1.5 font-semibold text-[var(--accent)]">
              <Sparkles className="h-3.5 w-3.5" /> Chef’s Recommendation
            </span>
            <span className="text-[var(--text-muted)]">{dish.chineseName}</span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
            <span className="font-mono-num text-[var(--text-muted)]">{meta.reviewCount} verified notes</span>
          </div>

          <h3 className="font-display text-[clamp(2rem,3.4vw,3.1rem)] font-medium leading-[1.06] text-balance">
            {dish.name}
          </h3>

          <p className="max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
            {dish.description}
          </p>

          <div className="grid gap-4 rounded-[26px] bg-[var(--bg)] p-5 sm:grid-cols-3">
            <div>
              <p className="text-[11px] font-semibold text-[var(--text-muted)]">Technique</p>
              <p className="mt-1 text-xs font-medium">{meta.technique}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[var(--text-muted)]">Flavor Profile</p>
              <p className="mt-1 text-xs font-medium">{meta.flavorProfile}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[var(--text-muted)]">Key Ingredients</p>
              <p className="mt-1 text-xs font-medium">{dish.ingredients.slice(0, 3).join(', ')}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onSelect(dish)}
              className="group/btn flex min-h-[46px] items-center gap-2 rounded-full bg-[var(--accent)] px-7 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              <span>View Dish Details</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={() => (dish.customizations?.length ? onSelect(dish) : onQuickAdd(dish))}
              className="flex min-h-[46px] items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-6 text-xs font-semibold hover:bg-[var(--surface-alt)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add to Bag</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleFavorite(dish.id)}
              aria-label={isFavorite ? 'Remove favorite' : 'Save favorite'}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] hover:bg-[var(--surface-alt)]"
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-[var(--accent)] text-[var(--accent)]' : ''}`} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// 3. COMPACT MENU CARD (Horizontal space-efficient with circular thumb)
// ---------------------------------------------------------------------------
export function CompactMenuCard({
  dish,
  onSelect,
  onQuickAdd,
}: Omit<DishCardProps, 'isFavorite' | 'onToggleFavorite'>) {
  const meta = getDishMeta(dish);

  return (
    <article className="group flex items-center gap-4 rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-3.5 transition-all hover:border-[var(--accent)]/60 hover:shadow-md">
      <button type="button" onClick={() => onSelect(dish)} className="shrink-0">
        <DishMedia dish={dish} shape="circle" aspectClass="h-20 w-20 sm:h-22 sm:w-22" />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
          <span
            className={`h-2 w-2 rounded-full ${meta.isVeg ? 'bg-emerald-600' : 'bg-amber-700'}`}
            title={meta.isVeg ? 'Vegetarian' : 'Non-vegetarian'}
          />
          <span className="font-mono-num">{dish.prepTimeMins}m</span>
          {dish.spiceLevel > 0 && (
            <span className="inline-flex items-center">
              {Array.from({ length: dish.spiceLevel }).map((_, i) => (
                <Flame key={i} className="h-3 w-3 text-[var(--highlight)]" />
              ))}
            </span>
          )}
          {!dish.available && <span className="font-semibold text-rose-600">Sold out</span>}
        </div>
        <h3 className="mt-0.5 truncate font-display text-xl font-semibold">
          <button type="button" onClick={() => onSelect(dish)} className="hover:text-[var(--accent)]">
            {dish.name}
          </button>
        </h3>
        <p className="line-clamp-1 text-xs text-[var(--text-muted)]">{dish.description}</p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span className="font-mono-num text-xs font-semibold">
            ${(dish.discountPrice ?? dish.price).toFixed(2)}
            {dish.discountPrice != null && (
              <span className="ml-1.5 text-[var(--text-muted)] line-through">${dish.price.toFixed(0)}</span>
            )}
          </span>
        </div>
      </div>

      <button
        type="button"
        disabled={!dish.available}
        aria-label={`Add ${dish.name}`}
        onClick={() => (dish.customizations?.length ? onSelect(dish) : onQuickAdd(dish))}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] transition-transform hover:scale-110 disabled:opacity-40"
      >
        <Plus className="h-4 w-4" />
      </button>
    </article>
  );
}

// ---------------------------------------------------------------------------
// 4. PROMOTIONAL CARD (Circular discount stamp + copyable code + terms)
// ---------------------------------------------------------------------------
export interface PromoOffer {
  title: string;
  description: string;
  discountBadge: string;
  validity: string;
  categories: string;
  code?: string;
  terms: string;
  ctaLabel: string;
  onCta: () => void;
}

export function PromotionalCard({ offer }: { offer: PromoOffer }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!offer.code) return;
    navigator.clipboard?.writeText(offer.code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="relative flex flex-col justify-between overflow-hidden rounded-[38px] border border-[var(--border)] bg-[var(--surface)] p-7 shadow-sm sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-[var(--accent)]">{offer.validity}</p>
          <h3 className="font-display text-3xl font-semibold leading-tight">{offer.title}</h3>
        </div>
        <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full bg-[var(--accent)] text-center text-[var(--accent-ink)] shadow-lg">
          <span className="font-mono-num text-sm font-bold leading-none">{offer.discountBadge}</span>
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-[var(--text-muted)]">{offer.description}</p>
      <p className="mt-2 text-xs text-[var(--text-muted)]">Applies to: {offer.categories}</p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
        {offer.code ? (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-full border border-dashed border-[var(--accent)] bg-[var(--surface-alt)] px-4 py-2 font-mono-num text-xs font-semibold text-[var(--accent)] hover:opacity-85"
          >
            <span>{offer.code}</span>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">{offer.terms}</span>
        )}
        <button
          type="button"
          onClick={offer.onCta}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-5 py-2.5 text-xs font-semibold text-[var(--bg)] hover:opacity-90"
        >
          <span>{offer.ctaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
      {offer.code && <p className="mt-2.5 text-[11px] text-[var(--text-muted)]">{offer.terms}</p>}
    </article>
  );
}

// ---------------------------------------------------------------------------
// 5. EXPERIENCE CARD (Private Dining, Chef's Counter, Delivery, Catering)
// ---------------------------------------------------------------------------
export interface ExperienceItem {
  title: string;
  subtitle: string;
  description: string;
  detail: string;
  image: string;
  shape: DishShape;
  ctaLabel: string;
  onCta: () => void;
}

export function ExperienceCard({ item }: { item: ExperienceItem }) {
  const shapeClass =
    item.shape === 'circle'
      ? 'rounded-full aspect-square'
      : item.shape === 'asym'
        ? 'shape-asym aspect-[4/3]'
        : item.shape === 'organic-1'
          ? 'shape-organic-1 aspect-[4/3]'
          : item.shape === 'rounded'
            ? 'rounded-[28px] aspect-[4/3]'
            : 'shape-organic-2 aspect-[4/3]';

  return (
    <article className="group flex flex-col rounded-[34px] border border-[var(--border)] bg-[var(--surface)] p-4 transition-all hover:-translate-y-1 hover:shadow-xl">
      <div className={`mx-auto w-full overflow-hidden bg-[var(--surface-alt)] ${item.shape === 'circle' ? 'max-w-[230px]' : ''} ${shapeClass}`}>
        <img
          src={item.image}
          alt={item.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>
      <div className="mt-5 flex flex-1 flex-col justify-between px-2 pb-2">
        <div>
          <p className="text-[11px] font-semibold text-[var(--accent)]">{item.subtitle}</p>
          <h3 className="mt-1 font-display text-2xl font-semibold">{item.title}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">{item.description}</p>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
          <span className="text-[11px] text-[var(--text-muted)]">{item.detail}</span>
          <button
            type="button"
            onClick={item.onCta}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface-alt)] px-3.5 py-1.5 text-[11px] font-semibold hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
          >
            <span>{item.ctaLabel}</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// 6. CUSTOMER REVIEW CARD (Circular avatar, rating stars, dish, verified tag)
// ---------------------------------------------------------------------------
export interface TestimonialItem {
  name: string;
  initials: string;
  role: string;
  rating: number;
  date: string;
  orderedDish: string;
  quote: string;
  verified: boolean;
}

export function TestimonialCard({ item, variant = 'rounded' }: { item: TestimonialItem; variant?: 'rounded' | 'organic' }) {
  return (
    <figure
      className={`flex flex-col justify-between gap-5 border border-[var(--border)] bg-[var(--surface)] p-7 ${
        variant === 'organic' ? 'shape-organic-2' : 'rounded-[34px]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 text-[var(--accent)]" aria-label={`${item.rating} out of 5 stars`}>
          {Array.from({ length: item.rating }).map((_, i) => (
            <Star key={i} className="h-3.5 w-3.5 fill-current" />
          ))}
        </div>
        <span className="font-mono-num text-[11px] text-[var(--text-muted)]">{item.date}</span>
      </div>

      <blockquote className="font-display text-xl leading-relaxed text-[var(--text)]">
        “{item.quote}”
      </blockquote>

      <div className="space-y-3 border-t border-[var(--border)] pt-4">
        <p className="text-[11px] text-[var(--text-muted)]">
          Ordered: <span className="font-medium text-[var(--text)]">{item.orderedDish}</span>
        </p>
        <figcaption className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] font-display text-base font-semibold text-[var(--accent)]">
            {item.initials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="truncate">{item.name}</span>
              {item.verified && (
                <span className="text-[10px] font-medium text-[var(--accent)]">Verified</span>
              )}
            </div>
            <div className="truncate text-[11px] text-[var(--text-muted)]">{item.role}</div>
          </div>
        </figcaption>
      </div>
    </figure>
  );
}
