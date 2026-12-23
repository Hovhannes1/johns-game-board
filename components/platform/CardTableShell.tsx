'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { FloatingChat } from '@/components/online/FloatingChat';
import { FloatingRules } from '@/components/platform/GameRules';
import { Button, Dialog } from '@/platform/ui/Dialog';

export interface TurnClock {
  fraction: number;
  seconds: number;
}

/**
 * Remaining-time fraction for the current turn. The room publishes a deadline epoch,
 * so total duration is captured the first time each distinct deadline is observed.
 */
export function useTurnClock(
  deadline: number | null | undefined,
  clockOffset: number,
  active: boolean,
): TurnClock | null {
  const [now, setNow] = useState(() => Date.now());
  const [span, setSpan] = useState<{ deadline: number; total: number } | null>(null);
  const live = active && typeof deadline === 'number';

  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [live]);

  useEffect(() => {
    if (!live || typeof deadline !== 'number') return;
    const id = setTimeout(
      () =>
        setSpan((prev) =>
          prev?.deadline === deadline
            ? prev
            : { deadline, total: Math.max(1000, deadline - (Date.now() + clockOffset)) },
        ),
      0,
    );
    return () => clearTimeout(id);
  }, [live, deadline, clockOffset]);

  if (!live || typeof deadline !== 'number') return null;
  const remaining = Math.max(0, deadline - (now + clockOffset));
  const total = span?.deadline === deadline ? span.total : Math.max(remaining, 1000);
  return {
    fraction: Math.min(1, remaining / total),
    seconds: Math.ceil(remaining / 1000),
  };
}

export function NamePlate({
  name,
  online,
  isCurrent,
  clock,
  meta,
  orientation = 'horizontal',
}: {
  name: string;
  online: boolean;
  isCurrent: boolean;
  clock: TurnClock | null;
  /** Optional inline chips rendered after the name (score, hand count, dealer/starter badge). */
  meta?: ReactNode;
  orientation?: 'horizontal' | 'vertical-left' | 'vertical-right';
}) {
  const isVertical = orientation !== 'horizontal';
  const low = clock !== null && clock.seconds <= 10;
  const fraction = clock ? clock.fraction : 1;

  return (
    <div
      data-turn={isCurrent ? 'true' : undefined}
      style={{ fontSize: 'var(--ct-fs-name)' }}
      className={`relative flex items-center gap-[0.4em] overflow-hidden border-2 leading-none shadow-lg backdrop-blur-xs ${
        isVertical
          ? 'rounded-full px-[0.52em] py-[0.3em] [writing-mode:vertical-rl]'
          : 'rounded-full px-[0.82em] py-[0.36em]'
      } ${orientation === 'vertical-left' ? 'rotate-180' : ''} ${
        isCurrent
          ? `blot-turn-glow ${low ? 'border-[#ef4444]' : 'border-brass'} bg-felt-950 text-parchment`
          : 'border-parchment/25 bg-felt-950/95 text-parchment'
      }`}
    >
      {isCurrent && (
        <span
          aria-hidden="true"
          data-testid="turn-bar"
          style={{
            transform: isVertical ? `scaleY(${fraction})` : `scaleX(${fraction})`,
            transition: 'transform 260ms linear',
          }}
          className={`absolute inset-0 ${isVertical ? 'origin-top' : 'origin-left'} ${
            low ? 'bg-[#ef4444]/55' : 'bg-brass/55'
          }`}
        />
      )}
      <span
        aria-hidden="true"
        className={`relative size-[0.56em] shrink-0 rounded-full ${online ? 'bg-gem-emerald' : 'bg-[#f0a0a8]'}`}
      />
      <span
        className={`relative truncate font-semibold [text-shadow:0_1px_2px_rgba(0,0,0,0.75)] ${
          isVertical ? 'max-h-[8em]' : 'max-w-[7.2em]'
        }`}
      >
        {name}
      </span>
      {meta}
      {clock && (
        <span
          className={`relative text-[0.83em] font-bold tabular-nums [text-shadow:0_1px_2px_rgba(0,0,0,0.75)] ${
            low ? 'text-[#fecaca]' : 'text-parchment'
          }`}
        >
          {clock.seconds}s
        </span>
      )}
    </div>
  );
}

