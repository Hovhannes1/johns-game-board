'use client';

import type { CSSProperties } from 'react';
import { rankOf, suitOf } from '@/games/bazar-blot/engine/cards';
import type { CardId, Rank } from '@/games/bazar-blot/engine/cards';
import { strings } from '@/games/bazar-blot/lib/strings';

export type CardSize = 'xs' | 'combo' | 'trick' | 'md';

// Normalized [x%, y%, inverted?] pip coordinates inside the card's center pip box.
const PIP_LAYOUTS: Partial<Record<Rank, readonly [number, number, boolean?][]>> = {
  '7': [
    [25, 16],
    [75, 16],
    [50, 33],
    [25, 50],
    [75, 50],
    [25, 84, true],
    [75, 84, true],
  ],
  '8': [
    [25, 16],
    [75, 16],
    [50, 33],
    [25, 50],
    [75, 50],
    [50, 67, true],
    [25, 84, true],
    [75, 84, true],
  ],
  '9': [
    [25, 14],
    [75, 14],
    [25, 38],
    [75, 38],
    [50, 50],
    [25, 62, true],
    [75, 62, true],
    [25, 86, true],
    [75, 86, true],
  ],
  '10': [
    [25, 14],
    [75, 14],
    [50, 26],
    [25, 38],
    [75, 38],
    [25, 62, true],
    [75, 62, true],
    [50, 74, true],
    [25, 86, true],
    [75, 86, true],
  ],
};

/**
 * Every piece of card artwork is sized in `cqw` (1% of the card's own width), so the corner
 * indices, pips and court art grow with the card instead of staying a fixed pixel size.
 * `index` = corner rank+suit, `pip` = suit symbols on number cards, `solo` = lone centre symbol.
 */
const FACE_SCALE: Record<CardSize, { index: number; pip: number; pipDense: number; solo: number }> =
  {
    md: { index: 25, pip: 19, pipDense: 16.5, solo: 62 },
    trick: { index: 25, pip: 19, pipDense: 16.5, solo: 62 },
    combo: { index: 31, pip: 19, pipDense: 16.5, solo: 50 },
    xs: { index: 40, pip: 19, pipDense: 16.5, solo: 48 },
  };

function CourtIllustration({ rank, symbol }: { rank: 'J' | 'Q' | 'K'; symbol: string }) {
  return (
    <div className="relative mx-[7%] my-[3%] flex flex-1 flex-col items-center justify-center rounded border border-brass/50 bg-brass/10">
      {rank === 'J' && (
        <svg
          viewBox="0 0 32 32"
          className="h-[66%] w-[72%]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path
            d="M16 4l8 4v7c0 6-3.5 10.5-8 13-4.5-2.5-8-7-8-13V8l8-4z"
            fill="currentColor"
            fillOpacity="0.12"
          />
          <path d="M16 9v14M12 13h8" />
        </svg>
      )}
      {rank === 'Q' && (
        <svg
          viewBox="0 0 32 32"
          className="h-[66%] w-[72%]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M6 22l2-10 5 4 3-7 3 7 5-4 2 10H6z" fill="currentColor" fillOpacity="0.14" />
          <circle cx="16" cy="7" r="1.5" fill="currentColor" />
          <path d="M7 25h18" />
        </svg>
      )}
      {rank === 'K' && (
        <svg
          viewBox="0 0 32 32"
          className="h-[66%] w-[72%]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path
            d="M5 22l2-11 4.5 5L16 7l4.5 9L25 11l2 11H5z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path d="M16 3v4M14 5h4M6 25h20" />
        </svg>
      )}
      <span
        className="absolute right-[4%] bottom-0 leading-none opacity-80"
        style={{ fontSize: '17cqw' }}
      >
        {symbol}
      </span>
    </div>
  );
}

