'use client';

import type { HandSummary, PlayerView } from '@/games/pirate-king/engine';
import { strings } from '@/games/pirate-king/lib/strings';
import { Button, Dialog } from '@/platform/ui/Dialog';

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

  return (
    <Dialog open={true} onClose={onClose} title={strings.table.handSummaryTitle(summary.handNo)}>
      <div className="flex flex-col gap-3 text-sm">
        <table className="w-full text-left tabular-nums">
          <thead className="text-xs text-parchment/60 uppercase">
            <tr>
              <th className="py-1">Pirate</th>
              <th className="py-1 text-right">Won / Bid</th>
              <th className="py-1 text-right">Bonus</th>
              <th className="py-1 text-right">Hand</th>
              <th className="py-1 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p, s) => {
              const bid = summary.bids[s]!;
              const won = summary.tricksWon[s]!;
              const hit = bid === won;
              const bonus = summary.bonusAwarded[s]!;
              const delta = summary.delta[s]!;
              return (
                <tr key={p.id} className="border-t border-parchment/10">
                  <td className="py-1.5 font-semibold">{p.name}</td>
                  <td className="py-1.5 text-right">
                    {won} / {bid}
                  </td>
                  <td className="py-1.5 text-right text-brass">{bonus > 0 ? `+${bonus}` : '—'}</td>
                  <td
                    className={`py-1.5 text-right font-bold ${
                      hit ? 'text-gem-emerald' : 'text-[#f0a0a8]'
                    }`}
                  >
                    {delta > 0 ? `+${delta}` : delta}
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
