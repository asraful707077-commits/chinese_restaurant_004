import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Plus } from 'lucide-react';
import type { AppRoute, CategoryMeta, CmsSiteConfig, MenuItem, RestaurantSettings, ReviewRecord } from '../types';
import { useTimeTheme } from '../lib/theme';
import { ThemeControl } from './ThemeControl';
import { DishMedia } from './DishPlateArt';
import { CircularTextRing, ConcentricRings } from './CircularElements';
import {
  EditorialFoodCard,
  ExperienceCard,
  PromotionalCard,
  SignatureFoodCard,
  TestimonialCard,
  type ExperienceItem,
  type PromoOffer,
  type TestimonialItem,
} from './Cards';

const HERO_IMAGE = '/src/assets/images/hero_dining_room_1797610729316.jpg';
const CHEF_IMAGE = '/src/assets/images/chef_portrait_1797610731605.jpg';
const DUCK_IMAGE = '/src/assets/images/dish_peking_duck_1797610730190.jpg';
const XLB_IMAGE = '/src/assets/images/dish_xiaolongbao_1797610730283.jpg';
const LOBSTER_IMAGE = '/src/assets/images/dish_lobster_noodles_1797610730336.jpg';
const MAPO_IMAGE = '/src/assets/images/dish_wagyu_mapo_1797610731232.jpg';

const RADIAL_PILLARS = [
  {
    id: 'smoke',
    glyph: '火',
    label: 'Orchard Smoke',
    detail: 'Heritage duck is air-dried for 48 hours and lacquered with maltose before roasting slowly over fragrant applewood embers.',
    angleDeg: -90,
  },
  {
    id: 'pastry',
    glyph: '褶',
    label: '18-Fold Pastry',
    detail: 'Every soup dumpling wrapper is rolled thin at the rim each morning and pleated precisely eighteen times to suspend rich crab-roe broth.',
    angleDeg: -30,
  },
  {
    id: 'broth',
    glyph: '汤',
    label: 'Clay Double-Boil',
    detail: 'Clear consommés rest inside lidded Yixing clay vessels for six gentle hours so matsutake aroma stays suspended and bright.',
    angleDeg: 30,
  },
  {
    id: 'ferment',
    glyph: '酿',
    label: '3-Year Ferment',
    detail: 'Our Mapo reduction layers aged Pixian broad bean paste with green Hanyuan peppercorns for perfume rather than brute heat.',
    angleDeg: 90,
  },
  {
    id: 'sea',
    glyph: '海',
    label: 'Coastal Harvest',
    detail: 'Wild turbot, live lobster, and abalone are finished simply with young ginger threads and cold-pressed peanut oil flashed hot.',
    angleDeg: 150,
  },
  {
    id: 'tea',
    glyph: '茶',
    label: 'Mountain Oolong',
    detail: 'Single-estate Phoenix honey orchid and West Lake Longjing leaves are steeped gongfu style to frame every course.',
    angleDeg: 210,
  },
];

const GALLERY_ITEMS = [
  { src: HERO_IMAGE, caption: 'Bamboo Courtyard Pavilion', detail: 'Daylight dining beside sculpted celadon', className: 'shape-organic-1 aspect-[4/5]' },
  { src: DUCK_IMAGE, caption: 'Applewood Carving Service', detail: 'Whole & half duck roasted nightly', className: 'rounded-full aspect-square' },
  { src: XLB_IMAGE, caption: 'Morning Steamer Craft', detail: 'Bamboo baskets folded to order', className: 'shape-organic-1 aspect-[4/3]' },
  { src: LOBSTER_IMAGE, caption: 'Wok-Seared Yi Mein', detail: 'High-heat scallion oil emulsion', className: 'shape-organic-2 aspect-[4/3]' },
  { src: MAPO_IMAGE, caption: 'Evening Stoneware Table', detail: 'A5 Wagyu folded into silken tofu', className: 'rounded-full aspect-square' },
  { src: CHEF_IMAGE, caption: 'Open Hearth Kitchen', detail: 'Led by Executive Chef Liang Wei', className: 'shape-asym aspect-[4/5]' },
];

