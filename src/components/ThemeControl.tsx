import { Sun, CloudSun, Sunset, Moon, Clock } from 'lucide-react';
import { useTimeTheme } from '../lib/theme';
import type { TimeThemeMode } from '../types';

const OPTIONS: { id: TimeThemeMode; label: string; icon: typeof Clock }[] = [
  { id: 'auto', label: 'Auto', icon: Clock },
  { id: 'morning', label: 'Morning', icon: Sun },
  { id: 'afternoon', label: 'Afternoon', icon: CloudSun },
  { id: 'evening', label: 'Evening', icon: Sunset },
  { id: 'night', label: 'Night', icon: Moon },
];

interface ThemeControlProps {
  variant?: 'default' | 'overlay';
  compact?: boolean;
}

export function ThemeControl({ variant = 'default', compact = false }: ThemeControlProps) {
  const { mode, resolved, setMode } = useTimeTheme();

  const containerClasses =
    variant === 'overlay'
      ? 'inline-flex items-center gap-0.5 rounded-full border border-white/25 bg-black/35 p-1 backdrop-blur-md'
      : 'inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] p-1';

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className={containerClasses} role="radiogroup" aria-label="Time-of-day atmosphere theme">
        {OPTIONS.map(({ id, label, icon: Icon }) => {
          const active = mode === id;
          const activeClasses =
            variant === 'overlay'
              ? 'bg-white text-[#141a18] shadow-sm'
              : 'bg-[var(--surface)] text-[var(--text)] shadow-sm';
          const idleClasses =
            variant === 'overlay'
              ? 'text-white/80 hover:text-white'
              : 'text-[var(--text-muted)] hover:text-[var(--text)]';
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setMode(id)}
              className={`flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                active ? activeClasses : idleClasses
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {!compact && <span>{label}</span>}
              {compact && id === 'auto' && <span>{label}</span>}
            </button>
          );
        })}
      </div>
      {!compact && (
        <span
          className={`text-xs ${
            variant === 'overlay' ? 'text-white/75' : 'text-[var(--text-muted)]'
          }`}
        >
          {mode === 'auto'
            ? `Auto · ${resolved.charAt(0).toUpperCase() + resolved.slice(1)}`
            : `Manual · ${resolved.charAt(0).toUpperCase() + resolved.slice(1)}`}
        </span>
      )}
    </div>
  );
}
