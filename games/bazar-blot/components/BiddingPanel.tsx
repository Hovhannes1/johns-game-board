'use client';

import type { ReactNode } from 'react';
import { useState } from 'react';
import type { ActionIntent, GameView, Strain } from '@/games/bazar-blot/engine';
import { MAX_BID, MIN_BID, isValidBid } from '@/games/bazar-blot/engine';
import { strings } from '@/games/bazar-blot/lib/strings';

const STRAINS: readonly Strain[] = ['S', 'H', 'D', 'C', 'BOY'];

function PanelButton({
  children,
  onClick,
  tone = 'secondary',
  disabledReason,
}: {
  children: ReactNode;
  onClick: () => void;
  tone?: 'primary' | 'secondary' | 'danger' | 'outline';
  disabledReason?: string | null;
}) {
  const disabled = Boolean(disabledReason);
  const styles = {
    primary: 'bg-brass text-felt-950 hover:bg-[#d9b45c] font-bold',
    secondary: 'border border-parchment/30 bg-felt-800 text-parchment hover:border-brass/70',
    danger: 'border border-[#ef4444]/60 bg-[#b91c1c] text-white hover:bg-[#dc2626] font-bold',
    outline: 'border border-brass/50 text-parchment hover:bg-white/5',
  }[tone];
  return (
    <button
      type="button"
      aria-disabled={disabled || undefined}
      title={disabledReason ?? undefined}
      onClick={disabled ? undefined : onClick}
      className={`rounded-[0.6em] px-[1.1em] py-[0.55em] transition-colors ${styles} ${
        disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'
      }`}
    >
      {children}
    </button>
  );
}