const TESTIMONIALS: TestimonialItem[] = [
  {
    name: 'Eleanor Lin',
    initials: 'EL',
    role: 'Culinary Editor, Metropolitan Review',
    rating: 5,
    date: 'Nov 2026',
    orderedDish: 'Crab Roe Xiaolongbao & Phoenix Oolong',
    quote:
      'Qīnglín House treats wok heat and fermentation with the patience of a gallery. Every course arrives with remarkable clarity and warmth.',
    verified: true,
  },
  {
    name: 'David Halvorsen',
    initials: 'DH',
    role: 'Partner, Mercer Architecture Studio',
    rating: 5,
    date: 'Dec 2026',
    orderedDish: 'Orchard-Wood Peking Duck',
    quote:
      'We booked the courtyard for dim sum in morning light and returned at dusk for the Peking duck—both felt unmistakably cohesive yet distinct.',
    verified: true,
  },
  {
    name: 'Mei-Hua Tang',
    initials: 'MT',
    role: 'Collector & Regular Guest, SoHo',
    rating: 5,
    date: 'Dec 2026',
    orderedDish: 'Seared Wagyu Mapo Tofu',
    quote:
      'The Wagyu mapo balances fragrant green peppercorn without dulling the sweetness of the house tofu. Serene from first tea pour to dessert.',
    verified: true,
  },
];

interface HomePageProps {
  menu: MenuItem[];
  categories: CategoryMeta[];
  settings: RestaurantSettings;
  cms?: CmsSiteConfig | null;
  reviews?: ReviewRecord[];
  favorites: string[];
  onToggleFavorite: (dishId: string) => void;
  onNavigate: (route: AppRoute, categoryId?: string, section?: string) => void;
  onSelectDish: (dish: MenuItem) => void;
  onQuickAdd: (dish: MenuItem) => void;
}

