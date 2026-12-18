import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  CloudSun,
  Home,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Sun,
  Sunset,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { AppRoute, CategoryMeta, MenuItem, NavigationConfig, PublicUser } from '../types';
import { ThemeControl } from './ThemeControl';
import { DishMedia } from './DishPlateArt';
import { useTimeTheme } from '../lib/theme';

interface NavbarProps {
  route: AppRoute;
  onNavigate: (route: AppRoute, options?: { categoryId?: string; section?: string; slug?: string }) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenSearch: () => void;
  restaurantName: string;
  tagline: string;
  navConfig?: NavigationConfig;
  menu: MenuItem[];
  categories: CategoryMeta[];
  user: PublicUser | null;
  onSelectDish: (dish: MenuItem) => void;
  onQuickAdd: (dish: MenuItem) => void;
}

function BrandSeal({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={`transition-transform duration-500 ease-out group-hover:rotate-12 ${className}`}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="1.25" opacity="0.5" />
      <circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="20" cy="20" r="6" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.65" />
      <circle cx="20" cy="20" r="2.5" fill="currentColor" />
      <line x1="2" y1="20" x2="7" y2="20" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
      <line x1="33" y1="20" x2="38" y2="20" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

export function Navbar({
  route,
  onNavigate,
  cartCount,
  onOpenCart,
  onOpenSearch,
  restaurantName,
  tagline,
  navConfig,
  menu,
  categories,
  user,
  onSelectDish,
  onQuickAdd,
}: NavbarProps) {
  const { resolved, reducedMotion } = useTimeTheme();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const lastScrollY = useRef(0);
  const headerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 36);
      const anyOpen = megaOpen || themeOpen || accountOpen || mobileOpen;
      if (!anyOpen && y > 220 && y > lastScrollY.current + 6) {
        setHidden(true);
      } else if (y < lastScrollY.current - 6 || y < 120) {
        setHidden(false);
      }
      lastScrollY.current = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [megaOpen, themeOpen, accountOpen, mobileOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
        setThemeOpen(false);
        setAccountOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setThemeOpen(false);
        setAccountOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const isHeroGlass = route === 'home' && !scrolled && !megaOpen && !mobileOpen;
  const featuredMega = menu.filter((m) => m.featured && m.available).slice(0, 2);

  const ThemeIcon =
    resolved === 'morning'
      ? Sun
      : resolved === 'afternoon'
        ? CloudSun
        : resolved === 'evening'
          ? Sunset
          : Moon;

  const go = (target: AppRoute, options?: { categoryId?: string; section?: string }) => {
    setMegaOpen(false);
    setThemeOpen(false);
    setAccountOpen(false);
    setMobileOpen(false);
    onNavigate(target, options);
  };

  const navLinks: { id: string; label: string; active: boolean; onClick: () => void; hasMega?: boolean }[] =
    navConfig?.items?.length
      ? [...navConfig.items]
          .filter((item) => item.visible)
          .sort((a, b) => a.order - b.order)
          .map((item) => {
            const r = item.route as AppRoute;
            const isStd = ['home', 'menu', 'reserve', 'story', 'account', 'admin'].includes(r);
            return {
              id: item.id,
              label: item.label,
              hasMega: item.hasMegaMenu,
              active: item.hasMegaMenu ? route === 'menu' || megaOpen : isStd && !item.section && route === r && !megaOpen,
              onClick: () => {
                if (item.hasMegaMenu) {
                  setMegaOpen((v) => !v);
                } else if (isStd) {
                  go(r, item.section ? { section: item.section } : undefined);
                } else {
                  setMegaOpen(false);
                  setThemeOpen(false);
                  setAccountOpen(false);
                  setMobileOpen(false);
                  onNavigate('custom', { slug: item.route });
                }
              },
            };
          })
      : [
          { id: 'home', label: 'Home', active: route === 'home' && !megaOpen, onClick: () => go('home') },
          { id: 'menu', label: 'Menu', active: route === 'menu' || megaOpen, onClick: () => setMegaOpen((v) => !v), hasMega: true },
          { id: 'story', label: 'Story', active: route === 'story', onClick: () => go('story') },
          { id: 'offers', label: 'Offers', active: false, onClick: () => go('home', { section: 'offers' }) },
          { id: 'gallery', label: 'Gallery', active: false, onClick: () => go('home', { section: 'gallery' }) },
          { id: 'contact', label: 'Contact', active: false, onClick: () => go('story', { section: 'contact' }) },
        ];

  const pillSurfaceClass = isHeroGlass
    ? 'border-white/25 bg-black/28 text-white shadow-[0_14px_40px_rgba(0,0,0,0.28)] backdrop-blur-xl'
    : 'border-[var(--border)] surface-glass text-[var(--text)] shadow-[0_12px_36px_rgba(0,0,0,0.12)]';

  const circleBtnClass = isHeroGlass
    ? 'border-white/25 bg-white/10 text-white hover:bg-white/25'
    : 'border-[var(--border)] bg-[var(--surface)]/80 text-[var(--text)] hover:bg-[var(--surface-alt)]';

  return (
    <>
      {/* Desktop Floating Capsule Header */}
      <div
        ref={headerRef}
        className={`fixed top-0 right-0 left-0 z-40 px-3 pt-3 transition-transform duration-300 ease-out sm:px-6 sm:pt-4 ${
          hidden ? '-translate-y-28' : 'translate-y-0'
        }`}
      >
        <header
          className={`mx-auto flex h-[62px] max-w-[1400px] items-center justify-between gap-4 rounded-full border px-3 transition-all duration-300 sm:h-[68px] sm:px-5 ${pillSurfaceClass}`}
        >
          {/* Left: Custom Logo + Brand Name + Micro Tagline */}
          <button
            type="button"
            onClick={() => go('home')}
            className="group flex shrink-0 items-center gap-2.5 pl-1 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
          >
            <BrandSeal className="h-9 w-9 shrink-0" />
            <span className="flex flex-col leading-none">
              <span className="font-display whitespace-nowrap text-xl font-semibold tracking-tight sm:text-[22px]">
                {restaurantName}
              </span>
              <span
                className={`mt-0.5 hidden whitespace-nowrap text-[10px] tracking-[0.06em] sm:block ${
                  isHeroGlass ? 'text-white/75' : 'text-[var(--text-muted)]'
                }`}
              >
                {tagline.split('&')[0].trim()} · Huaiyang
              </span>
            </span>
          </button>

          {/* Center: Single-line Capsule Nav with Animated Pill Active Indicator */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {navLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-expanded={item.hasMega ? megaOpen : undefined}
                onClick={item.onClick}
                className={`relative flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                  isHeroGlass
                    ? item.active
                      ? 'text-[#141a18]'
                      : 'text-white/85 hover:text-white'
                    : item.active
                      ? 'text-[var(--accent-ink)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {item.active && (
                  <motion.span
                    layoutId={reducedMotion ? undefined : 'navActiveCapsule'}
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={`absolute inset-0 rounded-full ${
                      isHeroGlass ? 'bg-white' : 'bg-[var(--accent)]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
                {item.hasMega && (
                  <ChevronDown
                    className={`relative z-10 h-3 w-3 transition-transform duration-200 ${
                      megaOpen ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </button>
            ))}
          </nav>

          {/* Right: Circular Interactive Utility Controls + Capsule Reserve CTA */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Search Overlay Trigger */}
            <button
              type="button"
              onClick={() => {
                setMegaOpen(false);
                setThemeOpen(false);
                setAccountOpen(false);
                onOpenSearch();
              }}
              aria-label="Search menu"
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${circleBtnClass}`}
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Theme Selector Popover (Desktop) */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setThemeOpen((v) => !v);
                  setMegaOpen(false);
                  setAccountOpen(false);
                }}
                aria-label="Change time-of-day atmosphere"
                aria-expanded={themeOpen}
                className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${circleBtnClass}`}
              >
                <ThemeIcon className="h-4 w-4" />
              </button>

              <AnimatePresence>
                {themeOpen && (
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 mt-3 w-max rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--text)] shadow-2xl"
                  >
                    <p className="mb-2.5 px-1 text-xs font-semibold text-[var(--text-muted)]">
                      Dining Atmosphere
                    </p>
                    <ThemeControl />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Account Dropdown (Desktop) */}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((v) => !v);
                  setMegaOpen(false);
                  setThemeOpen(false);
                }}
                aria-label="Account menu"
                aria-expanded={accountOpen}
                className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${circleBtnClass}`}
              >
                <User className="h-4 w-4" />
              </button>

              <AnimatePresence>
                {accountOpen && (
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 mt-3 w-56 overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--text)] shadow-2xl"
                  >
                    <div className="border-b border-[var(--border)] px-3 py-2.5">
                      <p className="truncate text-xs font-semibold">
                        {user ? user.name : 'Guest Account'}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {user ? user.email : 'Orders, favorites & profile'}
                      </p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => go('account')}
                        className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-medium hover:bg-[var(--surface-alt)]"
                      >
                        <User className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        <span>{user ? 'My Profile & Orders' : 'Sign In / Register'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => go('reserve')}
                        className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-medium hover:bg-[var(--surface-alt)]"
                      >
                        <CalendarDays className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        <span>My Reservations</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => go('admin')}
                        className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-medium hover:bg-[var(--surface-alt)]"
                      >
                        <Settings className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        <span>Management Portal</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Cart Capsule */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open order bag (${cartCount} items)`}
              className={`relative hidden h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors sm:flex ${circleBtnClass}`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="font-mono-num">{cartCount}</span>
            </button>

            {/* Primary Reserve Capsule CTA */}
            <button
              type="button"
              onClick={() => go('reserve')}
              className={`hidden h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-5 text-xs font-semibold tracking-wide transition-all duration-200 hover:scale-[1.02] md:flex ${
                isHeroGlass
                  ? 'bg-white text-[#141a18] hover:bg-white/90'
                  : 'bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]'
              }`}
            >
              <span>Reserve</span>
            </button>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className={`flex h-10 w-10 items-center justify-center rounded-full border lg:hidden ${circleBtnClass}`}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Rich Editorial Mega Menu Panel */}
        <AnimatePresence>
          {megaOpen && (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.99 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto mt-3 hidden max-w-[1260px] overflow-hidden rounded-[36px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-2xl lg:block"
            >
              <div className="grid grid-cols-12 gap-8 p-7">
                {/* Left: 12 Culinary Chapters */}
                <div className="col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-xs font-semibold text-[var(--text-muted)]">
                      Explore Twelve Culinary Chapters
                    </p>
                    <button
                      type="button"
                      onClick={() => go('menu', { categoryId: 'all' })}
                      className="flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
                    >
                      <span>View Full Menu</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => go('menu', { categoryId: cat.id })}
                        className="group flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--surface-alt)]"
                      >
                        <span className="flex items-baseline gap-2.5">
                          <span className="font-display text-lg font-semibold group-hover:text-[var(--accent)]">
                            {cat.name}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">{cat.chineseName}</span>
                        </span>
                        <ArrowRight className="h-3 w-3 text-[var(--text-muted)] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right: Sculptural Signature Spotlights */}
                <div className="col-span-5 flex flex-col justify-between rounded-[28px] bg-[var(--surface-alt)] p-5">
                  <p className="mb-3 text-xs font-semibold text-[var(--text-muted)]">
                    Signature Highlights
                  </p>
                  <div className="space-y-3">
                    {featuredMega.map((dish, i) => (
                      <div
                        key={dish.id}
                        className="group flex items-center gap-4 rounded-[22px] bg-[var(--surface)] p-2.5 transition-shadow hover:shadow-md"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setMegaOpen(false);
                            onSelectDish(dish);
                          }}
                          className="shrink-0"
                        >
                          <DishMedia
                            dish={dish}
                            shape={i === 0 ? 'organic-1' : 'circle'}
                            aspectClass="h-20 w-20"
                          />
                        </button>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => {
                              setMegaOpen(false);
                              onSelectDish(dish);
                            }}
                            className="block truncate font-display text-lg font-semibold hover:text-[var(--accent)]"
                          >
                            {dish.name}
                          </button>
                          <p className="text-[11px] text-[var(--text-muted)]">{dish.chineseName}</p>
                          <p className="font-mono-num mt-0.5 text-xs font-semibold">
                            ${(dish.discountPrice ?? dish.price).toFixed(2)}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Add ${dish.name}`}
                          onClick={() => {
                            if (dish.customizations?.length) {
                              setMegaOpen(false);
                              onSelectDish(dish);
                            } else {
                              onQuickAdd(dish);
                            }
                          }}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] hover:scale-105"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Full-Screen Mobile Editorial Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -14 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto bg-[var(--bg)] px-6 pt-24 pb-28 text-[var(--text)] lg:hidden"
          >
            <nav className="flex flex-col gap-2" aria-label="Mobile menu">
              {[
                { label: 'Home', action: () => go('home') },
                { label: 'Dining Menu', action: () => go('menu', { categoryId: 'all' }) },
                { label: 'Signature Dishes', action: () => go('home', { section: 'signatures' }) },
                { label: 'Special Offers', action: () => go('home', { section: 'offers' }) },
                { label: 'Atmosphere Gallery', action: () => go('home', { section: 'gallery' }) },
                { label: 'Our Story & Chef', action: () => go('story') },
                { label: 'Reservations', action: () => go('reserve') },
                { label: 'Contact', action: () => go('story', { section: 'contact' }) },
                { label: user ? 'My Account' : 'Sign In', action: () => go('account') },
                { label: 'Management Portal', action: () => go('admin') },
              ].map((item, idx) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="flex min-h-[50px] items-center justify-between rounded-full border border-transparent px-4 text-left transition-colors hover:border-[var(--border)] hover:bg-[var(--surface-alt)]"
                >
                  <span className="font-display text-2xl font-medium">{item.label}</span>
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </button>
              ))}
            </nav>

            <div className="mt-8 space-y-3 rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5">
              <p className="text-xs font-semibold text-[var(--text-muted)]">Time-of-Day Atmosphere</p>
              <ThemeControl compact />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Floating Capsule Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed right-3 bottom-3 left-3 z-40 mx-auto flex h-[56px] max-w-md items-center justify-around rounded-full border border-[var(--border)] surface-glass px-2 shadow-[0_14px_38px_rgba(0,0,0,0.22)] lg:hidden"
      >
        {[
          { id: 'home' as const, label: 'Home', icon: Home, active: route === 'home', onClick: () => go('home') },
          { id: 'menu' as const, label: 'Menu', icon: UtensilsCrossed, active: route === 'menu', onClick: () => go('menu', { categoryId: 'all' }) },
          { id: 'reserve' as const, label: 'Reserve', icon: CalendarDays, active: route === 'reserve', onClick: () => go('reserve') },
          { id: 'bag' as const, label: `Bag${cartCount ? ` (${cartCount})` : ''}`, icon: ShoppingBag, active: false, onClick: onOpenCart },
          { id: 'account' as const, label: 'Account', icon: User, active: route === 'account', onClick: () => go('account') },
        ].map(({ id, label, icon: Icon, active, onClick }) => (
          <button
            key={id}
            type="button"
            onClick={onClick}
            className={`flex h-10 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold transition-colors ${
              active
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className={active || id === 'bag' ? 'inline' : 'hidden sm:inline'}>{label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
