'use client';

import type { HandSummary, PlayerView } from '@/games/aramazd/engine';
import { setValue } from '@/games/aramazd/engine';
import { strings } from '@/games/aramazd/lib/strings';
import { Button, Dialog } from '@/platform/ui/Dialog';
import { PlayingCard } from './PlayingCard';

export function HandSummaryDialog({
  summary,
  players,
  onClose,
}: {
  summary: HandSummary | null;
  players: readonly PlayerView[];
  onClose: () => void;
}) {
  if (!summary) return null;

  const finisher = players[summary.finisherSeat];

  return (
    <Dialog open={true} onClose={onClose} title={strings.table.handSummaryTitle(summary.handNo)}>
      <div className="flex flex-col gap-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brass/30 bg-felt-950/70 px-3 py-2">
          <div>
            <p className="font-semibold text-brass">
              {finisher?.name} went out (
              {summary.finishMethod === 'matchingHand'
                ? 'full matching hand'
                : `value ${setValue(summary.finalCards)}`}
              )!
            </p>
            <p className="text-xs text-parchment/70">Each remaining card adds +1 point.</p>
          </div>
          <div className="flex items-center gap-1">
            {summary.finalCards.map((c) => (
              <PlayingCard key={c} card={c} size="xs" />
            ))}
          </div>
        </div>

        <table className="w-full text-left tabular-nums">
          <thead className="text-xs text-parchment/60 uppercase">
            <tr>
              <th className="py-1">Player</th>
              <th className="py-1 text-right">Cards left</th>
              <th className="py-1 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p, s) => {
              const delta = summary.delta[s]!;
              const out = s === summary.finisherSeat;
              return (
                <tr key={p.id} className="border-t border-parchment/10">
                  <td className="py-1.5 font-semibold">{p.name}</td>
                  <td
                    className={`py-1.5 text-right font-bold ${
                      out ? 'text-gem-emerald' : 'text-[#f0a0a8]'
                    }`}
                  >
                    +{delta}
                  </td>
                  <td className="py-1.5 text-right font-bold">{summary.totalsAfter[s]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex justify-end">
        <Button onClick={onClose}>{strings.table.nextHand}</Button>
      </div>
    </Dialog>
  );
}
