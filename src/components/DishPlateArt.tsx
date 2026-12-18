import { useState } from 'react';
import type { MenuItem } from '../types';

const VARIANT_STYLES: Record<
  MenuItem['artVariant'],
  { bg: string; ring: string; stroke: string; text: string }
> = {
  celadon: {
    bg: 'linear-gradient(145deg, #254039 0%, #162622 100%)',
    ring: 'rgba(205, 222, 212, 0.22)',
    stroke: 'rgba(214, 228, 219, 0.45)',
    text: '#eef3ef',
  },
  plum: {
    bg: 'linear-gradient(145deg, #3a2330 0%, #201219 100%)',
    ring: 'rgba(232, 198, 190, 0.22)',
    stroke: 'rgba(229, 186, 174, 0.48)',
    text: '#f5eae6',
  },
  bamboo: {
    bg: 'linear-gradient(145deg, #3f3a29 0%, #211f16 100%)',
    ring: 'rgba(222, 211, 175, 0.22)',
    stroke: 'rgba(219, 204, 154, 0.46)',
    text: '#f4efe3',
  },
  porcelain: {
    bg: 'linear-gradient(145deg, #2b353c 0%, #171d22 100%)',
    ring: 'rgba(212, 224, 232, 0.22)',
    stroke: 'rgba(204, 220, 230, 0.48)',
    text: '#edf2f5',
  },
  lacquer: {
    bg: 'linear-gradient(145deg, #432721 0%, #211310 100%)',
    ring: 'rgba(228, 193, 156, 0.24)',
    stroke: 'rgba(226, 184, 140, 0.5)',
    text: '#f6ede4',
  },
  tea: {
    bg: 'linear-gradient(145deg, #313b31 0%, #192019 100%)',
    ring: 'rgba(208, 217, 196, 0.22)',
    stroke: 'rgba(204, 216, 190, 0.46)',
    text: '#f0f3eb',
  },
};

export type DishShape = 'circle' | 'organic-1' | 'organic-2' | 'asym' | 'rounded';

const SHAPE_CLASSES: Record<DishShape, string> = {
  circle: 'rounded-full',
  'organic-1': 'shape-organic-1',
  'organic-2': 'shape-organic-2',
  asym: 'shape-asym',
  rounded: 'rounded-[28px]',
};

interface DishMediaProps {
  dish: Pick<MenuItem, 'name' | 'chineseName' | 'image' | 'artVariant'>;
  className?: string;
  aspectClass?: string;
  shape?: DishShape;
}

export function DishMedia({
  dish,
  className = '',
  aspectClass = 'aspect-[4/3]',
  shape = 'rounded',
}: DishMediaProps) {
  const [failed, setFailed] = useState(false);
  const style = VARIANT_STYLES[dish.artVariant] || VARIANT_STYLES.celadon;
  const shapeClass = SHAPE_CLASSES[shape] || 'rounded-[28px]';

  if (dish.image && !failed) {
    return (
      <div
        className={`relative overflow-hidden bg-[var(--surface-alt)] ${shapeClass} ${aspectClass} ${className}`}
      >
        <img
          src={dish.image}
          alt={dish.name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${shapeClass} ${aspectClass} ${className}`}
      style={{ background: style.bg, color: style.text }}
      role="img"
      aria-label={`${dish.name} editorial plate`}
    >
      <svg
        viewBox="0 0 320 240"
        className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        aria-hidden="true"
      >
        <circle cx="160" cy="120" r="88" fill="none" stroke={style.ring} strokeWidth="1" />
        <circle cx="160" cy="120" r="62" fill="none" stroke={style.stroke} strokeWidth="0.9" />
        <line x1="40" y1="120" x2="72" y2="120" stroke={style.ring} strokeWidth="1" />
        <line x1="248" y1="120" x2="280" y2="120" stroke={style.ring} strokeWidth="1" />
        <circle
          cx="160"
          cy="120"
          r="38"
          fill="none"
          stroke={style.stroke}
          strokeWidth="0.8"
          strokeDasharray="3 6"
          opacity="0.55"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <span
          className="font-display text-3xl tracking-[0.22em] opacity-95"
          style={{ textShadow: '0 2px 12px rgba(0,0,0,0.28)' }}
        >
          {dish.chineseName || '青林'}
        </span>
        <span className="mt-2 max-w-[180px] text-[11px] leading-snug tracking-[0.06em] opacity-75">
          {dish.name}
        </span>
      </div>
    </div>
  );
}
