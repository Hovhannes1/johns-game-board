'use client';

import { useEffect, useRef, useState } from 'react';
import type { GameView, RoundSummary } from '@/games/bazar-blot/engine';
import { teamOf } from '@/games/bazar-blot/engine';
import { strings } from '@/games/bazar-blot/lib/strings';

function strainLabel(strain: 'S' | 'H' | 'D' | 'C' | 'BOY') {
  return strain === 'BOY' ? 'Boy' : strings.suitSymbols[strain];
}

function ContractCell({ round, view }: { round: RoundSummary; view: GameView }) {
  const c = round.contract;
  if (!c) return null;
  const red = c.strain === 'H' || c.strain === 'D';
  return (
    <div className="flex min-w-0 items-center gap-[0.5em]">
      <span
        aria-label={round.made ? 'Contract made' : 'Contract failed'}
        className={`grid size-[1.35em] shrink-0 place-items-center rounded-full text-[0.8em] font-bold ${
          round.made ? 'bg-gem-emerald/25 text-gem-emerald' : 'bg-gem-ruby/25 text-[#f0a0a8]'
        }`}
      >
        {round.made ? '✓' : '✗'}
      </span>
      <div className="flex min-w-0 flex-col leading-tight">
        <span className="flex items-center gap-[0.3em] font-bold whitespace-nowrap">
          {c.kaput && (
            <span className="text-[0.7em] tracking-wide text-brass uppercase">
              {strings.bidding.kaput}
            </span>
          )}
          <span className="tabular-nums">{c.value}</span>
          <span className={red ? 'text-[#f87171]' : 'text-parchment'}>{strainLabel(c.strain)}</span>
          {c.kontra > 0 && (
            <span className="rounded bg-[#b91c1c] px-[0.35em] text-[0.7em] text-white">
              {c.kontra === 1 ? 'K' : 'RK'}
            </span>
          )}
        </span>
        <span className="truncate text-[0.78em] text-parchment/60">
          {view.players[c.seat]?.name}
        </span>
      </div>
    </div>
  );
}