function CardCenter({ rank, symbol, size }: { rank: Rank; symbol: string; size: CardSize }) {
  const scale = FACE_SCALE[size];

  if (size === 'xs' || size === 'combo') {
    return (
      <span className="self-center leading-none" style={{ fontSize: `${scale.solo}cqw` }}>
        {symbol}
      </span>
    );
  }

  if (rank === 'J' || rank === 'Q' || rank === 'K') {
    return <CourtIllustration rank={rank} symbol={symbol} />;
  }

  const pips = PIP_LAYOUTS[rank];
  if (!pips) {
    return (
      <span className="self-center leading-none" style={{ fontSize: `${scale.solo}cqw` }}>
        {symbol}
      </span>
    );
  }

  const pipSize = rank === '9' || rank === '10' ? scale.pipDense : scale.pip;
  return (
    <div className="relative mx-[8%] flex-1">
      {pips.map(([x, y, inv], idx) => (
        <span
          key={idx}
          style={{ left: `${x}%`, top: `${y}%`, fontSize: `${pipSize}cqw` }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 leading-none ${
            inv ? 'rotate-180' : ''
          }`}
        >
          {symbol}
        </span>
      ))}
    </div>
  );
}

const SIZE_CLASSES: Record<CardSize, string> = {
  xs: 'h-[var(--blot-mini-h,2.4rem)] w-[var(--blot-mini-w,1.7rem)] rounded-[calc(var(--blot-mini-w,1.7rem)*0.14)]',
  combo:
    'h-[var(--blot-combo-h,3.6rem)] w-[var(--blot-combo-w,2.55rem)] rounded-[calc(var(--blot-combo-w,2.55rem)*0.12)]',
  trick:
    'h-[var(--blot-trick-h,7rem)] w-[var(--blot-trick-w,5rem)] rounded-[calc(var(--blot-trick-w,5rem)*0.09)]',
  md: 'h-[var(--blot-hand-h,7.5rem)] w-[var(--blot-hand-w,5.3rem)] rounded-[calc(var(--blot-hand-w,5.3rem)*0.09)]',
};

const INNER_PADDING: Record<CardSize, string> = {
  xs: '4cqw',
  combo: '6cqw',
  trick: '6cqw',
  md: '6cqw',
};

export function PlayingCard({
  card,
  faceDown = false,
  isTrump = false,
  playable = false,
  disabled = false,
  onClick,
  size = 'md',
  className = '',
}: {
  card?: CardId;
  faceDown?: boolean;
  isTrump?: boolean;
  playable?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  size?: CardSize;
  className?: string;
}) {
  const dims = SIZE_CLASSES[size];

  if (faceDown || !card) {
    return (
      <div
        aria-hidden="true"
        className={`${dims} ${className} flex items-center justify-center border border-brass/50 bg-[#1a2b4c] shadow-md`}
      >
        <div className="h-[82%] w-[80%] rounded-sm border border-brass/30 bg-[repeating-linear-gradient(45deg,rgba(201,168,76,0.14)_0_3px,transparent_3px_6px)]" />
      </div>
    );
  }

  const rank = rankOf(card);
  const suit = suitOf(card);
  const symbol = strings.suitSymbols[suit];
  const isRed = suit === 'H' || suit === 'D';
  const colorClass = isRed ? 'text-[#b91c1c]' : 'text-[#18181b]';
  const label = `Play ${rank} of ${strings.suits[suit]}`;
  const indexStyle: CSSProperties = { fontSize: `${FACE_SCALE[size].index}cqw` };

  const faceBg = onClick && (!playable || disabled) ? 'bg-[#c9c3b8]' : 'bg-[#faf6ee]';
  const baseClass = `@container ${dims} ${className} relative border ${faceBg} font-bold shadow-md select-none transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${colorClass} ${
    isTrump ? 'ring-2 ring-brass border-brass' : 'border-black/25'
  }`;

  const content = (
    <span
      className="flex h-full w-full flex-col justify-between"
      style={{ padding: INNER_PADDING[size] }}
    >
      <span className="text-left leading-none" style={indexStyle}>
        {rank}
        <span className="ml-[3%]">{symbol}</span>
      </span>
      <CardCenter rank={rank} symbol={symbol} size={size} />
      {size !== 'xs' && (
        <span className="self-end rotate-180 leading-none" style={indexStyle}>
          {rank}
          <span className="ml-[3%]">{symbol}</span>
        </span>
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className={`${baseClass} ${
          playable && !disabled
            ? 'cursor-pointer hover:z-30 hover:-translate-y-[28%] hover:scale-105 hover:shadow-[0_18px_32px_rgba(0,0,0,0.55)] focus-visible:z-30 focus-visible:-translate-y-[28%] focus-visible:scale-105 focus-visible:outline-2 focus-visible:outline-brass'
            : 'cursor-default'
        }`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
}

export function CardBackFan({
  count,
  orientation = 'horizontal',
}: {
  count: number;
  orientation?: 'horizontal' | 'vertical';
}) {
  const shown = Math.min(count, 8);
  if (shown <= 0) return null;
  const isVertical = orientation === 'vertical';
  return (
    <div aria-hidden="true" className={`flex items-center ${isVertical ? 'flex-col' : 'flex-row'}`}>
      {Array.from({ length: shown }).map((_, i) => (
        <div
          key={i}
          style={
            isVertical
              ? {
                  width: 'var(--blot-opp-h, 4.8rem)',
                  height: 'var(--blot-opp-w, 3.4rem)',
                  marginTop: i > 0 ? 'calc(var(--blot-opp-w, 3.4rem) * -0.58)' : undefined,
                }
              : {
                  width: 'var(--blot-opp-w, 3.4rem)',
                  height: 'var(--blot-opp-h, 4.8rem)',
                  marginLeft: i > 0 ? 'calc(var(--blot-opp-w, 3.4rem) * -0.52)' : undefined,
                }
          }
          className="rounded-lg border border-brass/65 bg-[#1a2b4c] p-[3px] shadow-md"
        >
          <div className="h-full w-full rounded-sm border border-brass/30 bg-[repeating-linear-gradient(45deg,rgba(201,168,76,0.18)_0_3px,transparent_3px_6px)]" />
        </div>
      ))}
    </div>
  );
}