export function HomePage({
  menu,
  categories,
  settings,
  cms,
  reviews,
  favorites,
  onToggleFavorite,
  onNavigate,
  onSelectDish,
  onQuickAdd,
}: HomePageProps) {
  const { meta, reducedMotion } = useTimeTheme();
  const [activePillarId, setActivePillarId] = useState(RADIAL_PILLARS[0].id);

  const secMap = useMemo(() => {
    const m: Record<string, NonNullable<CmsSiteConfig['homepageSections']>[number]> = {};
    for (const s of cms?.homepageSections || []) m[s.type] = s;
    return m;
  }, [cms?.homepageSections]);

  const isVisible = (type: string) => (secMap[type] ? secMap[type].visible : true);
  const heroSec = secMap.hero;
  const sigSec = secMap.signature_collection;
  const chefSec = secMap.chef_intro;
  const activeGallery = cms?.gallery?.filter((g) => g.visible).map((g) => ({
    src: g.src,
    caption: g.caption,
    detail: g.detail,
    className:
      g.shape === 'circle'
        ? 'rounded-full aspect-square'
        : g.shape === 'organic-1'
          ? 'shape-organic-1 aspect-[4/3]'
          : g.shape === 'organic-2'
            ? 'shape-organic-2 aspect-[4/3]'
            : g.shape === 'asym'
              ? 'shape-asym aspect-[4/5]'
              : 'rounded-[32px] aspect-[4/3]',
  })) || GALLERY_ITEMS;

  const activeTestimonials: TestimonialItem[] = cms?.testimonials?.length
    ? cms.testimonials.filter((t) => t.featured).map((t) => ({
        name: t.name,
        initials: t.initials,
        role: t.role,
        rating: t.rating,
        date: t.date,
        orderedDish: t.orderedDish,
        quote: t.quote,
        verified: t.verified,
      }))
    : reviews?.length
      ? reviews.slice(0, 3).map((r) => ({
          name: r.customerName,
          initials: r.customerName.slice(0, 2).toUpperCase(),
          role: 'Verified Guest',
          rating: r.rating,
          date: r.createdAt.slice(0, 10),
          orderedDish: r.dishName || 'Courtyard Tasting',
          quote: r.comment,
          verified: r.verified,
        }))
      : TESTIMONIALS;

  const featured = menu.filter((m) => m.featured && m.available);
  const heroPrimary = featured[0] || menu[0];
  const heroOrbitA = featured[1] || menu[1];
  const heroOrbitB = featured[2] || menu[2];
  const editorialLead = featured[0];
  const signatureRow = featured.slice(1, 4);

  const activePillar = RADIAL_PILLARS.find((p) => p.id === activePillarId) || RADIAL_PILLARS[0];

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of menu) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, [menu]);

  const categoryNameMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const promoOffers: PromoOffer[] = [
    {
      title: settings.promoBanner.headline || 'Autumn Harvest Privilege',
      description:
        settings.promoBanner.subtext ||
        'Take 15% off online orders over $60 across handmade dumplings, wok dishes, and chef signatures.',
      discountBadge: '15% OFF',
      validity: 'Valid Through Winter 2026',
      categories: 'All Online Orders · Pickup & Delivery',
      code: settings.promoBanner.couponCode || 'AUTUMN15',
      terms: 'Minimum order $60 before tax. Cannot combine with private salon buyouts.',
      ctaLabel: 'Order Menu',
      onCta: () => onNavigate('menu'),
    },
    {
      title: 'Courtyard First Delivery',
      description:
        'Enjoy $20 off your first dining house delivery of $100 or more, packaged in thermal stoneware-grade boxes.',
      discountBadge: '$20 OFF',
      validity: 'New Guest Welcome Offer',
      categories: 'Signature Collection · Family Sets',
      code: 'COURTYARD20',
      terms: 'Valid once per household on orders over $100. Free delivery over $95.',
      ctaLabel: 'Explore Signatures',
      onCta: () => onNavigate('menu', 'chefs-signature'),
    },
  ];

  const experiences: ExperienceItem[] = [
    {
      title: 'Courtyard Dining',
      subtitle: 'All-Day Table Service',
      description: 'Natural light by morning, glowing lanterns at dusk beside bamboo and sculpted celadon.',
      detail: '2–6 Guests',
      image: HERO_IMAGE,
      shape: 'asym',
      ctaLabel: 'Reserve',
      onCta: () => onNavigate('reserve'),
    },
    {
      title: 'The Jade Salon',
      subtitle: 'Private Dining Suite',
      description: 'Secluded banquet room tailored for celebrations, executive dinners, and custom whole-duck feasts.',
      detail: 'Up to 10 Guests',
      image: DUCK_IMAGE,
      shape: 'circle',
      ctaLabel: 'Inquire',
      onCta: () => onNavigate('story', undefined, 'contact'),
    },
    {
      title: 'Chef’s Tasting Table',
      subtitle: 'Guided Multi-Course',
      description: 'Seasonal progression plated steps from the hearth with single-estate mountain tea pairings.',
      detail: 'Nightly at 18:30',
      image: LOBSTER_IMAGE,
      shape: 'organic-1',
      ctaLabel: 'Book Seat',
      onCta: () => onNavigate('reserve'),
    },
    {
      title: 'Delivery & Takeaway',
      subtitle: 'Kitchen to Door',
      description: 'Hand-pleated dim sum and wok favorites carefully vented to preserve crispness and aroma.',
      detail: 'Free over $95',
      image: XLB_IMAGE,
      shape: 'organic-2',
      ctaLabel: 'Order Now',
      onCta: () => onNavigate('menu'),
    },
  ];

  return (
    <div className="theme-transition overflow-x-hidden">
      {/* 1. CIRCULAR-FIRST ART-DIRECTED HERO */}
      <section className="relative flex min-h-[96vh] w-full flex-col justify-between overflow-hidden bg-[#0c1312] text-white">
        <img
          src={heroSec?.image || HERO_IMAGE}
          alt="Qīnglín House contemporary dining room overlooking the bamboo courtyard"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
        />
        <div
          className="absolute inset-0 transition-all duration-700"
          style={{ background: 'var(--hero-scrim)' }}
          aria-hidden="true"
        />

        {/* Oversized Atmospheric Concentric Rings */}
        <ConcentricRings
          rings={4}
          className="absolute -top-28 -right-28 h-[760px] w-[760px] text-white/60"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-5 pt-32 pb-16 sm:px-8 lg:px-12">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Editorial Headline */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-4 py-1.5 text-xs font-medium text-white/90 backdrop-blur-md">
                {meta.heroEyebrow}
              </p>
              <h1 className="font-display mt-5 text-[clamp(2.8rem,5.4vw,4.9rem)] font-medium leading-[1.02] tracking-tight text-balance">
                {meta.heroHeadline}
              </h1>
              <p className="mt-6 max-w-lg text-base leading-relaxed text-white/85">
                {meta.heroSubline}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('reserve')}
                  className="group flex min-h-[52px] items-center gap-2.5 rounded-full bg-white px-8 text-xs font-semibold tracking-wide text-[#141d1a] shadow-xl transition-transform hover:scale-[1.03]"
                >
                  <span>Reserve a Table</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="flex min-h-[52px] items-center rounded-full border border-white/40 bg-white/10 px-8 text-xs font-semibold tracking-wide text-white backdrop-blur-md transition-colors hover:bg-white/20"
                >
                  Explore Menu
                </button>
              </div>
            </motion.div>

            {/* Right Multi-Layered Orbital Circular Food Composition */}
            {heroPrimary && (
              <div className="relative flex min-h-[380px] items-center justify-center sm:min-h-[460px] lg:col-span-6">
                {/* Rotating circular brand text halo */}
                <div className="pointer-events-none absolute flex items-center justify-center">
                  <CircularTextRing
                    size={410}
                    idSuffix="hero-orbit"
                    textColor="rgba(255,255,255,0.52)"
                    className="hidden sm:block"
                  />
                </div>

                {/* Main Central Circular Dish Medallion */}
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                  className="group relative z-10 w-[260px] rounded-full border border-white/30 bg-white/5 p-3 shadow-2xl backdrop-blur-sm sm:w-[310px]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectDish(heroPrimary)}
                    className="block w-full rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    <DishMedia dish={heroPrimary} shape="circle" aspectClass="aspect-square" />
                  </button>
                  <button
                    type="button"
                    onClick={() => (heroPrimary.customizations?.length ? onSelectDish(heroPrimary) : onQuickAdd(heroPrimary))}
                    aria-label={`Quick add ${heroPrimary.name}`}
                    className="absolute right-3 bottom-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#141d1a] shadow-xl transition-transform hover:scale-110"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </motion.div>

                {/* Overlapping Floating Circular Dish Thumbnail A */}
                {heroOrbitA && (
                  <button
                    type="button"
                    onClick={() => onSelectDish(heroOrbitA)}
                    className="absolute top-2 left-2 z-20 flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/40 bg-black/40 p-1 shadow-2xl backdrop-blur-sm transition-transform duration-300 hover:scale-110 sm:top-6 sm:left-6 sm:h-28 sm:w-28"
                    title={heroOrbitA.name}
                  >
                    <DishMedia dish={heroOrbitA} shape="circle" aspectClass="h-full w-full" />
                  </button>
                )}

                {/* Overlapping Floating Circular Dish Thumbnail B */}
                {heroOrbitB && (
                  <button
                    type="button"
                    onClick={() => onSelectDish(heroOrbitB)}
                    className="absolute right-2 bottom-2 z-20 flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/40 bg-black/40 p-1 shadow-2xl backdrop-blur-sm transition-transform duration-300 hover:scale-110 sm:right-6 sm:bottom-8 sm:h-28 sm:w-28"
                    title={heroOrbitB.name}
                  >
                    <DishMedia dish={heroOrbitB} shape="circle" aspectClass="h-full w-full" />
                  </button>
                )}

                {/* Circular Promotional Stamp */}
                <button
                  type="button"
                  onClick={() => onNavigate('home', undefined, 'offers')}
                  className="absolute top-6 right-2 z-20 flex h-20 w-20 flex-col items-center justify-center rounded-full bg-[var(--accent)] text-center text-[var(--accent-ink)] shadow-xl transition-transform hover:scale-105 sm:right-10 sm:h-24 sm:w-24"
                >
                  <span className="font-mono-num text-xs font-bold leading-tight">15% OFF</span>
                  <span className="text-[10px] opacity-85">AUTUMN15</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Atmospheric Theme Rail */}
        <div className="relative z-10 mx-auto mb-8 w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col items-start justify-between gap-4 rounded-[30px] border border-white/20 bg-black/30 px-5 py-3.5 backdrop-blur-xl sm:flex-row sm:items-center">
            <ThemeControl variant="overlay" />
            <p className="text-xs text-white/80">{meta.atmosphereNote}</p>
          </div>
        </div>

      </section>

      {/* 2. EDITORIAL FEATURED SPOTLIGHT + SIGNATURE FOOD CARDS */}
      {isVisible('signature_collection') && (
      <section
        id="signatures"
        className="theme-transition relative py-20 lg:py-28"
        style={{ backgroundImage: 'var(--atmosphere-tint)' }}
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="mb-12 flex flex-col items-start justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">{sigSec?.eyebrow || '01. Signature Collection'}</p>
              <h2 className="font-display mt-2 text-[clamp(2.1rem,3.8vw,3.3rem)] font-medium leading-tight text-balance">
                {sigSec?.title || 'Iconic Plates of the Courtyard'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="group flex shrink-0 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-xs font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <span>Full Menu ({menu.length} Dishes)</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {editorialLead && (
            <EditorialFoodCard
              dish={editorialLead}
              isFavorite={favorites.includes(editorialLead.id)}
              onToggleFavorite={onToggleFavorite}
              onSelect={onSelectDish}
              onQuickAdd={onQuickAdd}
            />
          )}

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {signatureRow.map((dish, idx) => (
              <SignatureFoodCard
                key={dish.id}
                dish={dish}
                categoryName={categoryNameMap[dish.category]}
                shape={idx === 0 ? 'circle' : idx === 1 ? 'organic-2' : 'organic-1'}
                isFavorite={favorites.includes(dish.id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectDish}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        </div>
      </section>
      )}

      {/* 3. INTERACTIVE RADIAL CULINARY PHILOSOPHY LAYOUT */}
      {isVisible('restaurant_story') && (
      <section className="theme-transition relative overflow-hidden bg-[var(--surface-alt)] py-20 lg:py-28">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-medium text-[var(--text-muted)]">02. Six Pillars of Craft</p>
            <h2 className="font-display mt-2 text-[clamp(2.1rem,3.6vw,3.2rem)] font-medium leading-tight">
              A Radial Study in Heat, Time, and Tea
            </h2>
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              Select any circular craft node around the hearth to inspect our kitchen discipline.
            </p>
          </div>

          {/* Desktop Radial Orbit */}
          <div className="relative mx-auto mt-14 hidden h-[520px] w-full max-w-[780px] items-center justify-center lg:flex">
            <ConcentricRings rings={4} className="absolute inset-0 h-full w-full text-[var(--accent)]" />

            {/* Central Circular Story Hub */}
            <div className="relative z-10 flex h-[260px] w-[260px] flex-col items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-7 text-center shadow-2xl">
              <span className="font-display text-4xl text-[var(--accent)]">{activePillar.glyph}</span>
              <h3 className="mt-2 font-display text-2xl font-semibold">{activePillar.label}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                {activePillar.detail}
              </p>
            </div>

            {/* 6 Orbiting Circular Nodes */}
            {RADIAL_PILLARS.map((pillar) => {
              const rad = (pillar.angleDeg * Math.PI) / 180;
              const rx = 250;
              const ry = 195;
              const x = Math.cos(rad) * rx;
              const y = Math.sin(rad) * ry;
              const active = pillar.id === activePillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setActivePillarId(pillar.id)}
                  style={{ transform: `translate(${x}px, ${y}px)` }}
                  className={`absolute z-20 flex h-24 w-24 flex-col items-center justify-center rounded-full border text-center transition-all duration-300 ${
                    active
                      ? 'scale-110 border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-xl'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:scale-105 hover:border-[var(--accent)]'
                  }`}
                >
                  <span className="font-display text-xl leading-none">{pillar.glyph}</span>
                  <span className="mt-1 px-2 text-[10px] font-semibold leading-tight">
                    {pillar.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Mobile/Tablet Clean Circular Grid */}
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:hidden">
            {RADIAL_PILLARS.map((p) => (
              <div key={p.id} className="flex items-start gap-4 rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] font-display text-2xl text-[var(--accent-ink)]">
                  {p.glyph}
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold">{p.label}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{p.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* 4. CIRCULAR FOOD CATEGORY EXPLORER */}
      {isVisible('food_categories') && (
      <section className="theme-transition py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="mb-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">03. Category Explorer</p>
              <h2 className="font-display mt-2 text-[clamp(2rem,3.4vw,3rem)] font-medium leading-tight">
                Twelve Circular Chapters
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-xs font-semibold hover:border-[var(--accent)]"
            >
              View All Dishes
            </button>
          </div>

          <div className="no-scrollbar -mx-5 flex gap-5 overflow-x-auto px-5 pb-4 sm:mx-0 sm:px-0">
            {categories.map((cat, idx) => {
              const dishWithPhoto = menu.find((m) => m.category === cat.id && m.image);
              const sizeClass = idx % 3 === 0 ? 'h-28 w-28' : 'h-24 w-24';
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onNavigate('menu', cat.id)}
                  className="group flex w-36 shrink-0 flex-col items-center text-center"
                >
                  <div
                    className={`relative flex items-center justify-center overflow-hidden rounded-full border-2 border-[var(--border)] bg-[var(--surface)] p-1.5 transition-all duration-300 group-hover:-translate-y-1.5 group-hover:border-[var(--accent)] group-hover:shadow-xl ${sizeClass}`}
                  >
                    {dishWithPhoto?.image ? (
                      <img
                        src={dishWithPhoto.image}
                        alt={cat.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full rounded-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center rounded-full bg-[var(--surface-alt)] font-display text-3xl text-[var(--accent)] transition-colors group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-ink)]">
                        {cat.chineseName}
                      </div>
                    )}
                    <span className="absolute right-0 bottom-0 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--text)] font-mono-num text-[10px] font-semibold text-[var(--bg)]">
                      {categoryCounts[cat.id] || 0}
                    </span>
                  </div>
                  <span className="mt-3 font-display text-lg font-semibold leading-tight group-hover:text-[var(--accent)]">
                    {cat.name}
                  </span>
                  <span className="mt-1 line-clamp-2 text-[11px] leading-snug text-[var(--text-muted)]">
                    {cat.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* 5. PROMOTIONAL CARDS */}
      {isVisible('promo_banner') && (
      <section id="offers" className="theme-transition bg-[var(--surface-alt)] py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="mb-10">
            <p className="text-xs font-medium text-[var(--text-muted)]">04. Seasonal Privileges</p>
            <h2 className="font-display mt-2 text-3xl font-medium sm:text-4xl">
              Current Offers & Dining Invitations
            </h2>
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            {promoOffers.map((offer) => (
              <PromotionalCard key={offer.title} offer={offer} />
            ))}
          </div>
        </div>
      </section>
      )}

      {/* 6. RESTAURANT EXPERIENCE CARDS */}
      {isVisible('featured_dishes') && (
      <section className="theme-transition py-20 lg:py-28">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-medium text-[var(--text-muted)]">05. Ways to Dine</p>
            <h2 className="font-display mt-2 text-3xl font-medium sm:text-4xl">
              Curated Hospitality Across Every Occasion
            </h2>
          </div>
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {experiences.map((exp) => (
              <ExperienceCard key={exp.title} item={exp} />
            ))}
          </div>
        </div>
      </section>
      )}

      {/* 7. CHEF PROFILE CARD (Concentric Rings + Circular Portrait) */}
      {isVisible('chef_intro') && (
      <section className="theme-transition relative overflow-hidden bg-[var(--surface-alt)] py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="relative overflow-hidden rounded-[44px] border border-[var(--border)] bg-[var(--surface)] p-7 sm:p-10 lg:p-14">
            <ConcentricRings rings={4} className="absolute -bottom-32 -left-32 h-[500px] w-[500px] text-[var(--accent)]" />
            <div className="relative z-10 grid items-center gap-12 lg:grid-cols-12">
              <div className="flex justify-center lg:col-span-5">
                <div className="relative">
                  <div className="overflow-hidden rounded-full border-4 border-[var(--surface-alt)] shadow-2xl">
                    <img
                      src={chefSec?.image || CHEF_IMAGE}
                      alt={chefSec?.title || 'Executive Chef Liang Wei'}
                      referrerPolicy="no-referrer"
                      className="aspect-square w-[280px] object-cover object-top sm:w-[320px]"
                    />
                  </div>
                  <div className="absolute -right-2 bottom-4 flex h-24 w-24 flex-col items-center justify-center rounded-full bg-[var(--accent)] text-center text-[var(--accent-ink)] shadow-xl">
                    <span className="font-mono-num text-lg font-bold leading-none">19+</span>
                    <span className="mt-1 text-[10px]">Years Craft</span>
                  </div>
                </div>
              </div>

              <div className="space-y-5 lg:col-span-7">
                <p className="text-xs font-semibold text-[var(--accent)]">{chefSec?.eyebrow || 'Executive Chef & Founder'}</p>
                <h2 className="font-display text-[clamp(2.2rem,3.6vw,3.4rem)] font-medium leading-tight">
                  {chefSec?.title || 'Liang Wei · 梁伟'}
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
                  {chefSec?.subtitle || 'Trained across Guangzhou dim sum halls and Suzhou banquet kitchens, Chef Liang champions quiet precision: long-simmered broths, minimal seasoning, and live orchard-wood fire.'}
                </p>
                <div className="grid gap-4 pt-2 sm:grid-cols-2">
                  <div className="rounded-[22px] bg-[var(--bg)] p-4 text-xs">
                    <span className="text-[var(--text-muted)]">Specialization</span>
                    <p className="mt-1 font-semibold">Cantonese Roasting & Huaiyang Knife Work</p>
                  </div>
                  <div className="rounded-[22px] bg-[var(--bg)] p-4 text-xs">
                    <span className="text-[var(--text-muted)]">Signature Creation</span>
                    <p className="mt-1 font-semibold">Orchard-Wood Peking Duck</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('story')}
                  className="mt-2 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[var(--accent)] px-7 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                >
                  <span>Read Chef’s Profile</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* 8. MIXED GALLERY & RICH TESTIMONIALS */}
      <section id="gallery" className="theme-transition py-20 lg:py-28">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          {isVisible('gallery') && (
          <>
          <div className="mb-12 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">06. Gallery & Impressions</p>
              <h2 className="font-display mt-2 text-3xl font-medium sm:text-4xl">
                Moments Around the Courtyard
              </h2>
            </div>
            <p className="text-xs text-[var(--text-muted)]">{settings.address} · {settings.city}</p>
          </div>

          <div className="grid items-center gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {activeGallery.map((item, idx) => (
              <figure key={item.caption} className={`group ${idx === 1 || idx === 4 ? 'mx-auto w-full max-w-[340px]' : ''}`}>
                <div className={`relative overflow-hidden bg-[var(--surface-alt)] shadow-md ${item.className}`}>
                  <img
                    src={item.src}
                    alt={item.caption}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/75 via-black/15 to-transparent p-6 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <p className="font-display text-xl font-semibold text-white">{item.caption}</p>
                    <p className="text-xs text-white/80">{item.detail}</p>
                  </div>
                </div>
              </figure>
            ))}
          </div>
          </>
          )}

          {/* Rich Verified Review Cards */}
          {isVisible('testimonials') && (
          <div className="mt-20 grid gap-7 md:grid-cols-3">
            {activeTestimonials.map((t, i) => (
              <TestimonialCard key={t.name} item={t} variant={i === 1 ? 'organic' : 'rounded'} />
            ))}
          </div>
          )}

          {/* Final Reservation Feature Panel */}
          <div className="shape-asym mt-16 flex flex-col items-start justify-between gap-8 border border-[var(--border)] bg-[var(--surface-alt)] p-8 sm:p-12 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h3 className="font-display text-3xl font-medium sm:text-4xl text-balance">
                Reserve Your Seat Beneath the Courtyard Lanterns
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
                Live availability across Courtyard, Main Hall, Tea Room, and Private Jade Salon seating.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('reserve')}
                className="flex min-h-[50px] items-center gap-2 rounded-full bg-[var(--accent)] px-8 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                <span>Reserve Now</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="flex min-h-[50px] items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-8 text-xs font-semibold hover:bg-[var(--surface-alt)]"
              >
                Order Online
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
