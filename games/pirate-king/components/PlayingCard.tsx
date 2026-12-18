'use client';

import type { CSSProperties } from 'react';
import { cardKind, rankOf, suitOf } from '@/games/pirate-king/engine/cards';
import type { CardId, CardKind, Suit } from '@/games/pirate-king/engine/cards';
import type { ScaryMaryMode } from '@/games/pirate-king/engine/types';
import { strings } from '@/games/pirate-king/lib/strings';

export type CardSize = 'xs' | 'trick' | 'md';

const SIZE_CLASSES: Record<CardSize, string> = {
  xs: 'h-[var(--pk-mini-h,2.4rem)] w-[var(--pk-mini-w,1.7rem)] rounded-[calc(var(--pk-mini-w,1.7rem)*0.14)]',
  trick:
    'h-[var(--pk-trick-h,6.8rem)] w-[var(--pk-trick-w,4.8rem)] rounded-[calc(var(--pk-trick-w,4.8rem)*0.1)]',
  md: 'h-[var(--pk-hand-h,7.2rem)] w-[var(--pk-hand-w,5.05rem)] rounded-[calc(var(--pk-hand-w,5.05rem)*0.1)]',
};

const SUIT_THEME: Record<
  Suit,
  { text: string; badgeBg: string; border: string; faceTint: string }
> = {
  Y: {
    text: 'text-[#eab308] [text-shadow:0_0.5px_1px_rgba(66,32,6,0.45)]',
    badgeBg: 'bg-[#fef9c3]',
    border: 'border-[#eab308]/65',
    faceTint: 'bg-[#fffef7]',
  },
  B: {
    text: 'text-[#1d4ed8]',
    badgeBg: 'bg-[#dbeafe]',
    border: 'border-[#2563eb]/50',
    faceTint: 'bg-[#f8fbff]',
  },
  R: {
    text: 'text-[#b91c1c]',
    badgeBg: 'bg-[#fee2e2]',
    border: 'border-[#dc2626]/50',
    faceTint: 'bg-[#fff9f9]',
  },
  K: {
    text: 'text-[#faf6ee]',
    badgeBg: 'bg-[#27272a]',
    border: 'border-brass ring-1 ring-brass/70',
    faceTint: 'bg-[#18181b]',
  },
};

const SPECIAL_THEME: Record<
  Exclude<CardKind, 'suit'>,
  {
    short: string;
    title: string;
    symbol: string;
    coin?: string;
    bg: string;
    text: string;
    border: string;
  }
> = {
  escape: {
    short: '0',
    title: strings.cards.escape,
    symbol: '🏳',
    bg: 'bg-[#f1f5f9]',
    text: 'text-[#334155]',
    border: 'border-[#94a3b8]',
  },
  pirate: {
    short: 'PIR',
    title: strings.cards.pirate,
    symbol: '⚔',
    bg: 'bg-[#451a1a]',
    text: 'text-[#fde68a]',
    border: 'border-[#f87171]/70',
  },
  mermaid: {
    short: 'MER',
    title: strings.cards.mermaid,
    symbol: '🧜',
    coin: '+50',
    bg: 'bg-[#0f3d4c]',
    text: 'text-[#a5f3fc]',
    border: 'border-[#22d3ee]/70',
  },
  scaryMary: {
    short: 'SM',
    title: strings.cards.scaryMary,
    symbol: '⚔/🏳',
    bg: 'bg-[linear-gradient(135deg,#451a1a_0%,#451a1a_50%,#1e293b_50%,#1e293b_100%)]',
    text: 'text-[#fde68a]',
    border: 'border-brass',
  },
  pirateKing: {
    short: 'PK',
    title: strings.cards.pirateKing,
    symbol: '👑',
    coin: '+30',
    bg: 'bg-[radial-gradient(circle_at_center,#3b1d5e_0%,#140c1f_100%)]',
    text: 'text-brass',
    border: 'border-2 border-brass ring-1 ring-brass/80',
  },
};

export function cardAriaLabel(card: CardId, scaryMaryAs?: ScaryMaryMode): string {
  const kind = cardKind(card);
  if (kind === 'suit') {
    return `${strings.suits[suitOf(card)!]} ${rankOf(card)!}`;
  }
  if (kind === 'scaryMary' && scaryMaryAs) {
    return `${strings.cards.scaryMary} (${scaryMaryAs})`;
  }
  return SPECIAL_THEME[kind].title;
}

