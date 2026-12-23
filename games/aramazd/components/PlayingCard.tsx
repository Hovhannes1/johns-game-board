'use client';

import type { CSSProperties } from 'react';
import { colorOf, rankOf } from '@/games/aramazd/engine/cards';
import type { CardColor, CardId } from '@/games/aramazd/engine/cards';
import { strings } from '@/games/aramazd/lib/strings';

export type CardSize = 'xs' | 'middle' | 'md';

const SIZE_CLASSES: Record<CardSize, string> = {
  xs: 'h-[var(--ar-mini-h,2.4rem)] w-[var(--ar-mini-w,1.7rem)] rounded-[calc(var(--ar-mini-w,1.7rem)*0.14)]',
  middle:
    'h-[var(--ar-mid-h,6.6rem)] w-[var(--ar-mid-w,4.65rem)] rounded-[calc(var(--ar-mid-w,4.65rem)*0.1)]',
  md: 'h-[var(--ar-hand-h,7.1rem)] w-[var(--ar-hand-w,5rem)] rounded-[calc(var(--ar-hand-w,5rem)*0.1)]',
};

/**
 * Color-blind-safe 6-suit palette (Okabe-Ito-inspired hue + luminance separation)
 * paired with 6 non-overlapping geometric silhouettes on warm ivory card stock:
 *   R = Crimson Sun        (L* ~41, warm red)
 *   Y = Gold Shield        (L* ~65, bright marigold)
 *   G = Jade Diamond       (L* ~54, bluish-green)
 *   B = Cobalt Triangle    (L* ~39, royal blue)
 *   P = Berry Cross        (L* ~45, rose-magenta)
 *   T = Obsidian Circle    (L* ~19, charcoal-slate)
 */
const COLOR_THEME: Record<
  CardColor,
  {
    text: string;
    border: string;
    fill: string;
    stroke: string;
    digitOffsetY?: string;
  }
> = {
  R: {
    text: 'text-[#9e2118]',
    border: 'border-[#b8291f]/75',
    fill: '#b8291f',
    stroke: '#7f1d1d',
  },
  Y: {
    text: 'text-[#9a5b00]',
    border: 'border-[#d68800]/80',
    fill: '#dd8e00',
    stroke: '#925400',
    digitOffsetY: '-translate-y-[4%]',
  },
  G: {
    text: 'text-[#006b50]',
    border: 'border-[#008f6b]/75',
    fill: '#008f6b',
    stroke: '#005c44',
  },
  B: {
    text: 'text-[#16429e]',
    border: 'border-[#1b56c9]/75',
    fill: '#1b56c9',
    stroke: '#153a8a',
    digitOffsetY: 'translate-y-[14%]',
  },
  P: {
    text: 'text-[#8c205f]',
    border: 'border-[#b0307a]/75',
    fill: '#b0307a',
    stroke: '#7a1c52',
  },
  T: {
    text: 'text-[#1f242d]',
    border: 'border-[#2a303c]/80',
    fill: '#2a303c',
    stroke: '#141820',
  },
};

const SUN_RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  const spread = 0.23;
  const inner = 34.5;
  const outer = 48.5;
  const x1 = 50 + inner * Math.cos(a - spread);
  const y1 = 50 + inner * Math.sin(a - spread);
  const x2 = 50 + outer * Math.cos(a);
  const y2 = 50 + outer * Math.sin(a);
  const x3 = 50 + inner * Math.cos(a + spread);
  const y3 = 50 + inner * Math.sin(a + spread);
  return `${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)}`;
});