export function CardBackFan({
  count,
  maxShown = 10,
  orientation = 'horizontal',
  backBgClass = 'bg-[#162238]',
  overlap = -0.62,
}: {
  count: number;
  maxShown?: number;
  orientation?: 'horizontal' | 'vertical';
  backBgClass?: string;
  overlap?: number;
}) {
  const shown = Math.min(count, maxShown);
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
                  width: 'var(--ct-opp-h, 4.8rem)',
                  height: 'var(--ct-opp-w, 3.4rem)',
                  marginTop: i > 0 ? 'calc(var(--ct-opp-w, 3.4rem) * -0.58)' : undefined,
                }
              : {
                  width: 'var(--ct-opp-w, 2.5rem)',
                  height: 'var(--ct-opp-h, 3.55rem)',
                  marginLeft: i > 0 ? `calc(var(--ct-opp-w, 2.5rem) * ${overlap})` : undefined,
                }
          }
          className={`rounded-md border border-brass/60 ${backBgClass} p-[2px] shadow-md`}
        >
          <div className="h-full w-full rounded-xs border border-brass/25 bg-[repeating-linear-gradient(45deg,rgba(201,162,74,0.16)_0_3px,transparent_3px_6px)]" />
        </div>
      ))}
    </div>
  );
}

export type RimSlot = 'left' | 'top-left' | 'top' | 'top-right' | 'right';

export const RIM_SLOTS_BY_OPP_COUNT: Record<number, readonly RimSlot[]> = {
  1: ['top'],
  2: ['top-left', 'top-right'],
  3: ['left', 'top', 'right'],
  4: ['left', 'top-left', 'top-right', 'right'],
  5: ['left', 'top-left', 'top', 'top-right', 'right'],
};

const RIM_SLOT_CLASS: Record<RimSlot, string> = {
  top: 'absolute -top-[calc(var(--ct-opp-h)*0.44)] left-1/2 -translate-x-1/2 z-20',
  'top-left': 'absolute -top-[calc(var(--ct-opp-h)*0.44)] left-[26%] -translate-x-1/2 z-20',
  'top-right': 'absolute -top-[calc(var(--ct-opp-h)*0.44)] left-[74%] -translate-x-1/2 z-20',
  left: 'absolute top-[48%] -left-[calc(var(--ct-opp-w)*0.55)] -translate-y-1/2 z-20',
  right: 'absolute top-[48%] -right-[calc(var(--ct-opp-w)*0.55)] -translate-y-1/2 z-20',
};

const BASE_TABLE_VARS: Record<string, string> = {
  '--ct-u': 'min(1dvh, 0.955vw)',
  '--ct-hand-w': 'max(2.85rem, calc(var(--ct-u) * 14.5))',
  '--ct-hand-h': 'calc(var(--ct-hand-w) * 1.42)',
  '--ct-center-w': 'max(2.6rem, calc(var(--ct-u) * 12.4))',
  '--ct-center-h': 'calc(var(--ct-center-w) * 1.42)',
  '--ct-opp-w': 'max(1.85rem, calc(var(--ct-u) * 7.3))',
  '--ct-opp-h': 'calc(var(--ct-opp-w) * 1.42)',
  '--ct-mini-w': 'max(1.6rem, calc(var(--ct-u) * 3.2))',
  '--ct-mini-h': 'calc(var(--ct-mini-w) * 1.42)',
  '--ct-fs-bubble': 'clamp(0.75rem, calc(var(--ct-u) * 1.85), 1.45rem)',
  '--ct-fs-name': 'clamp(0.7rem, calc(var(--ct-u) * 1.65), 1.35rem)',
  '--ct-fs-panel': 'clamp(0.78rem, calc(var(--ct-u) * 1.85), 1.5rem)',
  '--ct-fs-score': 'clamp(0.74rem, calc(var(--ct-u) * 1.55), 1.3rem)',
};

const COMPACT_5P_VARS: Record<string, string> = {
  '--ct-center-w': 'max(2.2rem, calc(var(--ct-u) * 10.6))',
  '--ct-opp-w': 'max(1.65rem, calc(var(--ct-u) * 6.5))',
};

