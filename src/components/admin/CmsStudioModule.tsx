import { useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CmsPageConfig,
  CmsSiteConfig,
  GalleryItemConfig,
  HomepageSectionConfig,
  HomepageSectionType,
  MediaAsset,
  TestimonialConfig,
} from '../../types';
import { apiRequest } from '../../lib/api';
import { AdminPanelCard } from './adminNav';

const SECTION_TYPES: HomepageSectionType[] = [
  'hero',
  'featured_dishes',
  'food_categories',
  'signature_collection',
  'chef_intro',
  'restaurant_story',
  'promo_banner',
  'testimonials',
  'gallery',
  'reservations',
  'newsletter',
  'contact_info',
];

const GALLERY_SHAPES: GalleryItemConfig['shape'][] = ['circle', 'organic-1', 'organic-2', 'asym', 'rounded'];

interface CmsStudioProps {
  section: string;
  dark: boolean;
  draft: CmsSiteConfig;
  mediaLibrary: MediaAsset[];
  versions: { id: string; version: number; label: string; author: string; createdAt: string }[];
  hasUnpublishedChanges: boolean;
  onUpdateDraft: (next: CmsSiteConfig) => Promise<void>;
  onPublish: (label: string) => Promise<void>;
  onRestoreVersion: (versionId: string) => Promise<void>;
  onMediaChanged: () => void;
}

