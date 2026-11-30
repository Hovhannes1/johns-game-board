'use client';

import type { RoundSummary } from '@/games/bazar-blot/engine';
import { teamOf } from '@/games/bazar-blot/engine';
import { strings } from '@/games/bazar-blot/lib/strings';
import { Button, Dialog } from '@/platform/ui/Dialog';

const t = strings.roundSummary;

export function RoundSummaryDialog({
  summary,
  viewerSeat,
  onClose,
}: {
  summary: RoundSummary | null;
  viewerSeat: number | null;
  onClose: () => void;
}) {
  if (!summary) return null;

  const myTeam = viewerSeat !== null ? teamOf(viewerSeat) : 0;
  const oppTeam = 1 - myTeam;
  const myLabel = viewerSeat !== null ? strings.table.us : strings.table.teamLabel(0);
  const oppLabel = viewerSeat !== null ? strings.table.them : strings.table.teamLabel(1);

  return (
    <Dialog open={true} onClose={onClose} title={t.title(summary.roundNo)}>
      {summary.redeal ? (
        <p className="text-sm text-parchment/85">{t.redeal}</p>
      ) : (
        <div className="flex flex-col gap-3 text-sm">
          <p className="font-semibold text-brass">
            {summary.reverseKaput
              ? t.reverseKaput
              : summary.kaput
                ? t.kaput
                : summary.made
                  ? t.made
                  : t.failed}
          </p>
          <table className="w-full text-left tabular-nums">
            <thead className="text-xs text-parchment/60">
              <tr>
                <th className="py-1" />
                <th className="py-1 text-right text-gem-emerald">{myLabel}</th>
                <th className="py-1 text-right text-[#f0a0a8]">{oppLabel}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-parchment/10">
                <td className="py-1">{t.trickPts}</td>
                <td className="py-1 text-right">{summary.trickPoints?.[myTeam] ?? 0}</td>
                <td className="py-1 text-right">{summary.trickPoints?.[oppTeam] ?? 0}</td>
              </tr>
              <tr className="border-t border-parchment/10">
                <td className="py-1">{t.sai}</td>
                <td className="py-1 text-right">{summary.sai?.[myTeam] ?? 0}</td>
                <td className="py-1 text-right">{summary.sai?.[oppTeam] ?? 0}</td>
              </tr>
              <tr className="border-t border-parchment/10">
                <td className="py-1">{t.combos}</td>
                <td className="py-1 text-right">{summary.comboPoints?.[myTeam] ?? 0}</td>
                <td className="py-1 text-right">{summary.comboPoints?.[oppTeam] ?? 0}</td>
              </tr>
              <tr className="border-t border-parchment/20 font-semibold text-brass">
                <td className="py-1">{t.awarded}</td>
                <td className="py-1 text-right">+{summary.awarded?.[myTeam] ?? 0}</td>
                <td className="py-1 text-right">+{summary.awarded?.[oppTeam] ?? 0}</td>
              </tr>
              <tr className="border-t border-parchment/10 font-semibold">
                <td className="py-1">{t.total}</td>
                <td className="py-1 text-right">{summary.totalsAfter[myTeam]}</td>
                <td className="py-1 text-right">{summary.totalsAfter[oppTeam]}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-4 flex justify-end">
        <Button onClick={onClose}>{t.continue}</Button>
      </div>
    </Dialog>
  );
}
