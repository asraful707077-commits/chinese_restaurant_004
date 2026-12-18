import { useState } from 'react';
import { Check, Palette, RotateCcw } from 'lucide-react';
import type { CmsSiteConfig, ComponentAppearanceConfig, ResolvedTimeTheme, ThemePaletteConfig } from '../../types';
import { AdminPanelCard } from './adminNav';

const PRESET_PALETTES: { name: string; accent: string; primary: string; bg: string }[] = [
  { name: 'Celadon Dawn', accent: '#214d43', primary: '#1e433b', bg: '#f4f6f3' },
  { name: 'Persimmon Stone', accent: '#a64a2e', primary: '#2e4034', bg: '#f5f1ea' },
  { name: 'Amber Dusk', accent: '#c98956', primary: '#e7d1ba', bg: '#1c1419' },
  { name: 'Midnight Jade', accent: '#caa463', primary: '#d6b57c', bg: '#0b1211' },
  { name: 'Ink & Porcelain', accent: '#2c4c5b', primary: '#1a2830', bg: '#f3f5f7' },
];

interface DesignStudioProps {
  section: string;
  dark: boolean;
  draft: CmsSiteConfig;
  hasUnpublishedChanges: boolean;
  onUpdateDraft: (next: CmsSiteConfig) => Promise<void>;
  onPublish: (label: string) => Promise<void>;
  onResetTheme: (key: ResolvedTimeTheme | 'all') => Promise<void>;
}

