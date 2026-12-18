import { useState, type FormEvent } from 'react';
import type { AppRoute, FooterConfig, RestaurantSettings } from '../types';
import { ThemeControl } from './ThemeControl';
import { apiRequest } from '../lib/api';

interface FooterProps {
  settings: RestaurantSettings;
  footerConfig?: FooterConfig;
  onNavigate: (route: AppRoute, options?: { categoryId?: string; section?: string; slug?: string }) => void;
}

export function Footer({ settings, footerConfig, onNavigate }: FooterProps) {
  const [nlEmail, setNlEmail] = useState('');
  const [nlDone, setNlDone] = useState(false);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!nlEmail.trim()) return;
    try {
      await apiRequest('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: nlEmail.trim(), source: 'footer' }),
      });
      setNlDone(true);
      setNlEmail('');
    } catch {
      // ignore quietly
    }
  };

  const columns = footerConfig?.columns?.length
    ? footerConfig.columns
    : [
        {
          id: 'explore',
          heading: 'Explore',
          links: [
            { label: 'Dining Menu', route: 'menu' },
            { label: 'Special Offers', route: 'home', section: 'offers' },
            { label: 'Table Reservations', route: 'reserve' },
            { label: 'Our Story & Chef', route: 'story' },
            { label: 'Member Account', route: 'account' },
            { label: 'Management Portal', route: 'admin' },
          ],
        },
      ];

  const showTheme = footerConfig?.showThemeControl ?? true;

  return (
    <footer className="theme-transition relative overflow-hidden border-t border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)]">
      <div className="mx-auto max-w-[1440px] px-5 pt-14 pb-28 sm:px-8 lg:px-12 lg:pt-16 lg:pb-16">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="font-display text-4xl font-semibold tracking-tight">
              {settings.name}
            </div>
            <p className="mt-2 font-display text-lg text-[var(--text-muted)]">
              {settings.chineseName} · {settings.tagline}
            </p>
            {footerConfig?.description && (
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
                {footerConfig.description}
              </p>
            )}
            {footerConfig?.newsletterEnabled && (
              <form onSubmit={handleSubscribe} className="mt-6 flex max-w-sm items-center gap-2">
                <input
                  type="email"
                  required
                  value={nlEmail}
                  onChange={(e) => setNlEmail(e.target.value)}
                  placeholder={nlDone ? 'Subscribed — thank you!' : 'Email for seasonal invitations'}
                  className="h-10 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-10 rounded-full bg-[var(--accent)] px-5 text-xs font-semibold text-[var(--accent-ink)]"
                >
                  Join
                </button>
              </form>
            )}
            {showTheme && (
              <div className="mt-8 space-y-2.5">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  Time-of-Day Atmosphere
                </p>
                <ThemeControl />
              </div>
            )}
          </div>

          <div className="grid gap-8 sm:grid-cols-3 lg:col-span-7">
            {columns.map((col) => (
              <div key={col.id} className="space-y-3">
                <h3 className="text-xs font-semibold tracking-wide text-[var(--text)]">{col.heading}</h3>
                <ul className="space-y-2.5 text-sm text-[var(--text-muted)]">
                  {col.links.map((link) => (
                    <li key={`${col.id}-${link.label}`}>
                      <button
                        type="button"
                        onClick={() => {
                          const r = link.route as AppRoute;
                          if (['home', 'menu', 'reserve', 'story', 'account', 'admin'].includes(r)) {
                            onNavigate(r, link.section ? { section: link.section } : undefined);
                          } else {
                            onNavigate('custom', { slug: link.route });
                          }
                        }}
                        className="hover:text-[var(--text)]"
                      >
                        {link.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="space-y-3">
              <h3 className="text-xs font-semibold tracking-wide text-[var(--text)]">Service Hours</h3>
              <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                <li>{settings.hours.morning}</li>
                <li>{settings.hours.lunch}</li>
                <li>{settings.hours.evening}</li>
                <li>{settings.hours.weekend}</li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold tracking-wide text-[var(--text)]">Visit & Contact</h3>
              <address className="not-italic space-y-2 text-sm text-[var(--text-muted)]">
                <p>{settings.address}</p>
                <p>{settings.city}</p>
                <p className="font-mono-num">{settings.phone}</p>
                <p className="break-words">{settings.email}</p>
              </address>
              {footerConfig?.socialLinks && footerConfig.socialLinks.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {footerConfig.socialLinks.map((s) => (
                    <a
                      key={s.platform}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-[11px] font-medium hover:border-[var(--accent)]"
                    >
                      {s.platform}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[var(--border)] pt-8 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>{footerConfig?.copyrightText || `© ${new Date().getFullYear()} ${settings.name}. All rights reserved.`}</p>
          <div className="flex flex-wrap items-center gap-3">
            {footerConfig?.paymentMethods?.map((pm) => (
              <span key={pm} className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[10px]">
                {pm}
              </span>
            ))}
            <span>{settings.currency}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