export function PlayingCard({
  card,
  faceDown = false,
  playable = false,
  disabled = false,
  dimmed = false,
  scaryMaryAs,
  onClick,
  size = 'md',
  className = '',
}: {
  card?: CardId;
  faceDown?: boolean;
  playable?: boolean;
  disabled?: boolean;
  dimmed?: boolean;
  scaryMaryAs?: ScaryMaryMode;
  onClick?: () => void;
  size?: CardSize;
  className?: string;
}) {
  const dims = SIZE_CLASSES[size];

  if (faceDown || !card) {
    return (
      <div
        aria-hidden="true"
        className={`${dims} ${className} flex items-center justify-center border border-brass/55 bg-[#162238] shadow-md`}
      >
        <div className="flex h-[82%] w-[80%] items-center justify-center rounded-xs border border-brass/35 bg-[repeating-linear-gradient(45deg,rgba(201,162,74,0.15)_0_3px,transparent_3px_6px)] text-xs text-brass/65">
          ☠
        </div>
      </div>
    );
  }

  const kind = cardKind(card);
  const indexStyle: CSSProperties = { fontSize: size === 'xs' ? '36cqw' : '22cqw' };

  let faceBg: string;
  let textClass: string;
  let borderClass: string;
  let content: React.ReactNode;

  if (kind === 'suit') {
    const suit = suitOf(card)!;
    const rank = rankOf(card)!;
    const theme = SUIT_THEME[suit];
    const sym = strings.suitSymbols[suit];
    faceBg = theme.faceTint;
    textClass = theme.text;
    borderClass = theme.border;
    content = (
      <span className="flex h-full w-full flex-col justify-between p-[6cqw]">
        <span
          className="flex items-center gap-[2cqw] leading-none font-extrabold"
          style={indexStyle}
        >
          <span>{rank}</span>
          <span className="text-[0.85em]">{sym}</span>
        </span>
        <span className="my-auto flex flex-col items-center justify-center leading-none">
          <span style={{ fontSize: size === 'xs' ? '44cqw' : '46cqw' }}>{sym}</span>
          {size !== 'xs' && suit === 'K' && (
            <span className="mt-[2cqw] text-[13cqw] tracking-wider text-brass uppercase">
              Trump
            </span>
          )}
        </span>
        {size !== 'xs' && (
          <span
            className="flex items-center gap-[2cqw] self-end rotate-180 leading-none font-extrabold"
            style={indexStyle}
          >
            <span>{rank}</span>
            <span className="text-[0.85em]">{sym}</span>
          </span>
        )}
      </span>
    );
  } else {
    const spec = SPECIAL_THEME[kind];
    faceBg = spec.bg;
    textClass = spec.text;
    borderClass = spec.border;
    content = (
      <span className="flex h-full w-full flex-col justify-between p-[6cqw]">
        <span className="flex items-center justify-between leading-none font-extrabold">
          <span style={{ fontSize: size === 'xs' ? '32cqw' : '19cqw' }}>{spec.short}</span>
          {spec.coin && size !== 'xs' && (
            <span
              style={{ fontSize: '15cqw' }}
              className="rounded-full bg-brass px-[5cqw] py-[1.5cqw] font-black text-felt-950"
            >
              {spec.coin}
            </span>
          )}
        </span>
        <span className="my-auto flex flex-col items-center justify-center gap-[2cqw] text-center leading-tight">
          <span style={{ fontSize: size === 'xs' ? '42cqw' : '38cqw' }}>
            {kind === 'scaryMary' && scaryMaryAs
              ? scaryMaryAs === 'pirate'
                ? '⚔'
                : '🏳'
              : spec.symbol}
          </span>
          {size !== 'xs' && (
            <span
              style={{ fontSize: '14.5cqw' }}
              className="font-extrabold tracking-tight uppercase"
            >
              {spec.title}
            </span>
          )}
          {size !== 'xs' && kind === 'scaryMary' && scaryMaryAs && (
            <span
              style={{ fontSize: '13cqw' }}
              className="rounded bg-black/50 px-[5cqw] py-[1cqw] font-bold text-parchment uppercase"
            >
              {scaryMaryAs}
            </span>
          )}
        </span>
        {size !== 'xs' && (
          <span
            style={{ fontSize: '16cqw' }}
            className="self-end rotate-180 leading-none font-extrabold opacity-80"
          >
            {spec.short}
          </span>
        )}
      </span>
    );
  }

  const baseClass = `@container ${dims} ${className} relative overflow-hidden border ${borderClass} ${faceBg} ${textClass} font-bold shadow-md select-none transition-[transform,box-shadow,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
    dimmed ? 'brightness-70 saturate-50' : ''
  }`;

  if (onClick) {
    return (
      <button
        type="button"
        aria-label={`Play ${cardAriaLabel(card, scaryMaryAs)}`}
        disabled={disabled}
        onClick={onClick}
        className={`${baseClass} ${
          playable && !disabled
            ? 'cursor-pointer hover:z-30 hover:-translate-y-[26%] hover:scale-105 hover:shadow-[0_18px_32px_rgba(0,0,0,0.6)] focus-visible:z-30 focus-visible:-translate-y-[26%] focus-visible:scale-105 focus-visible:outline-2 focus-visible:outline-brass'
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
  const shown = Math.min(count, 10);
  if (shown <= 0) return null;
  return (
    <div aria-hidden="true" className="flex items-center">
      {Array.from({ length: shown }).map((_, i) => (
        <div
          key={i}
          style={{
            width: 'var(--pk-opp-w, 2.5rem)',
            height: 'var(--pk-opp-h, 3.55rem)',
            marginLeft: i > 0 ? 'calc(var(--pk-opp-w, 2.5rem) * -0.62)' : undefined,
          }}
          className="rounded-md border border-brass/60 bg-[#162238] p-[2px] shadow-md"
        >
          <div className="h-full w-full rounded-xs border border-brass/25 bg-[repeating-linear-gradient(45deg,rgba(201,162,74,0.16)_0_3px,transparent_3px_6px)]" />
        </div>
      ))}
    </div>
  );
}