export function SuitIcon({
  color,
  detail = false,
  className = '',
}: {
  color: CardColor;
  detail?: boolean;
  className?: string;
}) {
  const { fill, stroke } = COLOR_THEME[color];
  const sw = detail ? 2.6 : 0;

  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      {color === 'R' && (
        <>
          {SUN_RAYS.map((pts, idx) => (
            <polygon key={idx} points={pts} fill={fill} />
          ))}
          <circle cx="50" cy="50" r="29.5" fill={fill} stroke={stroke} strokeWidth={sw} />
        </>
      )}
      {color === 'Y' && (
        <path
          d="M 14,10 H 86 V 46 C 86,73 66,87 50,95 C 34,87 14,73 14,46 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      )}
      {color === 'G' && (
        <polygon
          points="50,5 95,50 50,95 5,50"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      )}
      {color === 'B' && (
        <polygon
          points="50,7 95,89 5,89"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      )}
      {color === 'P' && (
        <path
          d="M 33,8 H 67 V 33 H 92 V 67 H 67 V 92 H 33 V 67 H 8 V 33 H 33 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      )}
      {color === 'T' && (
        <>
          <circle cx="50" cy="50" r="42" fill={fill} stroke={stroke} strokeWidth={sw} />
          {detail && (
            <circle
              cx="50"
              cy="50"
              r="34.5"
              fill="none"
              stroke="rgba(250,246,238,0.28)"
              strokeWidth="2"
            />
          )}
        </>
      )}
    </svg>
  );
}

export function cardAriaLabel(card: CardId): string {
  return `${strings.colors[colorOf(card)]} ${rankOf(card)}`;
}

export function PlayingCard({
  card,
  faceDown = false,
  selected = false,
  pickupSelectable = false,
  pickupSelected = false,
  interactive = false,
  disabled = false,
  ariaLabel,
  onClick,
  size = 'md',
  className = '',
}: {
  card?: CardId;
  faceDown?: boolean;
  selected?: boolean;
  pickupSelectable?: boolean;
  pickupSelected?: boolean;
  interactive?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  onClick?: () => void;
  size?: CardSize;
  className?: string;
}) {
  const dims = SIZE_CLASSES[size];

  if (faceDown || !card) {
    return (
      <div
        aria-hidden="true"
        className={`${dims} ${className} flex items-center justify-center border border-brass/55 bg-[#1b1635] shadow-md`}
      >
        <div className="flex h-[82%] w-[80%] items-center justify-center rounded-xs border border-brass/35 bg-[repeating-linear-gradient(45deg,rgba(201,162,74,0.16)_0_3px,transparent_3px_6px)]">
          <svg viewBox="0 0 100 100" className="size-[44%]">
            {SUN_RAYS.map((pts, idx) => (
              <polygon key={idx} points={pts} fill="rgba(201,162,74,0.65)" />
            ))}
            <circle cx="50" cy="50" r="28" fill="rgba(201,162,74,0.65)" />
          </svg>
        </div>
      </div>
    );
  }

  const color = colorOf(card);
  const rank = rankOf(card);
  const theme = COLOR_THEME[color];
  const indexStyle: CSSProperties = { fontSize: '21cqw' };

  const content =
    size === 'xs' ? (
      <span className="relative flex h-full w-full items-center justify-center">
        <SuitIcon color={color} detail className="size-[84cqw] drop-shadow-xs" />
        <span
          style={{ fontSize: '34cqw' }}
          className={`absolute leading-none font-black text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.5)] ${theme.digitOffsetY ?? ''}`}
        >
          {rank}
        </span>
      </span>
    ) : (
      <span className="flex h-full w-full flex-col justify-between p-[6.5cqw]">
        <span
          className="flex items-center justify-between leading-none font-black"
          style={indexStyle}
        >
          <span>{rank}</span>
          <SuitIcon color={color} className="size-[19cqw]" />
        </span>

        <span className="relative my-auto flex items-center justify-center self-center">
          <SuitIcon color={color} detail className="size-[74cqw] drop-shadow-xs" />
          <span
            style={{ fontSize: '31cqw' }}
            className={`absolute leading-none font-black text-white [text-shadow:0_1px_2.5px_rgba(0,0,0,0.55)] ${theme.digitOffsetY ?? ''}`}
          >
            {rank}
          </span>
        </span>

        <span
          className="flex items-center justify-between rotate-180 leading-none font-black"
          style={indexStyle}
        >
          <span>{rank}</span>
          <SuitIcon color={color} className="size-[19cqw]" />
        </span>

        {pickupSelected && (
          <span
            aria-hidden="true"
            className="absolute top-[5cqw] left-1/2 flex size-[22cqw] -translate-x-1/2 items-center justify-center rounded-full bg-brass text-[14cqw] leading-none font-black text-felt-950 shadow"
          >
            ↓
          </span>
        )}
      </span>
    );

  const ringClass = selected
    ? 'z-30 -translate-y-[26%] scale-105 ring-3 ring-brass shadow-[0_18px_32px_rgba(0,0,0,0.65)]'
    : pickupSelected
      ? 'z-20 -translate-y-1.5 scale-105 ring-3 ring-brass shadow-[0_14px_28px_rgba(0,0,0,0.6)]'
      : pickupSelectable
        ? 'ring-2 ring-brass/65 hover:-translate-y-1 hover:ring-brass'
        : '';

  const baseClass = `@container ${dims} ${className} relative overflow-hidden border-2 ${theme.border} bg-[#faf6ee] ${theme.text} ${ringClass} font-bold shadow-[0_6px_16px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(255,255,255,0.65)] select-none transition-[transform,box-shadow,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]`;

  if (onClick) {
    return (
      <button
        type="button"
        aria-label={ariaLabel ?? `Select ${cardAriaLabel(card)}`}
        aria-pressed={selected || pickupSelected}
        disabled={disabled}
        onClick={onClick}
        className={`${baseClass} ${
          interactive && !disabled
            ? selected
              ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-brass'
              : 'cursor-pointer hover:z-20 hover:-translate-y-[14%] focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-brass'
            : 'cursor-default'
        }`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
}

export function CardBackFan({ count }: { count: number }) {
  const shown = Math.min(count, 9);
  if (shown <= 0) return null;
  return (
    <div aria-hidden="true" className="flex items-center">
      {Array.from({ length: shown }).map((_, i) => (
        <div
          key={i}
          style={{
            width: 'var(--ar-opp-w, 2.4rem)',
            height: 'var(--ar-opp-h, 3.4rem)',
            marginLeft: i > 0 ? 'calc(var(--ar-opp-w, 2.4rem) * -0.62)' : undefined,
          }}
          className="rounded-md border border-brass/60 bg-[#1b1635] p-[2px] shadow-md"
        >
          <div className="h-full w-full rounded-xs border border-brass/25 bg-[repeating-linear-gradient(45deg,rgba(201,162,74,0.16)_0_3px,transparent_3px_6px)]" />
        </div>
      ))}
    </div>
  );
}