export function CmsStudioModule({
  section,
  dark,
  draft,
  mediaLibrary,
  versions,
  hasUnpublishedChanges,
  onUpdateDraft,
  onPublish,
  onRestoreVersion,
  onMediaChanged,
}: CmsStudioProps) {
  const [selectedSecId, setSelectedSecId] = useState<string>(draft.homepageSections[0]?.id || '');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [selectedPageId, setSelectedPageId] = useState<string>(draft.pages[0]?.id || '');
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [publishLabel, setPublishLabel] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [showVersions, setShowVersions] = useState(false);
  const [uploading, setUploading] = useState(false);

  const flash = (m: string) => {
    setSavedNotice(m);
    window.setTimeout(() => setSavedNotice(''), 2800);
  };

  const commitDraft = async (next: CmsSiteConfig, label = 'Draft saved.') => {
    await onUpdateDraft(next);
    flash(label);
  };

  const handlePublish = async () => {
    await onPublish(publishLabel || `CMS Update ${new Date().toLocaleDateString()}`);
    setPublishLabel('');
    flash('Published live to customer website.');
  };

  const handleUploadAsset = async (file: File) => {
    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const up = await apiRequest<{ url: string }>('/api/admin/upload', {
          method: 'POST',
          useAdminToken: true,
          body: JSON.stringify({ filename: file.name, dataUrl: String(reader.result) }),
        });
        await apiRequest('/api/admin/media', {
          method: 'POST',
          useAdminToken: true,
          body: JSON.stringify({
            url: up.url,
            filename: file.name,
            label: file.name.replace(/\.[^.]+$/, ''),
            alt: file.name,
            folder: 'uploads',
            mimeType: file.type || 'image/jpeg',
          }),
        });
        onMediaChanged();
        flash('Image uploaded to Media Library.');
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setUploading(false);
    }
  };

  const headerBar = (
    <div className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
      <div className="flex items-center gap-3 text-xs">
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold ${hasUnpublishedChanges ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}`}>
          {hasUnpublishedChanges ? 'Unpublished Draft Changes' : 'Live & Synced'}
        </span>
        {savedNotice && <span className="font-medium text-emerald-600 dark:text-emerald-400">{savedNotice}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowVersions((v) => !v)}
          className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}
        >
          <History className="h-3.5 w-3.5" /> Versions ({versions.length})
        </button>
        <input
          value={publishLabel}
          onChange={(e) => setPublishLabel(e.target.value)}
          placeholder="Release note (optional)"
          className={`h-8 w-44 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}
        />
        <button
          type="button"
          onClick={handlePublish}
          className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500"
        >
          <Check className="h-3.5 w-3.5" /> Publish Live
        </button>
      </div>
    </div>
  );

  const versionDrawer = showVersions && (
    <AdminPanelCard dark={dark} title="CMS Version History" subtitle="Restore any previous snapshot into your draft before publishing." className="mb-5">
      <div className="space-y-2 text-xs">
        {versions.map((v) => (
          <div key={v.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
            <div>
              <span className="font-mono-num font-bold text-indigo-500">v{v.version}</span> · <strong>{v.label}</strong>
              <span className="ml-2 text-slate-400">by {v.author} · {new Date(v.createdAt).toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={async () => {
                await onRestoreVersion(v.id);
                setShowVersions(false);
                flash(`Restored v${v.version} into draft.`);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-1 font-semibold text-indigo-600 dark:text-indigo-300"
            >
              <RotateCcw className="h-3 w-3" /> Load into Draft
            </button>
          </div>
        ))}
      </div>
    </AdminPanelCard>
  );

  // ------------------- HOMEPAGE / SECTION / HERO BUILDER -------------------
  if (section === 'homepage-builder' || section === 'section-manager' || section === 'hero-manager' || section === 'food-showcase') {
    const sections = [...draft.homepageSections].sort((a, b) => a.order - b.order);
    const active =
      section === 'hero-manager'
        ? sections.find((s) => s.type === 'hero') || sections[0]
        : section === 'food-showcase'
          ? sections.find((s) => s.type === 'signature_collection') || sections[0]
          : sections.find((s) => s.id === selectedSecId) || sections[0];

    const patchSection = (id: string, patch: Partial<HomepageSectionConfig>) => {
      const next = {
        ...draft,
        homepageSections: draft.homepageSections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      };
      void commitDraft(next);
    };

    const moveSection = (from: number, to: number) => {
      if (to < 0 || to >= sections.length) return;
      const reordered = [...sections];
      const [moved] = reordered.splice(from, 1);
      reordered.splice(to, 0, moved);
      void commitDraft({ ...draft, homepageSections: reordered.map((s, i) => ({ ...s, order: i })) }, 'Section order updated.');
    };

    const duplicateSection = (sec: HomepageSectionConfig) => {
      const copy: HomepageSectionConfig = { ...sec, id: `sec-${Date.now()}`, label: `${sec.label} (Copy)`, order: sections.length };
      void commitDraft({ ...draft, homepageSections: [...draft.homepageSections, copy] }, 'Section duplicated.');
    };

    const addSection = (type: HomepageSectionType) => {
      const item: HomepageSectionConfig = {
        id: `sec-${Date.now()}`,
        type,
        label: `New ${type.replace(/_/g, ' ')}`,
        eyebrow: 'Curated Section',
        title: `New ${type.replace(/_/g, ' ')} Heading`,
        subtitle: 'Edit copy, layout, and imagery right from the inspector.',
        layout: 'default',
        bgStyle: 'default',
        visible: true,
        order: sections.length,
      };
      void commitDraft({ ...draft, homepageSections: [...draft.homepageSections, item] }, 'Section added.');
      setSelectedSecId(item.id);
    };

    const deleteSection = (id: string) => {
      if (draft.homepageSections.length <= 1) return;
      void commitDraft({ ...draft, homepageSections: draft.homepageSections.filter((s) => s.id !== id) }, 'Section removed.');
    };

    return (
      <div>
        {headerBar}
        {versionDrawer}
        <div className="grid gap-6 lg:grid-cols-12">
          <AdminPanelCard
            dark={dark}
            title="Homepage Sections (Drag to Reorder)"
            subtitle="Show, hide, reorder, duplicate, or remove sections."
            className="lg:col-span-5"
            action={
              <select
                value=""
                onChange={(e) => e.target.value && addSection(e.target.value as HomepageSectionType)}
                className={`h-8 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}
              >
                <option value="">+ Add Section</option>
                {SECTION_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
              </select>
            }
          >
            <div className="space-y-2">
              {sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null && dragIdx !== idx) moveSection(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  onClick={() => setSelectedSecId(sec.id)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                    active?.id === sec.id
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : dark
                        ? 'border-slate-800 bg-slate-800/40'
                        : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <GripVertical className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <p className={`truncate font-semibold ${sec.visible ? '' : 'text-slate-400 line-through'}`}>{sec.label}</p>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400">{sec.type.replace(/_/g, ' ')}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button type="button" onClick={(e) => { e.stopPropagation(); patchSection(sec.id, { visible: !sec.visible }); }} className="p-1 text-slate-400 hover:text-emerald-500">
                      {sec.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveSection(idx, idx - 1); }} className="p-1 text-slate-400 hover:text-emerald-500"><ArrowUp className="h-3 w-3" /></button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveSection(idx, idx + 1); }} className="p-1 text-slate-400 hover:text-emerald-500"><ArrowDown className="h-3 w-3" /></button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); duplicateSection(sec); }} className="p-1 text-slate-400 hover:text-indigo-500"><Copy className="h-3 w-3" /></button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); deleteSection(sec.id); }} className="p-1 text-slate-400 hover:text-rose-500"><Trash2 className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
            </div>
          </AdminPanelCard>

          {active && (
            <AdminPanelCard dark={dark} title={`Edit Section: ${active.label}`} subtitle="Changes save to Draft immediately; click Publish Live to update customers." className="lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Section Label</label>
                  <input value={active.label} onChange={(e) => patchSection(active.id, { label: e.target.value })} className={`mt-1 h-9 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Eyebrow</label>
                  <input value={active.eyebrow} onChange={(e) => patchSection(active.id, { eyebrow: e.target.value })} className={`mt-1 h-9 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-500">Headline / Title</label>
                  <input value={active.title} onChange={(e) => patchSection(active.id, { title: e.target.value })} className={`mt-1 h-10 w-full rounded-xl border px-3 text-xs font-medium ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-500">Subtitle / Description</label>
                  <textarea rows={3} value={active.subtitle} onChange={(e) => patchSection(active.id, { subtitle: e.target.value })} className={`mt-1 w-full rounded-xl border p-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Layout Style</label>
                  <select value={active.layout} onChange={(e) => patchSection(active.id, { layout: e.target.value as HomepageSectionConfig['layout'] })} className={`mt-1 h-9 w-full rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                    <option value="default">Default</option>
                    <option value="editorial">Editorial</option>
                    <option value="split">Split</option>
                    <option value="centered">Centered</option>
                    <option value="compact">Compact</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Background Style</label>
                  <select value={active.bgStyle} onChange={(e) => patchSection(active.id, { bgStyle: e.target.value as HomepageSectionConfig['bgStyle'] })} className={`mt-1 h-9 w-full rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                    <option value="default">Theme Base</option>
                    <option value="surface">Elevated Surface</option>
                    <option value="surface-alt">Alternate Surface</option>
                    <option value="accent-tint">Accent Tint</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Primary CTA Label</label>
                  <input value={active.ctaLabel || ''} onChange={(e) => patchSection(active.id, { ctaLabel: e.target.value })} className={`mt-1 h-9 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">CTA Target Route</label>
                  <input value={active.ctaTarget || ''} onChange={(e) => patchSection(active.id, { ctaTarget: e.target.value })} placeholder="menu / reserve / story" className={`mt-1 h-9 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-500">Image URL (or select from Media Library)</label>
                  <div className="mt-1 flex gap-2">
                    <input value={active.image || ''} onChange={(e) => patchSection(active.id, { image: e.target.value })} className={`h-9 flex-1 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                    <select value="" onChange={(e) => e.target.value && patchSection(active.id, { image: e.target.value })} className={`h-9 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                      <option value="">Pick media</option>
                      {mediaLibrary.map((m) => <option key={m.id} value={m.url}>{m.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-500">Schedule Publication (optional)</label>
                  <input type="datetime-local" value={active.scheduledAt || ''} onChange={(e) => patchSection(active.id, { scheduledAt: e.target.value || null })} className={`mt-1 h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                </div>
              </div>
            </AdminPanelCard>
          )}
        </div>
      </div>
    );
  }

  // ------------------- PAGE MANAGER (9 Built-In + Create Custom Pages) -------------------
  if (section === 'page-manager') {
    const activePage = draft.pages.find((p) => p.id === selectedPageId) || draft.pages[0];
    const patchPage = (id: string, patch: Partial<CmsPageConfig>) => {
      void commitDraft({ ...draft, pages: draft.pages.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p)) });
    };
    const createCustomPage = (e: FormEvent) => {
      e.preventDefault();
      if (!newPageTitle.trim()) return;
      const slug = (newPageSlug || newPageTitle).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const pg: CmsPageConfig = {
        id: `pg-${Date.now()}`,
        slug,
        title: newPageTitle.trim(),
        metaTitle: `${newPageTitle.trim()} — Qīnglín House`,
        metaDescription: '',
        heroTitle: newPageTitle.trim(),
        heroSubtitle: 'Custom page managed inside Website CMS.',
        body: 'Write your custom page content here.',
        layout: 'editorial',
        visible: true,
        published: true,
        isCustom: true,
        updatedAt: new Date().toISOString(),
      };
      void commitDraft({ ...draft, pages: [...draft.pages, pg] }, `Created page "/${slug}".`);
      setSelectedPageId(pg.id);
      setNewPageTitle('');
      setNewPageSlug('');
    };

    return (
      <div>
        {headerBar}
        {versionDrawer}
        <div className="grid gap-6 lg:grid-cols-12">
          <AdminPanelCard dark={dark} title="Pages & Custom Routes" className="lg:col-span-4">
            <div className="space-y-1.5">
              {draft.pages.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPageId(p.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${
                    activePage?.id === p.id ? 'border-emerald-500 bg-emerald-500/10 font-semibold' : dark ? 'border-slate-800' : 'border-slate-200'
                  }`}
                >
                  <span>{p.title} <span className="text-[10px] text-slate-400">/{p.slug}</span></span>
                  <span className={`text-[10px] ${p.published ? 'text-emerald-500' : 'text-amber-500'}`}>{p.published ? 'Live' : 'Draft'}</span>
                </button>
              ))}
            </div>
            <form onSubmit={createCustomPage} className="mt-4 space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
              <p className="text-[11px] font-semibold text-slate-500">Create Custom Page</p>
              <input required placeholder="Page title (e.g. Private Events)" value={newPageTitle} onChange={(e) => setNewPageTitle(e.target.value)} className={`h-9 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              <input placeholder="slug (optional)" value={newPageSlug} onChange={(e) => setNewPageSlug(e.target.value)} className={`h-9 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              <button type="submit" className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-xl bg-indigo-600 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Add Page</button>
            </form>
          </AdminPanelCard>

          {activePage && (
            <AdminPanelCard dark={dark} title={`Edit Page: ${activePage.title}`} className="lg:col-span-8">
              <div className="grid gap-4 sm:grid-cols-2">
                <input value={activePage.title} onChange={(e) => patchPage(activePage.id, { title: e.target.value })} placeholder="Page Title" className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                <input value={activePage.metaTitle} onChange={(e) => patchPage(activePage.id, { metaTitle: e.target.value })} placeholder="SEO Meta Title" className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                <input value={activePage.heroTitle} onChange={(e) => patchPage(activePage.id, { heroTitle: e.target.value })} placeholder="Hero Title" className={`h-9 sm:col-span-2 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                <textarea rows={2} value={activePage.metaDescription} onChange={(e) => patchPage(activePage.id, { metaDescription: e.target.value })} placeholder="SEO Meta Description" className={`sm:col-span-2 rounded-xl border p-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                <textarea rows={5} value={activePage.body} onChange={(e) => patchPage(activePage.id, { body: e.target.value })} placeholder="Page body content..." className={`sm:col-span-2 rounded-xl border p-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input type="checkbox" checked={activePage.visible} onChange={(e) => patchPage(activePage.id, { visible: e.target.checked })} /> Visible
                </label>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input type="checkbox" checked={activePage.published} onChange={(e) => patchPage(activePage.id, { published: e.target.checked })} /> Published
                </label>
              </div>
            </AdminPanelCard>
          )}
        </div>
      </div>
    );
  }

  // ------------------- HEADER & NAVIGATION MANAGER -------------------
  if (section === 'header-nav') {
    const nav = draft.navigation;
    const patchNav = (patch: Partial<typeof nav>) => void commitDraft({ ...draft, navigation: { ...nav, ...patch } });
    return (
      <div>
        {headerBar}
        {versionDrawer}
        <AdminPanelCard dark={dark} title="Header & Navigation Manager" subtitle="Changes update the customer floating capsule header live upon publishing.">
          <div className="grid gap-4 sm:grid-cols-3 mb-6">
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Brand Name</label>
              <input value={nav.logoText} onChange={(e) => patchNav({ logoText: e.target.value })} className={`mt-1 h-9 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Tagline</label>
              <input value={nav.tagline} onChange={(e) => patchNav({ tagline: e.target.value })} className={`mt-1 h-9 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">CTA Label</label>
              <input value={nav.ctaLabel} onChange={(e) => patchNav({ ctaLabel: e.target.value })} className={`mt-1 h-9 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            </div>
          </div>

          <div className="space-y-2">
            {[...nav.items].sort((a, b) => a.order - b.order).map((item) => (
              <div key={item.id} className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 text-xs ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                <input
                  value={item.label}
                  onChange={(e) => patchNav({ items: nav.items.map((x) => (x.id === item.id ? { ...x, label: e.target.value } : x)) })}
                  className={`h-8 w-36 rounded-lg border px-2 text-xs font-medium ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}
                />
                <input
                  value={item.route}
                  onChange={(e) => patchNav({ items: nav.items.map((x) => (x.id === item.id ? { ...x, route: e.target.value } : x)) })}
                  className={`h-8 w-32 rounded-lg border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}
                />
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={item.visible} onChange={(e) => patchNav({ items: nav.items.map((x) => (x.id === item.id ? { ...x, visible: e.target.checked } : x)) })} />
                  Visible
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={Boolean(item.hasMegaMenu)} onChange={(e) => patchNav({ items: nav.items.map((x) => (x.id === item.id ? { ...x, hasMegaMenu: e.target.checked } : x)) })} />
                  Mega Menu
                </label>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => patchNav({ items: [...nav.items, { id: `nav-${Date.now()}`, label: 'New Link', route: 'home', visible: true, order: nav.items.length }] })}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Navigation Item
          </button>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- GALLERY MANAGER (NO ARCH SHAPES) -------------------
  if (section === 'gallery-manager') {
    const patchGal = (id: string, patch: Partial<GalleryItemConfig>) => {
      void commitDraft({ ...draft, gallery: draft.gallery.map((g) => (g.id === id ? { ...g, ...patch } : g)) });
    };
    return (
      <div>
        {headerBar}
        {versionDrawer}
        <AdminPanelCard dark={dark} title="Gallery Manager" subtitle="Circular, organic, asymmetric, and rounded masks only (arch shapes strictly prohibited).">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {draft.gallery.map((g) => (
              <div key={g.id} className={`rounded-xl border p-3 text-xs space-y-2 ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                <img src={g.src} alt={g.caption} className={`h-32 w-full object-cover ${g.shape === 'circle' ? 'rounded-full mx-auto w-32' : 'rounded-2xl'}`} />
                <input value={g.caption} onChange={(e) => patchGal(g.id, { caption: e.target.value })} className={`h-8 w-full rounded-lg border px-2 text-xs font-semibold ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`} />
                <input value={g.detail} onChange={(e) => patchGal(g.id, { detail: e.target.value })} className={`h-8 w-full rounded-lg border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`} />
                <div className="flex items-center justify-between gap-2">
                  <select value={g.shape} onChange={(e) => patchGal(g.id, { shape: e.target.value as GalleryItemConfig['shape'] })} className={`h-8 flex-1 rounded-lg border px-2 text-[11px] ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}>
                    {GALLERY_SHAPES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button type="button" onClick={() => patchGal(g.id, { visible: !g.visible })} className="p-1 text-slate-400 hover:text-emerald-500">
                    {g.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- TESTIMONIALS MANAGER -------------------
  if (section === 'testimonials-manager') {
    const patchTest = (id: string, patch: Partial<TestimonialConfig>) => {
      void commitDraft({ ...draft, testimonials: draft.testimonials.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
    };
    return (
      <div>
        {headerBar}
        {versionDrawer}
        <AdminPanelCard dark={dark} title="Testimonials Manager">
          <div className="space-y-3">
            {draft.testimonials.map((t) => (
              <div key={t.id} className={`rounded-xl border p-4 text-xs space-y-2 ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input value={t.name} onChange={(e) => patchTest(t.id, { name: e.target.value })} className={`h-8 rounded-lg border px-2 font-semibold ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`} />
                  <input value={t.role} onChange={(e) => patchTest(t.id, { role: e.target.value })} className={`h-8 rounded-lg border px-2 ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`} />
                  <input value={t.orderedDish} onChange={(e) => patchTest(t.id, { orderedDish: e.target.value })} className={`h-8 rounded-lg border px-2 ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`} />
                </div>
                <textarea rows={2} value={t.quote} onChange={(e) => patchTest(t.id, { quote: e.target.value })} className={`w-full rounded-lg border p-2 ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`} />
                <label className="flex items-center gap-2"><input type="checkbox" checked={t.featured} onChange={(e) => patchTest(t.id, { featured: e.target.checked })} /> Featured on Homepage</label>
              </div>
            ))}
          </div>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- FOOTER MANAGER -------------------
  if (section === 'footer-manager') {
    const f = draft.footer;
    const patchFooter = (patch: Partial<typeof f>) => void commitDraft({ ...draft, footer: { ...f, ...patch } });
    return (
      <div>
        {headerBar}
        {versionDrawer}
        <AdminPanelCard dark={dark} title="Footer Manager" subtitle="Controls footer description, newsletter form, copyright, and payment badges.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold text-slate-500">Description</label>
              <textarea rows={2} value={f.description} onChange={(e) => patchFooter({ description: e.target.value })} className={`mt-1 w-full rounded-xl border p-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Copyright Text</label>
              <input value={f.copyrightText} onChange={(e) => patchFooter({ copyrightText: e.target.value })} className={`mt-1 h-9 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Payment Methods (comma separated)</label>
              <input value={f.paymentMethods.join(', ')} onChange={(e) => patchFooter({ paymentMethods: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} className={`mt-1 h-9 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={f.newsletterEnabled} onChange={(e) => patchFooter({ newsletterEnabled: e.target.checked })} /> Enable Newsletter Form
            </label>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={f.showThemeControl} onChange={(e) => patchFooter({ showThemeControl: e.target.checked })} /> Show Time Theme Control
            </label>
          </div>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- POPUP MANAGER -------------------
  if (section === 'popup-manager') {
    const p = draft.popup;
    const patchPopup = (patch: Partial<typeof p>) => void commitDraft({ ...draft, popup: { ...p, ...patch } });
    return (
      <div>
        {headerBar}
        {versionDrawer}
        <AdminPanelCard dark={dark} title="Promotional Popup Manager">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2 flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={p.enabled} onChange={(e) => patchPopup({ enabled: e.target.checked })} /> Enable Promotional Popup on Customer Site
            </label>
            <input value={p.title} onChange={(e) => patchPopup({ title: e.target.value })} placeholder="Popup headline" className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input value={p.couponCode || ''} onChange={(e) => patchPopup({ couponCode: e.target.value.toUpperCase() })} placeholder="Coupon code" className={`h-9 rounded-xl border px-3 text-xs font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <textarea rows={3} value={p.body} onChange={(e) => patchPopup({ body: e.target.value })} className={`sm:col-span-2 rounded-xl border p-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input value={p.ctaLabel} onChange={(e) => patchPopup({ ctaLabel: e.target.value })} placeholder="CTA Label" className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input type="number" min={1} max={60} value={p.delaySeconds} onChange={(e) => patchPopup({ delaySeconds: Number(e.target.value) })} placeholder="Delay (sec)" className={`h-9 rounded-xl border px-3 text-xs font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
          </div>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- SEO MANAGER -------------------
  if (section === 'seo-manager') {
    const seo = draft.seo;
    const patchSeo = (patch: Partial<typeof seo>) => void commitDraft({ ...draft, seo: { ...seo, ...patch } });
    return (
      <div>
        {headerBar}
        {versionDrawer}
        <AdminPanelCard dark={dark} title="SEO & OpenGraph Manager" subtitle="Updates browser title and meta description live upon publishing.">
          <div className="grid gap-4">
            <input value={seo.siteTitle} onChange={(e) => patchSeo({ siteTitle: e.target.value })} placeholder="Site Title" className={`h-10 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <textarea rows={3} value={seo.siteDescription} onChange={(e) => patchSeo({ siteDescription: e.target.value })} placeholder="Meta Description" className={`rounded-xl border p-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input value={seo.keywords} onChange={(e) => patchSeo({ keywords: e.target.value })} placeholder="Keywords" className={`h-10 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input value={seo.canonicalUrl} onChange={(e) => patchSeo({ canonicalUrl: e.target.value })} placeholder="Canonical URL" className={`h-10 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={seo.allowIndexing} onChange={(e) => patchSeo({ allowIndexing: e.target.checked })} /> Allow Search Engine Indexing</label>
          </div>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- MEDIA LIBRARY -------------------
  return (
    <div>
      {headerBar}
      {versionDrawer}
      <AdminPanelCard
        dark={dark}
        title="Media Library"
        subtitle="Upload, organize, and reuse photography across dishes, hero banners, and CMS pages."
        action={
          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500">
            <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading…' : 'Upload Image'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUploadAsset(e.target.files[0])} />
          </label>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {mediaLibrary.map((asset) => (
            <div key={asset.id} className={`overflow-hidden rounded-xl border text-xs ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
              <img src={asset.url} alt={asset.alt} className="h-36 w-full object-cover" />
              <div className="p-3">
                <p className="truncate font-semibold">{asset.label}</p>
                <p className="truncate text-[10px] text-slate-400">{asset.url}</p>
              </div>
            </div>
          ))}
        </div>
      </AdminPanelCard>
    </div>
  );
}
