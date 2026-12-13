'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { CompletedTrick, GameView, Strain } from '@/games/bazar-blot/engine';
import { PlayingCard } from './PlayingCard';

function winnerDirectionClass(
  winner: number,
  [bottom, left, top, right]: readonly [number, number, number, number],
): string {
  if (winner === top) return '-translate-y-[120%] scale-50 opacity-0';
  if (winner === bottom) return 'translate-y-[120%] scale-50 opacity-0';
  if (winner === left) return '-translate-x-[140%] scale-50 opacity-0';
  if (winner === right) return 'translate-x-[140%] scale-50 opacity-0';
  return 'scale-50 opacity-0';
}

export function TrickArea({
  view,
  seatPositions,
  roundEndSweep,
}: {
  view: GameView;
  /** [bottom, left, top, right] seat indices relative to viewer. */
  seatPositions: readonly [number, number, number, number];
  /** Present during the 1.55s end-of-round sweep for Trick 8 before RoundSummaryDialog opens. */
  roundEndSweep?: {
    roundNo: number;
    trick: CompletedTrick;
    strain?: Strain;
  } | null;
}) {
  const [sweeping, setSweeping] = useState<{
    key: string;
    trick: CompletedTrick;
    strain?: Strain;
    trickNumber: number;
    phase: 'hold' | 'sweep';
  } | null>(null);
  const lastKeyRef = useRef<string | null>(null);

  const tricksPlayed = view.tricksWon[0] + view.tricksWon[1];
  const activeCompleted = useMemo(() => {
    if (roundEndSweep) {
      return {
        key: `end:${roundEndSweep.roundNo}:${roundEndSweep.trick.plays.map((p) => p.card).join(',')}`,
        trick: roundEndSweep.trick,
        strain: roundEndSweep.strain,
        trickNumber: 8,
      };
    }
    if (view.lastTrick) {
      return {
        key: `mid:${view.roundNo}:${tricksPlayed}:${view.lastTrick.plays.map((p) => p.card).join(',')}`,
        trick: view.lastTrick,
        strain: view.contract?.strain,
        trickNumber: tricksPlayed,
      };
    }
    return null;
  }, [roundEndSweep, view.lastTrick, view.roundNo, tricksPlayed, view.contract?.strain]);

  const trickKey = activeCompleted?.key ?? null;
  const currentPlaysCount = roundEndSweep ? 0 : view.trick.plays.length;
  const activeCompletedRef = useRef(activeCompleted);
  useEffect(() => {
    activeCompletedRef.current = activeCompleted;
  });

  useEffect(() => {
    if (currentPlaysCount > 0) {
      lastKeyRef.current = trickKey;
      const clearId = setTimeout(() => setSweeping(null), 0);
      return () => clearTimeout(clearId);
    }
    const cur = activeCompletedRef.current;
    if (trickKey && cur && trickKey !== lastKeyRef.current) {
      lastKeyRef.current = trickKey;
      const { key, trick, strain, trickNumber } = cur;
      const showId = setTimeout(
        () => setSweeping({ key, trick, strain, trickNumber, phase: 'hold' }),
        0,
      );
      const t1 = setTimeout(
        () => setSweeping({ key, trick, strain, trickNumber, phase: 'sweep' }),
        900,
      );
      const t2 = setTimeout(() => setSweeping(null), 1550);
      return () => {
        clearTimeout(showId);
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [trickKey, currentPlaysCount]);

  // If roundEndSweep is active on the very first frame (before setSweeping timeout runs),
  // render roundEndSweep.trick immediately so there is never an empty 1-frame gap.
  const effectiveSweep =
    currentPlaysCount === 0
      ? (sweeping ??
        (roundEndSweep
          ? {
              key: trickKey ?? 'end',
              trick: roundEndSweep.trick,
              strain: roundEndSweep.strain,
              trickNumber: 8,
              phase: 'hold' as const,
            }
          : null))
      : null;

  const activePlays = effectiveSweep ? effectiveSweep.trick.plays : view.trick.plays;
  const playBySeat = new Map(activePlays.map((p) => [p.seat, p.card]));
  const strain = effectiveSweep ? effectiveSweep.strain : view.contract?.strain;
  const isSweeping = effectiveSweep?.phase === 'sweep';
  const sweepClass = isSweeping
    ? `transition-[transform,opacity] duration-600 ease-in ${winnerDirectionClass(effectiveSweep.trick.winner, seatPositions)}`
    : 'translate-x-0 translate-y-0 scale-100 opacity-100';

  const displayTrickNo = effectiveSweep
    ? effectiveSweep.trickNumber
    : Math.min(8, view.tricksWon[0] + view.tricksWon[1] + 1);

  const renderSlot = (seat: number, rotateClass = '') => {
    const card = playBySeat.get(seat);
    return card ? (
      <div key="card" className={sweepClass}>
        <div className={rotateClass}>
          <PlayingCard
            card={card}
            size="trick"
            isTrump={strain !== undefined && strain !== 'BOY' && card.endsWith(strain)}
          />
        </div>
      </div>
    ) : (
      <div key="empty" className={rotateClass}>
        <div className="h-[var(--blot-trick-h,7rem)] w-[var(--blot-trick-w,5rem)] rounded-xl border border-dashed border-parchment/15" />
      </div>
    );
  };

  const [bottom, left, top, right] = seatPositions;

  return (
    <section
      aria-label="Current trick"
      className="grid grid-cols-3 items-center gap-[clamp(0.25rem,0.8vmin,0.75rem)]"
    >
      <div />
      <div className="-mb-[calc(var(--blot-trick-h,7rem)*0.12)] flex justify-center">
        {renderSlot(top)}
      </div>
      <div />
      <div className="-mr-[calc(var(--blot-trick-w,5rem)*0.1)] flex justify-center">
        {renderSlot(left, '-rotate-90')}
      </div>
      <div
        className={`flex flex-col items-center justify-center text-center text-[clamp(0.7rem,1.35vmin,0.95rem)] font-semibold tracking-wider text-parchment/50 uppercase transition-opacity duration-200 ${
          isSweeping ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <span>{displayTrickNo}/8</span>
      </div>
      <div className="-ml-[calc(var(--blot-trick-w,5rem)*0.1)] flex justify-center">
        {renderSlot(right, 'rotate-90')}
      </div>
      <div />
      <div className="-mt-[calc(var(--blot-trick-h,7rem)*0.12)] flex justify-center">
        {renderSlot(bottom)}
      </div>
      <div />
    </section>
  );
}
