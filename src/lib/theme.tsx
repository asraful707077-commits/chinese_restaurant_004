import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DesignConfig, ResolvedTimeTheme, TimeThemeMode } from '../types';

export interface ThemeMeta {
  key: ResolvedTimeTheme;
  label: string;
  windowLabel: string;
  serviceTitle: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubline: string;
  atmosphereNote: string;
  isDark: boolean;
}

export const THEME_META: Record<ResolvedTimeTheme, ThemeMeta> = {
  morning: {
    key: 'morning',
    label: 'Morning',
    windowLabel: '5:00 AM – 11:59 AM',
    serviceTitle: 'Dim Sum & Tea Service',
    heroEyebrow: 'Morning Courtyard · 08:00 – 11:30',
    heroHeadline: 'Steam, Porcelain, and Quiet First Light',
    heroSubline:
      'Eighteen-fold crab roe xiaolongbao, hand-rolled crystal har gow, and mountain oolongs steeped over sunlit celadon.',
    atmosphereNote: 'Fresh celadon dawn palette matched to morning light.',
    isDark: false,
  },
  afternoon: {
    key: 'afternoon',
    label: 'Afternoon',
    windowLabel: '12:00 PM – 4:59 PM',
    serviceTitle: 'Courtyard Lunch',
    heroEyebrow: 'Afternoon Table · 12:00 – 16:30',
    heroHeadline: 'Roaring Wok Heat in Sun-Washed Stone',
    heroSubline:
      'Vibrant seasonal greens, blistered lobster yi mein, and chilled botanicals built for unhurried midday conversation.',
    atmosphereNote: 'Warm travertine and persimmon palette matched to midday.',
    isDark: false,
  },
  evening: {
    key: 'evening',
    label: 'Evening',
    windowLabel: '5:00 PM – 7:59 PM',
    serviceTitle: 'Twilight Tasting',
    heroEyebrow: 'Evening Service · 17:00 – 19:59',
    heroHeadline: 'Amber Glaze, Wood Smoke, and Dusk',
    heroSubline:
      'Applewood-roasted Peking duck carved tableside alongside aged Shaoxing wine and soft copper lantern light.',
    atmosphereNote: 'Plum obsidian and amber copper palette matched to sunset.',
    isDark: true,
  },
  night: {
    key: 'night',
    label: 'Night',
    windowLabel: '8:00 PM – 4:59 AM',
    serviceTitle: 'Late Supper & Salon',
    heroEyebrow: 'Night Dining · 20:00 – Late',
    heroHeadline: 'Intimate Fire Under Midnight Jade',
    heroSubline:
      'Seared Wagyu mapo tofu, binchotan short rib, and rare single-estate tea poured beneath quiet brass light.',
    atmosphereNote: 'Deep emerald-obsidian and brass palette matched to night.',
    isDark: true,
  },
};

const STORAGE_KEY = 'qinglin_time_theme_mode';

function hourInWindow(hour: number, start: number, end: number): boolean {
  if (start <= end) return hour >= start && hour <= end;
  return hour >= start || hour <= end;
}

