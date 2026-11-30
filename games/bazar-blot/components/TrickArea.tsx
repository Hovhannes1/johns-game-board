'use client';

import { useEffect, useRef, useState } from 'react';
import type { CompletedTrick, GameView } from '@/games/bazar-blot/engine';
import { PlayingCard } from './PlayingCard';

function winnerDirectionClass(
  winner: number,
  [bottom, left, top, right]: readonly [number, number, number, number],
): string {
  if (winner === top) return '-translate-y-24 scale-50 opacity-0';
  if (winner === bottom) return 'translate-y-24 scale-50 opacity-0';
  if (winner === left) return '-translate-x-28 scale-50 opacity-0';
  if (winner === right) return 'translate-x-28 scale-50 opacity-0';
  return 'scale-50 opacity-0';
}

export function TrickArea({
  view,
  seatPositions,
}: {
  view: GameView;
  /** [bottom, left, top, right] seat indices relative to viewer. */
  seatPositions: readonly [number, number, number, number];
}) {
  const [sweeping, setSweeping] = useState<{
    trick: CompletedTrick;
    phase: 'hold' | 'sweep';
  } | null>(null);
  const lastKeyRef = useRef<string | null>(null);

  const trickKey = view.lastTrick
    ? `${view.roundNo}:${view.tricksWon[0] + view.tricksWon[1]}:${view.lastTrick.plays.map((p) => p.card).join(',')}`
    : null;

  useEffect(() => {
    if (view.trick.plays.length > 0) {
      lastKeyRef.current = trickKey;
      const clearId = setTimeout(() => setSweeping(null), 0);
      return () => clearTimeout(clearId);
    }
    if (trickKey && trickKey !== lastKeyRef.current && view.lastTrick) {
      lastKeyRef.current = trickKey;
      const trick = view.lastTrick;
      const showId = setTimeout(() => setSweeping({ trick, phase: 'hold' }), 0);
      const t1 = setTimeout(() => setSweeping({ trick, phase: 'sweep' }), 900);
      const t2 = setTimeout(() => setSweeping(null), 1550);
      return () => {
        clearTimeout(showId);
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [trickKey, view.lastTrick, view.trick.plays.length]);

  const activePlays =
    view.trick.plays.length === 0 && sweeping ? sweeping.trick.plays : view.trick.plays;
  const playBySeat = new Map(activePlays.map((p) => [p.seat, p.card]));
  const strain = view.contract?.strain;
  const isSweeping = view.trick.plays.length === 0 && sweeping?.phase === 'sweep';
  const sweepClass = isSweeping
    ? `transition-all duration-600 ease-in ${winnerDirectionClass(sweeping.trick.winner, seatPositions)}`
    : 'translate-x-0 translate-y-0 scale-100 opacity-100';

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
        <div className="h-22 w-15 rounded-xl border border-dashed border-parchment/15 sm:h-28 sm:w-20" />
      </div>
    );
  };

  const [bottom, left, top, right] = seatPositions;

  return (
    <section aria-label="Current trick" className="grid grid-cols-3 items-center gap-1 sm:gap-2">
      <div />
      <div className="-mb-3 flex justify-center sm:-mb-4">{renderSlot(top)}</div>
      <div />
      <div className="-mr-2 flex justify-center sm:-mr-3">{renderSlot(left, '-rotate-90')}</div>
      <div className="flex flex-col items-center justify-center text-center text-[0.7rem] font-semibold tracking-wider text-parchment/45 uppercase">
        <span>{view.tricksWon[0] + view.tricksWon[1] + 1}/8</span>
      </div>
      <div className="-ml-2 flex justify-center sm:-ml-3">{renderSlot(right, 'rotate-90')}</div>
      <div />
      <div className="-mt-3 flex justify-center sm:-mt-4">{renderSlot(bottom)}</div>
      <div />
    </section>
  );
}