export function BiddingPanel({
  view,
  onIntent,
}: {
  view: GameView;
  onIntent: (intent: ActionIntent) => void;
}) {
  const high = view.bidding.high;
  const minVal = high ? high.bid.value + 1 : MIN_BID;
  const [rawValue, setRawValue] = useState(minVal);
  const [strain, setStrain] = useState<Strain>('H');
  const [kaput, setKaput] = useState(Boolean(high?.bid.kaput));

  const value = Math.max(kaput && !high?.bid.kaput ? MIN_BID : minVal, Math.min(MAX_BID, rawValue));
  const isMyTurn = view.viewerSeat !== null && view.viewerSeat === view.currentSeat;
  const currentName = view.players[view.currentSeat]?.name ?? '';
  const effectiveKaput = Boolean(high?.bid.kaput) || kaput;
  const canBid = isValidBid(high, { value, strain, kaput: effectiveKaput });

  const highStrainLabel = high
    ? high.bid.strain === 'BOY'
      ? 'Boy'
      : strings.suitSymbols[high.bid.strain]
    : '';
  const highIsRed = high?.bid.strain === 'H' || high?.bid.strain === 'D';

  return (
    <section
      aria-label={strings.bidding.title}
      style={{ fontSize: 'var(--blot-fs-panel, 0.95rem)' }}
      className="flex w-[min(calc(100vw-var(--blot-opp-h,3.2rem)*2.55),clamp(18rem,calc(var(--blot-u,8px)*44),46rem))] flex-col gap-[0.7em] rounded-[1.1em] border-2 border-brass/50 bg-felt-950/92 p-[0.9em] shadow-[0_16px_40px_rgba(0,0,0,0.6)] backdrop-blur-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-[0.5em] border-b border-parchment/15 pb-[0.5em]">
        <h2 className="font-display text-[1.45em] leading-none font-bold text-brass">
          {strings.bidding.title}
        </h2>
        {high ? (
          <div className="flex items-center gap-[0.4em] rounded-full bg-[#faf6ee] px-[0.8em] py-[0.25em] font-bold text-[#18181b] ring-2 ring-brass">
            {high.bid.kaput && (
              <span className="rounded bg-felt-950 px-[0.4em] py-[0.1em] text-[0.7em] tracking-wider text-brass uppercase">
                {strings.bidding.kaput}
              </span>
            )}
            <span className="tabular-nums">{high.bid.value}</span>
            <span className={`text-[1.15em] ${highIsRed ? 'text-[#b91c1c]' : 'text-[#18181b]'}`}>
              {highStrainLabel}
            </span>
            <span className="text-black/40">·</span>
            <span className="max-w-[7em] truncate text-[0.9em] font-semibold text-black/80">
              {view.players[high.seat]?.name}
            </span>
          </div>
        ) : (
          <span className="font-medium text-parchment/65">{strings.bidding.noBidYet}</span>
        )}
      </div>

      {!isMyTurn ? (
        <p role="status" className="py-[0.25em] text-center font-medium text-parchment/85">
          {view.phase === 'kontra'
            ? strings.bidding.kontraPrompt(view.players[view.bidding.kontraBy!]?.name ?? '')
            : strings.bidding.waitingFor(currentName)}
        </p>
      ) : view.phase === 'kontra' ? (
        <div className="flex flex-wrap items-center justify-center gap-[0.7em] pt-[0.2em]">
          {view.bidding.canRekontra && (
            <PanelButton tone="primary" onClick={() => onIntent({ type: 'REKONTRA' })}>
              {strings.bidding.rekontra}
            </PanelButton>
          )}
          <PanelButton onClick={() => onIntent({ type: 'PASS' })}>
            {strings.bidding.pass}
          </PanelButton>
        </div>
      ) : (
        <div className="flex flex-col gap-[0.7em]">
          <div className="flex flex-wrap items-center justify-between gap-[0.5em]">
            <div className="flex items-center gap-[0.2em] rounded-[0.7em] border border-parchment/25 bg-felt-900 px-[0.4em] py-[0.15em]">
              <button
                type="button"
                aria-label="Decrease bid"
                onClick={() => setRawValue((v) => Math.max(MIN_BID, v - 1))}
                className="cursor-pointer px-[0.55em] py-[0.1em] text-[1.25em] font-bold hover:text-brass"
              >
                −
              </button>
              <span className="min-w-[2.2ch] text-center font-mono text-[1.3em] font-bold tabular-nums">
                {value}
              </span>
              <button
                type="button"
                aria-label="Increase bid"
                onClick={() => setRawValue((v) => Math.min(MAX_BID, v + 1))}
                className="cursor-pointer px-[0.55em] py-[0.1em] text-[1.25em] font-bold hover:text-brass"
              >
                +
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-[0.35em]">
              {STRAINS.map((s) => {
                const isRed = s === 'H' || s === 'D';
                const selected = strain === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStrain(s)}
                    className={`cursor-pointer rounded-[0.6em] border-2 px-[0.7em] py-[0.3em] text-[1.15em] font-bold transition-[transform,background-color] ${
                      selected
                        ? `scale-105 border-brass bg-[#faf6ee] shadow-md ${isRed ? 'text-[#b91c1c]' : 'text-[#18181b]'}`
                        : `border-parchment/25 bg-felt-900/80 hover:border-brass/60 ${isRed ? 'text-[#f87171]' : 'text-parchment'}`
                    }`}
                  >
                    {s === 'BOY' ? 'Boy' : strings.suitSymbols[s]}
                  </button>
                );
              })}
            </div>

            <label className="flex cursor-pointer items-center gap-[0.4em] rounded-[0.5em] border border-parchment/15 bg-felt-900/60 px-[0.7em] py-[0.3em] font-semibold">
              <input
                type="checkbox"
                checked={effectiveKaput}
                disabled={Boolean(high?.bid.kaput)}
                onChange={(e) => setKaput(e.target.checked)}
                className="size-[1.1em] accent-brass"
              />
              {strings.bidding.kaput}
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-[0.6em]">
            <PanelButton
              tone="primary"
              disabledReason={canBid ? null : 'Bid must outrank current high bid'}
              onClick={() => onIntent({ type: 'BID', value, strain, kaput: effectiveKaput })}
            >
              {strings.bidding.bid} {value} {strain === 'BOY' ? 'Boy' : strings.suitSymbols[strain]}
            </PanelButton>
            <PanelButton onClick={() => onIntent({ type: 'PASS' })}>
              {strings.bidding.pass}
            </PanelButton>
            {view.bidding.canKontra && (
              <PanelButton tone="danger" onClick={() => onIntent({ type: 'KONTRA' })}>
                {strings.bidding.kontra}
              </PanelButton>
            )}
            {view.bidding.canRedealSevens && (
              <PanelButton tone="outline" onClick={() => onIntent({ type: 'REDEAL_SEVENS' })}>
                {strings.bidding.redealSevens}
              </PanelButton>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