export function detectLocalTimeTheme(date = new Date(), design?: DesignConfig | null): ResolvedTimeTheme {
  const hour = date.getHours();
  if (design?.themes) {
    const keys: ResolvedTimeTheme[] = ['morning', 'afternoon', 'evening', 'night'];
    for (const k of keys) {
      const t = design.themes[k];
      if (t && hourInWindow(hour, t.scheduleStartHour, t.scheduleEndHour)) return k;
    }
  }
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

function readSavedMode(): TimeThemeMode {
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === 'auto' || val === 'morning' || val === 'afternoon' || val === 'evening' || val === 'night') {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

interface TimeThemeContextValue {
  mode: TimeThemeMode;
  resolved: ResolvedTimeTheme;
  meta: ThemeMeta;
  setMode: (next: TimeThemeMode) => void;
  reducedMotion: boolean;
  designConfig: DesignConfig | null;
}

const TimeThemeContext = createContext<TimeThemeContextValue | null>(null);

export function TimeThemeProvider({
  children,
  designConfig = null,
}: {
  children: ReactNode;
  designConfig?: DesignConfig | null;
}) {
  const [mode, setModeState] = useState<TimeThemeMode>(() =>
    typeof window !== 'undefined' ? readSavedMode() : 'auto'
  );
  const [clockTheme, setClockTheme] = useState<ResolvedTimeTheme>(() => detectLocalTimeTheme(new Date(), designConfig));
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const resolved: ResolvedTimeTheme = useMemo(() => {
    if (designConfig?.manualThemeOverride && mode === 'auto') {
      return designConfig.manualThemeOverride;
    }
    return mode === 'auto' ? clockTheme : mode;
  }, [designConfig?.manualThemeOverride, mode, clockTheme]);

  const meta: ThemeMeta = useMemo(() => {
    const base = THEME_META[resolved];
    const override = designConfig?.themes?.[resolved];
    if (!override) return base;
    return {
      ...base,
      heroEyebrow: override.heroEyebrow || base.heroEyebrow,
      heroHeadline: override.heroHeadline || base.heroHeadline,
      heroSubline: override.heroSubline || base.heroSubline,
      atmosphereNote: override.atmosphereNote || base.atmosphereNote,
      isDark: typeof override.isDark === 'boolean' ? override.isDark : base.isDark,
    };
  }, [resolved, designConfig]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches || designConfig?.components?.animationsEnabled === false);
    const handler = (e: MediaQueryListEvent) =>
      setReducedMotion(e.matches || designConfig?.components?.animationsEnabled === false);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [designConfig?.components?.animationsEnabled]);

  useEffect(() => {
    const refresh = () => setClockTheme(detectLocalTimeTheme(new Date(), designConfig));
    refresh();
    const interval = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [designConfig]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-time-theme', resolved);
    if (meta.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Apply published CMS theme CSS variables live onto :root
    const activePalette = designConfig?.themes?.[resolved];
    if (activePalette) {
      const accent = designConfig?.globalAccentOverride || activePalette.accent;
      root.style.setProperty('--bg', activePalette.bg);
      root.style.setProperty('--surface', activePalette.surface);
      root.style.setProperty('--surface-alt', activePalette.surfaceAlt);
      root.style.setProperty('--text', activePalette.text);
      root.style.setProperty('--text-muted', activePalette.textMuted);
      root.style.setProperty('--border', activePalette.border);
      root.style.setProperty('--primary', activePalette.primary);
      root.style.setProperty('--secondary', activePalette.secondary);
      root.style.setProperty('--accent', accent);
      root.style.setProperty('--accent-hover', activePalette.accentHover);
      root.style.setProperty('--accent-ink', activePalette.accentInk);
      root.style.setProperty('--highlight', activePalette.highlight);
      root.style.setProperty('--glass', activePalette.glass);
      const op = Math.max(0.2, Math.min(0.95, activePalette.heroOverlayOpacity ?? 0.78));
      root.style.setProperty(
        '--hero-scrim',
        `linear-gradient(105deg, rgba(12, 18, 16, ${op}) 0%, rgba(12, 18, 16, ${(op * 0.62).toFixed(2)}) 54%, rgba(12, 18, 16, ${(op * 0.28).toFixed(2)}) 100%)`
      );
    }

    const comp = designConfig?.components;
    if (comp) {
      root.style.setProperty('--radius-lg', `${Math.max(12, Math.min(48, comp.cardRadiusPx || 34))}px`);
      root.style.setProperty('--font-display', `'${comp.displayFont}', Georgia, serif`);
      root.style.setProperty('--font-body', `'${comp.bodyFont}', system-ui, sans-serif`);
      root.style.fontSize = `${Math.max(0.9, Math.min(1.15, comp.baseFontScale || 1)) * 100}%`;
    }
  }, [resolved, meta.isDark, designConfig]);

  const setMode = (next: TimeThemeMode) => {
    setModeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    if (next === 'auto') {
      setClockTheme(detectLocalTimeTheme(new Date(), designConfig));
    }
  };

  const value = useMemo(
    () => ({ mode, resolved, meta, setMode, reducedMotion, designConfig }),
    [mode, resolved, meta, reducedMotion, designConfig]
  );

  return <TimeThemeContext.Provider value={value}>{children}</TimeThemeContext.Provider>;
}

export function useTimeTheme(): TimeThemeContextValue {
  const ctx = useContext(TimeThemeContext);
  if (!ctx) throw new Error('useTimeTheme must be used inside TimeThemeProvider');
  return ctx;
}