export interface CardTableShellProps<Card = string> {
  gameId: string;
  version: number;
  isMyTurn: boolean;
  /** Screen-reader live turn announcement. */
  turnAnnouncement: string;
  /** Top-left round/hand badge text (e.g. "Hand 5/10", "Round 3"). */
  roundLabel: string;
  /** Optional extra pills/buttons placed in the top-left HUD next to the round badge. */
  hudExtra?: ReactNode;
  statusChip?: ReactNode;
  /** Top-right scoreboard widget. */
  scoreboard: ReactNode;
  error?: string | null;
  /** Tightens center cards and rim opponent fans automatically for 5–6 player tables. */
  compactRim?: boolean;
  /** Optional CSS custom-property overrides (e.g. larger 8-card hand scale). */
  styleVars?: CSSProperties;
  /** Tailwind background class for the inner felt surface. */
  feltBgClass?: string;
  /** Optional override for the outer arena padding/margins. */
  arenaFrameClass?: string;
  /**
   * Opponent seat nodes in clockwise order from the viewer (`1..5` items).
   * Placed automatically around the wooden rim (`left`, `top-left`, `top`, `top-right`, `right`).
   */
  opponents?: readonly ReactNode[];
  /** Custom rim nodes when a game positions side seats itself (e.g. vertical side fans). */
  customRim?: ReactNode;
  /** Center of the felt table (trick area, bidding panel, middle climbing set, etc.). */
  children: ReactNode;
  /** Optional absolute overlays inside the felt rail (viewer nameplate, inline prompts, bonus button). */
  arenaOverlay?: ReactNode;
  /** Viewer's sorted hand cards rendered in the parabolic bottom fan. */
  hand?: {
    cards: readonly Card[];
    keyOf: (card: Card) => string;
    renderCard: (card: Card, index: number) => ReactNode;
    overlapFactor?: number;
    degStep?: number;
    arcStep?: number;
  };
  side?: ReactNode;
  chatOpenLabel?: string;
  chatCloseLabel?: string;
  onExit: () => void;
  exitCopy: { title: string; body: string; confirm: string };
  /** End-of-round/hand summary dialogs and match-end modals. */
  modals?: ReactNode;
}

/**
 * Shared zero-scroll card-game table shell: fluid viewport sizing, top HUD, Leave dialog,
 * wooden-rimmed oval felt arena, 2–6 player clockwise rim seating, parabolic bottom hand fan,
 * bottom-left FloatingRules, and bottom-right FloatingChat.
 */
