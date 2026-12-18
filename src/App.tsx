import { useCallback, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { TimeThemeProvider } from './lib/theme';
import { apiRequest } from './lib/api';
import type {
  AppRoute,
  CartItem,
  CategoryMeta,
  CmsSiteConfig,
  MenuItem,
  PublicUser,
  RestaurantSettings,
  ReviewRecord,
} from './types';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { MenuPage } from './components/MenuPage';
import { ReservePage } from './components/ReservePage';
import { StoryContactPage } from './components/StoryContactPage';
import { AccountPage } from './components/AccountPage';
import { AdminDashboard } from './components/AdminDashboard';
import { DishDetailModal } from './components/DishDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { SearchOverlay } from './components/SearchOverlay';
import { CircularScrollProgress } from './components/CircularElements';

const FALLBACK_SETTINGS: RestaurantSettings = {
  name: 'Qīnglín House',
  chineseName: '青林轩',
  tagline: 'Contemporary Cantonese & Huaiyang Dining House',
  address: '418 Mercer Courtyard, West SoHo',
  city: 'New York, NY 10012',
  phone: '+1 (212) 555-0194',
  email: 'reservations@qinglinhouse.com',
  currency: 'USD',
  taxRate: 0.08875,
  deliveryFee: 8,
  freeDeliveryThreshold: 95,
  hours: {
    morning: '08:00 – 11:30 (Dim Sum & Tea)',
    lunch: '12:00 – 16:30 (Courtyard Lunch)',
    evening: '17:00 – 22:30 (Evening Tasting)',
    weekend: '09:00 – 23:00 (All-Day Service)',
  },
  promoBanner: {
    enabled: false,
    headline: '',
    subtext: '',
  },
};

function AppShell({
  cms,
  onCmsChange,
}: {
  cms: CmsSiteConfig | null;
  onCmsChange: (next: CmsSiteConfig | null) => void;
}) {
  const [route, setRoute] = useState<AppRoute>('home');
  const [customSlug, setCustomSlug] = useState<string>('');
  const [menuCategory, setMenuCategory] = useState<string>('all');
  const [categories, setCategories] = useState<CategoryMeta[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings>(FALLBACK_SETTINGS);
  const [bootError, setBootError] = useState('');
  const [loading, setLoading] = useState(true);
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupDismissed, setPopupDismissed] = useState(false);

  const [user, setUser] = useState<PublicUser | null>(null);
  const [guestFavorites, setGuestFavorites] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('qinglin_favorites');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [toast, setToast] = useState('');

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await apiRequest<{
        categories: CategoryMeta[];
        menu: MenuItem[];
        settings: RestaurantSettings;
        cms?: CmsSiteConfig;
        reviews?: ReviewRecord[];
      }>('/api/bootstrap');
      setCategories(data.categories);
      setMenu(data.menu);
      setSettings(data.settings);
      if (data.cms) onCmsChange(data.cms);
      if (data.reviews) setReviews(data.reviews);
      setBootError('');
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Unable to reach the restaurant server.');
    } finally {
      setLoading(false);
    }
  }, [onCmsChange]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  // Sync SEO metadata from published CMS
  useEffect(() => {
    if (!cms?.seo) return;
    if (cms.seo.siteTitle) document.title = cms.seo.siteTitle;
    const desc = document.querySelector('meta[name="description"]');
    if (desc && cms.seo.siteDescription) desc.setAttribute('content', cms.seo.siteDescription);
  }, [cms?.seo]);

  // Promotional popup trigger
  useEffect(() => {
    if (!cms?.popup?.enabled || popupDismissed || route === 'admin' || loading) return;
    const timer = window.setTimeout(() => setPopupOpen(true), Math.max(1, cms.popup.delaySeconds || 5) * 1000);
    return () => window.clearTimeout(timer);
  }, [cms?.popup, popupDismissed, route, loading]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2400);
  };

  const navigate = (nextRoute: AppRoute, options?: { categoryId?: string; section?: string; slug?: string }) => {
    if (nextRoute === 'custom' && options?.slug) {
      setCustomSlug(options.slug);
    }
    setRoute(nextRoute);
    if (nextRoute === 'menu' && options?.categoryId !== undefined) {
      setMenuCategory(options.categoryId);
    } else if (nextRoute === 'menu' && !options?.categoryId) {
      setMenuCategory('all');
    }

    if (options?.section) {
      window.setTimeout(() => {
        const el = document.getElementById(options.section!);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 90);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (incoming: CartItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === incoming.cartKey);
      if (existing) {
        return prev.map((i) =>
          i.cartKey === incoming.cartKey
            ? { ...i, quantity: Math.min(30, i.quantity + incoming.quantity) }
            : i
        );
      }
      return [...prev, incoming];
    });
    showToast(`Added ${incoming.name} to bag`);
  };

  const handleQuickAdd = (dish: MenuItem) => {
    if (!dish.available) return;
    if (dish.customizations?.length) {
      setSelectedDish(dish);
      return;
    }
    handleAddToCart({
      cartKey: `${dish.id}::default`,
      menuItemId: dish.id,
      name: dish.name,
      unitPrice: dish.discountPrice ?? dish.price,
      quantity: 1,
      image: dish.image,
      artVariant: dish.artVariant,
      selectedOptions: {},
    });
  };

  const handleUpdateQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.cartKey === cartKey ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemoveItem = (cartKey: string) => {
    setCart((prev) => prev.filter((i) => i.cartKey !== cartKey));
  };

  const activeFavorites = user ? user.favorites : guestFavorites;

  const handleToggleFavorite = async (dishId: string) => {
    if (user) {
      try {
        const res = await apiRequest<{ user: PublicUser }>(`/api/account/favorites/${dishId}`, {
          method: 'POST',
        });
        setUser(res.user);
      } catch {
        // ignore quietly
      }
      return;
    }
    setGuestFavorites((prev) => {
      const next = prev.includes(dishId) ? prev.filter((id) => id !== dishId) : [...prev, dishId];
      try {
        window.localStorage.setItem('qinglin_favorites', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);
  const selectedCategoryName = useMemo(
    () => categories.find((c) => c.id === selectedDish?.category)?.name,
    [categories, selectedDish]
  );

  const activeCustomPage = useMemo(
    () => cms?.pages?.find((p) => p.slug === customSlug && p.published && p.visible),
    [cms?.pages, customSlug]
  );

  if (route === 'admin') {
    return (
      <AdminDashboard
        menu={menu}
        categories={categories}
        settings={settings}
        onExit={() => navigate('home')}
        onDataMutated={loadBootstrap}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] theme-transition">
      <Navbar
        route={route}
        onNavigate={navigate}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        restaurantName={cms?.navigation?.logoText || settings.name}
        tagline={cms?.navigation?.tagline || settings.tagline}
        navConfig={cms?.navigation}
        menu={menu}
        categories={categories}
        user={user}
        onSelectDish={setSelectedDish}
        onQuickAdd={handleQuickAdd}
      />

      {bootError && (
        <div className="mx-auto mt-24 max-w-4xl px-5">
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
            {bootError}
          </div>
        </div>
      )}

      <main>
        {loading ? (
          <div className="flex min-h-screen items-center justify-center">
            <div className="text-center">
              <div className="font-display text-3xl tracking-wide">{settings.name}</div>
              <p className="mt-2 text-xs text-[var(--text-muted)]">Preparing the courtyard…</p>
            </div>
          </div>
        ) : (
          <>
            {route === 'home' && (
              <HomePage
                menu={menu}
                categories={categories}
                settings={settings}
                cms={cms}
                reviews={reviews}
                favorites={activeFavorites}
                onToggleFavorite={handleToggleFavorite}
                onNavigate={(r, catId, section) => navigate(r, { categoryId: catId, section })}
                onSelectDish={setSelectedDish}
                onQuickAdd={handleQuickAdd}
              />
            )}
            {route === 'menu' && (
              <MenuPage
                key={menuCategory}
                menu={menu}
                categories={categories}
                initialCategory={menuCategory}
                favorites={activeFavorites}
                onToggleFavorite={handleToggleFavorite}
                onSelectDish={setSelectedDish}
                onQuickAdd={handleQuickAdd}
              />
            )}
            {route === 'reserve' && (
              <ReservePage
                settings={settings}
                user={user}
                onReservationCreated={(r) => showToast(`Reserved ${r.tableName} (${r.confirmationCode})`)}
              />
            )}
            {route === 'story' && <StoryContactPage settings={settings} cms={cms} />}
            {route === 'custom' && activeCustomPage && (
              <section className="mx-auto max-w-4xl px-5 pt-32 pb-20 sm:px-8">
                {activeCustomPage.heroImage && (
                  <img
                    src={activeCustomPage.heroImage}
                    alt={activeCustomPage.heroTitle}
                    className="mb-10 aspect-[16/9] w-full rounded-[36px] object-cover shadow-xl"
                  />
                )}
                <h1 className="font-display text-[clamp(2.4rem,4.5vw,3.8rem)] font-medium leading-tight">
                  {activeCustomPage.heroTitle || activeCustomPage.title}
                </h1>
                {activeCustomPage.heroSubtitle && (
                  <p className="mt-3 text-lg text-[var(--text-muted)]">{activeCustomPage.heroSubtitle}</p>
                )}
                <div className="mt-8 space-y-4 text-sm leading-relaxed text-[var(--text-muted)] whitespace-pre-line">
                  {activeCustomPage.body}
                </div>
              </section>
            )}
            {route === 'account' && (
              <AccountPage
                user={user}
                menu={menu}
                onAuthChange={setUser}
                onSelectDish={setSelectedDish}
                onToggleFavorite={handleToggleFavorite}
              />
            )}
          </>
        )}
      </main>

      <Footer settings={settings} footerConfig={cms?.footer} onNavigate={navigate} />

      <SearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        menu={menu}
        categories={categories}
        onSelectDish={setSelectedDish}
        onQuickAdd={handleQuickAdd}
        onSelectCategory={(catId) => navigate('menu', { categoryId: catId })}
      />

      <DishDetailModal
        dish={selectedDish}
        categoryName={selectedCategoryName}
        isFavorite={selectedDish ? activeFavorites.includes(selectedDish.id) : false}
        onToggleFavorite={handleToggleFavorite}
        onClose={() => setSelectedDish(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveItem}
        onClearCart={() => setCart([])}
        settings={settings}
        user={user}
        onOrderCreated={(o) => showToast(`Order ${o.orderNumber} confirmed`)}
      />

      <CircularScrollProgress />

      {popupOpen && cms?.popup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md overflow-hidden rounded-[36px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
            <button
              type="button"
              aria-label="Close offer"
              onClick={() => {
                setPopupOpen(false);
                setPopupDismissed(true);
              }}
              className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/65"
            >
              <X className="h-4 w-4" />
            </button>
            {cms.popup.image && (
              <img src={cms.popup.image} alt={cms.popup.title} className="h-48 w-full object-cover" />
            )}
            <div className="p-7 text-center">
              <h3 className="font-display text-3xl font-medium">{cms.popup.title}</h3>
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">{cms.popup.body}</p>
              {cms.popup.couponCode && (
                <div className="mt-4 inline-flex items-center rounded-full bg-[var(--surface-alt)] px-4 py-1.5 font-mono-num text-xs font-bold tracking-wider">
                  {cms.popup.couponCode}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setPopupOpen(false);
                  setPopupDismissed(true);
                  const target = (cms.popup.ctaTarget || 'menu') as AppRoute;
                  navigate(['home', 'menu', 'reserve', 'story', 'account'].includes(target) ? target : 'menu');
                }}
                className="mt-6 w-full rounded-full bg-[var(--accent)] px-6 py-3 text-xs font-semibold text-[var(--accent-ink)]"
              >
                {cms.popup.ctaLabel || 'Explore Menu'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--text)] px-6 py-2.5 text-xs font-medium text-[var(--bg)] shadow-xl lg:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [cms, setCms] = useState<CmsSiteConfig | null>(null);
  return (
    <TimeThemeProvider designConfig={cms?.design || null}>
      <AppShell cms={cms} onCmsChange={setCms} />
    </TimeThemeProvider>
  );
}