export function ScoreBoard({ view }: { view: GameView }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const myTeam = view.viewerSeat !== null ? teamOf(view.viewerSeat) : 0;
  const oppTeam = 1 - myTeam;
  const myLabel = view.viewerSeat !== null ? strings.table.us : strings.table.teamLabel(0);
  const oppLabel = view.viewerSeat !== null ? strings.table.them : strings.table.teamLabel(1);
  const playing = view.phase === 'playing';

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

  const rounds = view.rounds;

  return (
    <div
      ref={rootRef}
      className="relative flex flex-col items-end"
      style={{ fontSize: 'var(--blot-fs-score, 0.8rem)' }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="bazar-score-history"
        aria-label={`Scores: ${myLabel} ${view.scores[myTeam]}, ${oppLabel} ${view.scores[oppTeam]}. ${open ? 'Hide' : 'Show'} round history`}
        onClick={() => setOpen((v) => !v)}
        className="grid cursor-pointer grid-cols-[1fr_1fr_auto] divide-x divide-parchment/15 overflow-hidden rounded-[0.9em] border border-brass/40 bg-felt-950/90 text-center shadow-lg backdrop-blur-xs transition-colors hover:border-brass/80"
      >
        <span className="px-[0.9em] py-[0.35em]">
          <span className="block text-[0.72em] font-semibold tracking-wider text-gem-emerald uppercase">
            {myLabel}
          </span>
          <span className="font-display text-[1.45em] leading-tight font-bold text-parchment tabular-nums">
            {view.scores[myTeam]}
            <span className="text-[0.5em] font-normal text-parchment/55">/{view.targetScore}</span>
          </span>
          {playing && (
            <span className="block text-[0.72em] font-semibold text-gem-emerald/90 tabular-nums">
              +{view.roundPoints[myTeam]}
            </span>
          )}
        </span>
        <span className="px-[0.9em] py-[0.35em]">
          <span className="block text-[0.72em] font-semibold tracking-wider text-[#f0a0a8] uppercase">
            {oppLabel}
          </span>
          <span className="font-display text-[1.45em] leading-tight font-bold text-parchment tabular-nums">
            {view.scores[oppTeam]}
            <span className="text-[0.5em] font-normal text-parchment/55">/{view.targetScore}</span>
          </span>
          {playing && (
            <span className="block text-[0.72em] font-semibold text-[#f0a0a8]/90 tabular-nums">
              +{view.roundPoints[oppTeam]}
            </span>
          )}
        </span>
        <span
          aria-hidden="true"
          className={`grid w-[1.7em] place-items-center text-[0.9em] text-brass transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        >
          ▾
        </span>
      </button>

      {open && (
        <section
          id="bazar-score-history"
          aria-label="Round history"
          className="absolute top-full right-0 z-50 mt-[0.5em] w-[min(94vw,26em)] overflow-hidden rounded-[0.9em] border border-brass/45 bg-felt-950/97 shadow-[0_18px_40px_rgba(0,0,0,0.65)] backdrop-blur-sm"
        >
          <div className="grid grid-cols-[2.2em_1fr_3.6em_3.6em] items-center gap-x-[0.5em] border-b border-parchment/15 bg-felt-900/80 px-[0.9em] py-[0.5em] text-[0.75em] font-semibold tracking-wider text-parchment/65 uppercase">
            <span>#</span>
            <span>Contract</span>
            <span className="text-right text-gem-emerald">{myLabel}</span>
            <span className="text-right text-[#f0a0a8]">{oppLabel}</span>
          </div>

          <div className="max-h-[min(52dvh,24em)] overflow-y-auto overscroll-contain">
            {rounds.length === 0 ? (
              <p className="px-[0.9em] py-[1.1em] text-center text-parchment/60">
                No rounds finished yet.
              </p>
            ) : (
              rounds.map((r) => (
                <div
                  key={`${r.roundNo}-${r.redeal ? 'r' : 'p'}`}
                  className="grid grid-cols-[2.2em_1fr_3.6em_3.6em] items-center gap-x-[0.5em] border-b border-parchment/8 px-[0.9em] py-[0.5em]"
                >
                  <span className="text-parchment/55 tabular-nums">{r.roundNo}</span>
                  {r.redeal ? (
                    <>
                      <span className="col-span-3 text-parchment/60 italic">Redeal</span>
                    </>
                  ) : (
                    <>
                      <ContractCell round={r} view={view} />
                      <span
                        className={`text-right font-bold tabular-nums ${
                          (r.awarded?.[myTeam] ?? 0) > 0 ? 'text-gem-emerald' : 'text-parchment/35'
                        }`}
                      >
                        {(r.awarded?.[myTeam] ?? 0) > 0 ? `+${r.awarded?.[myTeam]}` : '0'}
                      </span>
                      <span
                        className={`text-right font-bold tabular-nums ${
                          (r.awarded?.[oppTeam] ?? 0) > 0 ? 'text-[#f0a0a8]' : 'text-parchment/35'
                        }`}
                      >
                        {(r.awarded?.[oppTeam] ?? 0) > 0 ? `+${r.awarded?.[oppTeam]}` : '0'}
                      </span>
                    </>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-[2.2em_1fr_3.6em_3.6em] items-center gap-x-[0.5em] bg-felt-900/80 px-[0.9em] py-[0.55em] font-bold">
            <span />
            <span className="text-[0.8em] tracking-wider text-parchment/65 uppercase">
              {strings.roundSummary.total}
            </span>
            <span className="text-right text-parchment tabular-nums">{view.scores[myTeam]}</span>
            <span className="text-right text-parchment tabular-nums">{view.scores[oppTeam]}</span>
          </div>
        </section>
      )}
    </div>
  );
}