export function DesignStudioModule({
  section,
  dark,
  draft,
  hasUnpublishedChanges,
  onUpdateDraft,
  onPublish,
  onResetTheme,
}: DesignStudioProps) {
  const initialTheme: ResolvedTimeTheme =
    section === 'theme-morning'
      ? 'morning'
      : section === 'theme-afternoon'
        ? 'afternoon'
        : section === 'theme-evening'
          ? 'evening'
          : section === 'theme-night'
            ? 'night'
            : 'morning';

  const [activeTheme, setActiveTheme] = useState<ResolvedTimeTheme>(initialTheme);
  const [notice, setNotice] = useState('');

  const flash = (m: string) => {
    setNotice(m);
    window.setTimeout(() => setNotice(''), 2500);
  };

  const currentThemeKey: ResolvedTimeTheme =
    section === 'theme-morning'
      ? 'morning'
      : section === 'theme-afternoon'
        ? 'afternoon'
        : section === 'theme-evening'
          ? 'evening'
          : section === 'theme-night'
            ? 'night'
            : activeTheme;

  const palette = draft.design.themes[currentThemeKey];
  const comp = draft.design.components;

  const patchTheme = (patch: Partial<ThemePaletteConfig>) => {
    const next: CmsSiteConfig = {
      ...draft,
      design: {
        ...draft.design,
        themes: {
          ...draft.design.themes,
          [currentThemeKey]: { ...palette, ...patch },
        },
      },
    };
    void onUpdateDraft(next);
    flash('Saved to draft.');
  };

  const patchComp = (patch: Partial<ComponentAppearanceConfig>) => {
    const next: CmsSiteConfig = {
      ...draft,
      design: {
        ...draft.design,
        components: { ...comp, ...patch },
      },
    };
    void onUpdateDraft(next);
    flash('Appearance updated in draft.');
  };

  const publishDesign = async () => {
    await onPublish(`Design & Theme update`);
    flash('Published live to customer website!');
  };

  const topBar = (
    <div className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
      <div className="flex items-center gap-3 text-xs">
        <Palette className="h-4 w-4 text-emerald-500" />
        <span className={`font-semibold ${hasUnpublishedChanges ? 'text-amber-600' : 'text-emerald-600'}`}>
          {hasUnpublishedChanges ? 'Draft Design Changes Pending Publish' : 'Design Live & Synced'}
        </span>
        {notice && <span className="text-emerald-500">{notice}</span>}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onResetTheme(section.startsWith('theme-') ? currentThemeKey : 'all')}
          className={`inline-flex h-8 items-center gap-1 rounded-xl border px-3 text-xs font-medium ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
        </button>
        <button
          type="button"
          onClick={publishDesign}
          className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500"
        >
          <Check className="h-3.5 w-3.5" /> Publish Theme Live
        </button>
      </div>
    </div>
  );

  // ------------------- SHAPE / BUTTON / CARD / ANIMATION / LAYOUT / TYPOGRAPHY -------------------
  if (['shape-radius', 'button-styles', 'card-settings', 'animation-settings', 'layout-config', 'typography'].includes(section)) {
    return (
      <div>
        {topBar}
        <AdminPanelCard
          dark={dark}
          title="Component Appearance & Typography Studio"
          subtitle="Circular-first design system preserved. Arch and semicircular shapes are strictly excluded."
        >
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            <div>
              <label className="font-semibold text-slate-500">Display Font</label>
              <select value={comp.displayFont} onChange={(e) => patchComp({ displayFont: e.target.value as ComponentAppearanceConfig['displayFont'] })} className={`mt-1 h-10 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                <option value="Cormorant Garamond">Cormorant Garamond</option>
                <option value="Playfair Display">Playfair Display</option>
                <option value="Newsreader">Newsreader</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-500">Body Font</label>
              <select value={comp.bodyFont} onChange={(e) => patchComp({ bodyFont: e.target.value as ComponentAppearanceConfig['bodyFont'] })} className={`mt-1 h-10 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                <option value="Inter">Inter</option>
                <option value="DM Sans">DM Sans</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-500">Base Font Scale ({Math.round(comp.baseFontScale * 100)}%)</label>
              <input type="range" min={0.9} max={1.12} step={0.02} value={comp.baseFontScale} onChange={(e) => patchComp({ baseFontScale: Number(e.target.value) })} className="mt-3 w-full" />
            </div>
            <div>
              <label className="font-semibold text-slate-500">Card Radius ({comp.cardRadiusPx}px)</label>
              <input type="range" min={14} max={46} step={2} value={comp.cardRadiusPx} onChange={(e) => patchComp({ cardRadiusPx: Number(e.target.value) })} className="mt-3 w-full" />
            </div>
            <div>
              <label className="font-semibold text-slate-500">Button Shape</label>
              <select value={comp.buttonShape} onChange={(e) => patchComp({ buttonShape: e.target.value as ComponentAppearanceConfig['buttonShape'] })} className={`mt-1 h-10 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                <option value="capsule">Full Capsule (Pill)</option>
                <option value="soft-rounded">Soft Rounded</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-500">Food Card Variant</label>
              <select value={comp.cardVariant} onChange={(e) => patchComp({ cardVariant: e.target.value as ComponentAppearanceConfig['cardVariant'] })} className={`mt-1 h-10 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                <option value="signature">Signature Circular</option>
                <option value="elevated">Elevated Soft</option>
                <option value="bordered">Minimal Bordered</option>
                <option value="soft">Soft Surface</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-500">Hover Animation</label>
              <select value={comp.hoverAnimation} onChange={(e) => patchComp({ hoverAnimation: e.target.value as ComponentAppearanceConfig['hoverAnimation'] })} className={`mt-1 h-10 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                <option value="lift">Soft Lift</option>
                <option value="scale">Subtle Zoom</option>
                <option value="subtle">Gentle Glow</option>
                <option value="none">None</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-500">Section Spacing</label>
              <select value={comp.sectionSpacing} onChange={(e) => patchComp({ sectionSpacing: e.target.value as ComponentAppearanceConfig['sectionSpacing'] })} className={`mt-1 h-10 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                <option value="cozy">Cozy</option>
                <option value="balanced">Balanced</option>
                <option value="airy">Editorial Airy</option>
              </select>
            </div>
            <div className="flex flex-col justify-center gap-2">
              <label className="flex items-center gap-2"><input type="checkbox" checked={comp.showConcentricRings} onChange={(e) => patchComp({ showConcentricRings: e.target.checked })} /> Full Concentric Circle Rings</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={comp.showTextHalo} onChange={(e) => patchComp({ showTextHalo: e.target.checked })} /> Rotating Circular Text Halo</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={comp.animationsEnabled} onChange={(e) => patchComp({ animationsEnabled: e.target.checked })} /> Enable Smooth Motion</label>
            </div>
          </div>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- GLOBAL PALETTE + 4 TIME-BASED THEME EDITORS -------------------
  const colorFields: { key: keyof ThemePaletteConfig; label: string }[] = [
    { key: 'bg', label: 'Background' },
    { key: 'surface', label: 'Card Surface' },
    { key: 'surfaceAlt', label: 'Alternate Surface' },
    { key: 'text', label: 'Primary Text' },
    { key: 'textMuted', label: 'Muted Text' },
    { key: 'primary', label: 'Primary Brand' },
    { key: 'secondary', label: 'Secondary' },
    { key: 'accent', label: 'Accent / CTA' },
    { key: 'accentHover', label: 'Accent Hover' },
    { key: 'accentInk', label: 'Button Text' },
    { key: 'highlight', label: 'Highlight' },
  ];

  return (
    <div>
      {topBar}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <AdminPanelCard
            dark={dark}
            title={`Time-Based Theme Editor: ${currentThemeKey.toUpperCase()}`}
            subtitle="Edit colors, overlays, schedule hours, and hero copy independently for each time of day."
            action={
              !section.startsWith('theme-') ? (
                <div className="flex gap-1">
                  {(['morning', 'afternoon', 'evening', 'night'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setActiveTheme(k)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${activeTheme === k ? 'bg-emerald-600 text-white' : dark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              ) : undefined
            }
          >
            {/* Preset Palettes */}
            <div className="mb-5 flex flex-wrap gap-2">
              {PRESET_PALETTES.map((pr) => (
                <button
                  key={pr.name}
                  type="button"
                  onClick={() => patchTheme({ accent: pr.accent, primary: pr.primary })}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}
                >
                  <span className="h-3 w-3 rounded-full" style={{ background: pr.accent }} />
                  {pr.name}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {colorFields.map(({ key, label }) => {
                const val = String(palette[key] || '');
                const isHex = /^#[0-9a-fA-F]{6}$/.test(val);
                return (
                  <div key={key} className={`rounded-xl border p-2.5 text-xs ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                    <label className="text-[10px] font-semibold uppercase text-slate-400">{label}</label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        type="color"
                        value={isHex ? val : '#214d43'}
                        onChange={(e) => patchTheme({ [key]: e.target.value } as Partial<ThemePaletteConfig>)}
                        className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <input
                        value={val}
                        onChange={(e) => patchTheme({ [key]: e.target.value } as Partial<ThemePaletteConfig>)}
                        className={`h-7 flex-1 rounded-lg border px-2 font-mono-num text-[11px] ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 text-xs">
              <div>
                <label className="font-semibold text-slate-500">Hero Headline ({currentThemeKey})</label>
                <input value={palette.heroHeadline} onChange={(e) => patchTheme({ heroHeadline: e.target.value })} className={`mt-1 h-9 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              </div>
              <div>
                <label className="font-semibold text-slate-500">Hero Eyebrow</label>
                <input value={palette.heroEyebrow} onChange={(e) => patchTheme({ heroEyebrow: e.target.value })} className={`mt-1 h-9 w-full rounded-xl border px-3 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-500">Hero Subline</label>
                <textarea rows={2} value={palette.heroSubline} onChange={(e) => patchTheme({ heroSubline: e.target.value })} className={`mt-1 w-full rounded-xl border p-2.5 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              </div>
              <div className="flex items-center gap-3">
                <label className="font-semibold text-slate-500">Schedule Start (0–23)</label>
                <input type="number" min={0} max={23} value={palette.scheduleStartHour} onChange={(e) => patchTheme({ scheduleStartHour: Number(e.target.value) })} className={`h-8 w-16 rounded-lg border px-2 font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              </div>
              <div className="flex items-center gap-3">
                <label className="font-semibold text-slate-500">Manual Override</label>
                <select
                  value={draft.design.manualThemeOverride || ''}
                  onChange={(e) => {
                    const v = e.target.value as ResolvedTimeTheme | '';
                    void onUpdateDraft({ ...draft, design: { ...draft.design, manualThemeOverride: v || null } });
                  }}
                  className={`h-8 rounded-lg border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}
                >
                  <option value="">Auto (Local Clock)</option>
                  <option value="morning">Force Morning</option>
                  <option value="afternoon">Force Afternoon</option>
                  <option value="evening">Force Evening</option>
                  <option value="night">Force Night</option>
                </select>
              </div>
            </div>
          </AdminPanelCard>
        </div>

        {/* Live Theme Preview Panel */}
        <div className="lg:col-span-4">
          <AdminPanelCard dark={dark} title="Live Theme Preview" subtitle={`Previewing ${currentThemeKey} palette & typography`}>
            <div
              className="overflow-hidden border p-5 transition-colors"
              style={{
                backgroundColor: palette.bg,
                color: palette.text,
                borderColor: palette.border,
                borderRadius: comp.cardRadiusPx,
              }}
            >
              <p className="text-[10px] font-semibold uppercase tracking-widest opacity-70">{palette.heroEyebrow}</p>
              <h4 className="mt-2 text-2xl font-medium leading-tight" style={{ fontFamily: `'${comp.displayFont}', Georgia, serif` }}>
                {palette.heroHeadline}
              </h4>
              <p className="mt-2 text-xs leading-relaxed" style={{ color: palette.textMuted }}>
                {palette.heroSubline}
              </p>
              <div
                className="mt-4 flex items-center gap-3 rounded-2xl border p-3"
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              >
                <div className="h-12 w-12 shrink-0 rounded-full" style={{ background: palette.accent }} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">Orchard-Wood Peking Duck</p>
                  <p className="text-[11px]" style={{ color: palette.textMuted }}>Circular medallion frame</p>
                </div>
              </div>
              <button
                type="button"
                className={`mt-4 w-full px-5 py-2.5 text-xs font-semibold ${comp.buttonShape === 'capsule' ? 'rounded-full' : 'rounded-xl'}`}
                style={{ backgroundColor: palette.accent, color: palette.accentInk }}
              >
                Reserve a Table
              </button>
            </div>
          </AdminPanelCard>
        </div>
      </div>
    </div>
  );
}
