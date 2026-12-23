'use client';

import { useEffect, useRef, useState } from 'react';
import type { GameView } from '@/games/aramazd/engine';
import { strings } from '@/games/aramazd/lib/strings';

export function Scorepad({ view }: { view: GameView }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const best = [...view.players].sort((a, b) => a.score - b.score)[0];
  const me = view.viewerSeat !== null ? view.players[view.viewerSeat] : null;

  return (
    <div
      ref={rootRef}
      className="relative flex flex-col items-end"
      style={{ fontSize: 'var(--ar-fs-score, 0.8rem)' }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="aramazd-scorepad"
        aria-label={strings.table.showScorepad}
        onClick={() => setOpen((v) => !v)}
        className="flex cursor-pointer items-center gap-[0.65em] rounded-[0.85em] border border-brass/45 bg-felt-950/92 px-[0.85em] py-[0.4em] shadow-lg backdrop-blur-xs transition-colors hover:border-brass"
      >
        <span className="font-display text-[1.05em] font-bold text-brass">
          📜 {strings.table.scorepad}
        </span>
        {me && (
          <span className="border-l border-parchment/15 pl-[0.65em] font-semibold text-parchment tabular-nums">
            You: <strong>{me.score}</strong>
          </span>
        )}
        {best && (!me || best.seat !== me.seat) && (
          <span className="hidden border-l border-parchment/15 pl-[0.65em] text-parchment/75 tabular-nums sm:inline">
            Best ({best.name}): {best.score}
          </span>
        )}
        <span
          aria-hidden="true"
          className={`text-[0.85em] text-brass transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        >
          ▾
        </span>
      </button>

      {open && (
        <section
          id="aramazd-scorepad"
          aria-label="Score history"
          className={`absolute top-full right-0 z-50 mt-[0.45em] overflow-hidden rounded-[0.9em] border border-brass/50 bg-felt-950/97 shadow-[0_18px_40px_rgba(0,0,0,0.7)] backdrop-blur-sm ${
            view.players.length >= 5 ? 'w-[min(96vw,42em)]' : 'w-[min(95vw,32em)]'
          }`}
        >
          <div className="max-h-[min(58dvh,24em)] overflow-auto overscroll-contain">
            <table className="w-full border-collapse text-left text-[0.86em] tabular-nums">
              <thead className="sticky top-0 bg-felt-900/95 text-[0.82em] tracking-wider text-parchment/70 uppercase">
                <tr className="border-b border-parchment/15">
                  <th className="px-2.5 py-2">#</th>
                  {view.players.map((p) => (
                    <th key={p.id} className="px-2.5 py-2 text-right font-semibold text-brass">
                      <span className="block max-w-[6.5em] truncate">{p.name}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {view.history.length === 0 ? (
                  <tr>
                    <td
                      colSpan={view.players.length + 1}
                      className="px-3 py-4 text-center text-parchment/60"
                    >
                      No hands scored yet (lowest score wins).
                    </td>
                  </tr>
                ) : (
                  view.history.map((h) => (
                    <tr key={h.handNo} className="border-b border-parchment/10">
                      <td className="px-2.5 py-1.5 font-semibold text-parchment/60">{h.handNo}</td>
                      {view.players.map((p, s) => {
                        const d = h.delta[s]!;
                        const finished = s === h.finisherSeat;
                        return (
                          <td key={p.id} className="px-2.5 py-1.5 text-right">
                            <span
                              className={`font-bold ${
                                finished ? 'text-gem-emerald' : 'text-[#f0a0a8]'
                              }`}
                            >
                              +{d}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-felt-900/90 font-bold">
                <tr>
                  <td className="px-2.5 py-2 text-[0.82em] tracking-wider text-parchment/65 uppercase">
                    Tot
                  </td>
                  {view.players.map((p) => (
                    <td key={p.id} className="px-2.5 py-2 text-right text-parchment">
                      {p.score}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