export function CardTableShell<Card = string>({
  gameId,
  version,
  isMyTurn,
  turnAnnouncement,
  roundLabel,
  hudExtra,
  statusChip,
  scoreboard,
  error,
  compactRim = false,
  styleVars,
  feltBgClass = 'bg-[radial-gradient(ellipse_at_center,#1f5c3a_0%,#133b25_70%,#0d291a_100%)]',
  arenaFrameClass = 'mt-[calc(var(--ct-opp-h)*0.55)] mb-[calc(var(--ct-hand-h)*0.5)] px-[calc(var(--ct-opp-w)*0.65)]',
  opponents,
  customRim,
  children,
  arenaOverlay,
  hand,
  side,
  chatOpenLabel = 'Open chat',
  chatCloseLabel = 'Close chat',
  onExit,
  exitCopy,
  modals,
}: CardTableShellProps<Card>) {
  const [confirmExit, setConfirmExit] = useState(false);

  const mergedVars: CSSProperties = {
    ...(BASE_TABLE_VARS as CSSProperties),
    ...(compactRim ? (COMPACT_5P_VARS as CSSProperties) : {}),
    ...styleVars,
  };

  const rimSlots =
    opponents && opponents.length > 0
      ? (RIM_SLOTS_BY_OPP_COUNT[opponents.length] ?? RIM_SLOTS_BY_OPP_COUNT[3]!)
      : [];

  const cards = hand?.cards ?? [];
  const overlapFactor = hand?.overlapFactor ?? (cards.length >= 8 ? -0.39 : -0.3);
  const degStep = hand?.degStep ?? (cards.length >= 8 ? 1.75 : 2.25);
  const arcStep = hand?.arcStep ?? (cards.length >= 8 ? 0.72 : 1.05);

  return (
    <div
      data-version={version}
      data-my-turn={isMyTurn ? 'true' : 'false'}
      style={mergedVars}
      className="relative flex h-dvh w-full flex-col justify-between overflow-clip bg-felt-950 select-none"
    >
      <span role="status" className="sr-only">
        {turnAnnouncement}
      </span>

      {/* Top HUD */}
      <header className="pointer-events-none z-30 flex shrink-0 items-start justify-between gap-2 px-2.5 pt-2 landscape:absolute landscape:inset-x-3 landscape:top-2 landscape:px-0 landscape:pt-0">
        <div
          style={{ fontSize: 'var(--ct-fs-score)' }}
          className="pointer-events-auto flex flex-wrap items-center gap-[0.45em]"
        >
          <Button
            variant="ghost"
            className="border border-parchment/15 bg-felt-900/85 !px-[0.8em] !py-[0.35em] !text-[1em] backdrop-blur-xs"
            onClick={() => setConfirmExit(true)}
          >
            {exitCopy.confirm}
          </Button>
          <span className="rounded-full border border-parchment/15 bg-felt-900/85 px-[0.8em] py-[0.35em] font-semibold text-parchment/90 backdrop-blur-xs">
            {roundLabel}
          </span>
          {hudExtra}
          {statusChip && (
            <span className="inline-flex max-[760px]:landscape:hidden">{statusChip}</span>
          )}
        </div>

        <div className="pointer-events-auto">{scoreboard}</div>
      </header>

      {error && (
        <p
          role="alert"
          className="absolute top-14 left-1/2 z-40 -translate-x-1/2 rounded-lg border border-gem-ruby/60 bg-felt-950/95 px-3 py-1 text-xs text-parchment shadow-lg"
        >
          {error}
        </p>
      )}

      {/* Main Wooden-Rimmed Oval Felt Arena */}
      <div
        className={`relative mx-auto flex min-h-0 w-[min(93vw,calc(84dvh*2.1))] flex-1 items-center justify-center ${arenaFrameClass}`}
      >
        <div
          className={`relative flex h-full w-full flex-col items-center justify-center rounded-[2.5rem] border-[7px] border-[#6b4423] ${feltBgClass} px-4 py-6 shadow-[inset_0_0_64px_rgba(0,0,0,0.55),0_20px_50px_rgba(0,0,0,0.6)] ring-2 ring-brass/35 sm:rounded-[5rem] sm:border-[11px] lg:rounded-[6.5rem] lg:border-[14px]`}
        >
          {opponents?.map((node, idx) => (
            <div key={idx} className={RIM_SLOT_CLASS[rimSlots[idx]!]}>
              {node}
            </div>
          ))}
          {customRim}

          <div className="z-10 flex w-full max-w-full flex-col items-center justify-center px-2">
            {children}
          </div>

          {arenaOverlay}
        </div>
      </div>

      {/* Parabolic Bottom Hand Fan */}
      {cards.length > 0 && hand && (
        <section
          aria-label="Your hand"
          className="pointer-events-none absolute bottom-[calc(var(--ct-hand-h)*-0.18)] left-1/2 z-30 flex max-w-full -translate-x-1/2 items-end justify-center pt-10"
        >
          <div className="pointer-events-auto flex items-end justify-center">
            {cards.map((card, i) => {
              const offset = i - (cards.length - 1) / 2;
              const deg = offset * degStep;
              const yPx = Math.round(offset * offset * arcStep);
              return (
                <div
                  key={hand.keyOf(card)}
                  style={{
                    transform: `translateY(${yPx}px) rotate(${deg}deg)`,
                    marginLeft: i > 0 ? `calc(var(--ct-hand-w) * ${overlapFactor})` : undefined,
                  }}
                  className="transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:z-30"
                >
                  {hand.renderCard(card, i)}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <FloatingRules gameId={gameId} />
      <FloatingChat side={side} openLabel={chatOpenLabel} closeLabel={chatCloseLabel} />

      {modals}

      <Dialog open={confirmExit} onClose={() => setConfirmExit(false)} title={exitCopy.title}>
        <p className="text-sm text-parchment/85">{exitCopy.body}</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmExit(false)}>
            Cancel
          </Button>
          <Button onClick={onExit}>{exitCopy.confirm}</Button>
        </div>
      </Dialog>
    </div>
  );
}
