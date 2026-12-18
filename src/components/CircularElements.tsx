import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useTimeTheme } from '../lib/theme';

/** Slowly rotating circular brand typography ring */
export function CircularTextRing({
  text = 'QĪNGLÍN HOUSE · CONTEMPORARY CANTONESE & HUAIYANG · ',
  size = 148,
  className = '',
  textColor = 'currentColor',
  idSuffix = 'hero',
}: {
  text?: string;
  size?: number;
  className?: string;
  textColor?: string;
  idSuffix?: string;
}) {
  const { reducedMotion } = useTimeTheme();
  const pathId = `circle-text-path-${idSuffix}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      className={`${reducedMotion ? '' : 'animate-[spin_28s_linear_infinite]'} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <path
          id={pathId}
          d="M 90, 90 m -70, 0 a 70,70 0 1,1 140,0 a 70,70 0 1,1 -140,0"
        />
      </defs>
      <text
        fill={textColor}
        fontSize="10.2"
        fontWeight="500"
        letterSpacing="3.4"
        style={{ fontFamily: 'var(--font-body)' }}
      >
        <textPath href={`#${pathId}`} startOffset="0%">
          {text}
        </textPath>
      </text>
    </svg>
  );
}

/** Layered concentric rings decorative backdrop */
export function ConcentricRings({
  className = '',
  rings = 4,
}: {
  className?: string;
  rings?: number;
}) {
  return (
    <svg
      viewBox="0 0 600 600"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: rings }).map((_, i) => {
        const radius = 120 + i * 58;
        return (
          <circle
            key={radius}
            cx="300"
            cy="300"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={i === 0 ? 1.2 : 0.8}
            strokeDasharray={i % 2 === 1 ? '4 8' : undefined}
            opacity={0.18 - i * 0.03}
          />
        );
      })}
    </svg>
  );
}

/** Circular rating ring badge */
export function CircularRatingBadge({
  rating,
  className = '',
}: {
  rating: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(1, rating / 5));
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct);

  return (
    <div
      className={`relative flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--text)] shadow-lg ${className}`}
      title={`Rated ${rating.toFixed(1)} out of 5`}
    >
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r={r} fill="none" stroke="var(--border)" strokeWidth="2.5" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="font-mono-num relative text-[11px] font-semibold">
        {rating.toFixed(1)}
      </span>
    </div>
  );
}

/** Fixed circular scroll-progress & back-to-top button */
export function CircularScrollProgress() {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setVisible(scrollTop > 320);
      setProgress(docHeight > 0 ? Math.min(1, scrollTop / docHeight) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  const r = 20;
  const c = 2 * Math.PI * r;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll back to top"
      className="fixed right-4 bottom-20 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/95 text-[var(--text)] shadow-xl backdrop-blur-md transition-transform hover:scale-105 lg:right-6 lg:bottom-6"
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r={r} fill="none" stroke="var(--border)" strokeWidth="2" />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          strokeLinecap="round"
        />
      </svg>
      <ArrowUp className="relative h-4 w-4" />
    </button>
  );
}
