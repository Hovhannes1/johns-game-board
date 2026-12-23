'use client';

import type { CSSProperties } from 'react';
import { useEffect, useMemo, useState } from 'react';
import {
  CardBackFan,
  CardTableShell,
  NamePlate,
  useTurnClock,
} from '@/components/platform/CardTableShell';
import type { TurnClock } from '@/components/platform/CardTableShell';
import { SEQUENCE_ORDER, SUITS, rankOf, suitOf, teamOf } from '@/games/bazar-blot/engine';
import type {
  ActionIntent,
  AnnouncedComboSummary,
  Bid,
  BidCall,
  CardId,
  Combo,
  ComboKind,
  Contract,
  GameView,
  PlayerView,
} from '@/games/bazar-blot/engine';
import { strings } from '@/games/bazar-blot/lib/strings';
import type { OnlineTableProps } from '@/platform/games/table';
import { Button, Dialog } from '@/platform/ui/Dialog';
import { BiddingPanel } from './BiddingPanel';
import { PlayingCard } from './PlayingCard';
import { RoundSummaryDialog } from './RoundSummaryDialog';
import { ScoreBoard } from './ScoreBoard';
import { TrickArea } from './TrickArea';

const COMBO_ORDER: readonly ComboKind[] = ['FOUR_EIGHTS', 'FOUR', 'HUNDRED', 'FIFTY', 'TERZ'];

const BLOT_STYLE_VARS = {
  '--ct-hand-w': 'max(3rem, calc(var(--ct-u) * 15.5))',
  '--ct-hand-h': 'calc(var(--ct-hand-w) * 1.42)',
  '--ct-center-w': 'max(2.9rem, calc(var(--ct-u) * 15))',
  '--ct-center-h': 'calc(var(--ct-center-w) * 1.42)',
  '--ct-opp-w': 'max(2.2rem, calc(var(--ct-u) * 10.5))',
  '--ct-opp-h': 'calc(var(--ct-opp-w) * 1.42)',
  '--ct-mini-w': 'max(1.7rem, calc(var(--ct-u) * 3.4))',
  '--ct-mini-h': 'calc(var(--ct-mini-w) * 1.42)',
  '--ct-fs-bubble': 'clamp(0.85rem, calc(var(--ct-u) * 2.3), 2.1rem)',
  '--ct-fs-name': 'clamp(0.72rem, calc(var(--ct-u) * 1.75), 1.5rem)',
  '--ct-fs-panel': 'clamp(0.8rem, calc(var(--ct-u) * 1.9), 1.65rem)',
  '--ct-fs-score': 'clamp(0.74rem, calc(var(--ct-u) * 1.6), 1.4rem)',
  '--blot-combo-w': 'max(2rem, calc(var(--ct-u) * 6.2))',
  '--blot-combo-h': 'calc(var(--blot-combo-w) * 1.42)',
  '--blot-trick-w': 'var(--ct-center-w)',
  '--blot-trick-h': 'var(--ct-center-h)',
  '--blot-fs-panel': 'var(--ct-fs-panel)',
  '--blot-fs-score': 'var(--ct-fs-score)',
} as CSSProperties;

interface SeatBidState {
  lastCall: BidCall;
  lastBid: Bid | null;
  isHigh: boolean;
}

interface SeatPlayCalls {
  bid: Bid | null;
  kontra: boolean;
  rekontra: boolean;
}

type TailDir = 'up' | 'down' | 'down-left' | 'down-right' | 'left' | 'right';

function sortHand(hand: readonly CardId[], trump?: string): CardId[] {
  const suitOrder = [...SUITS].sort((a, b) => (a === trump ? -1 : b === trump ? 1 : 0));
  return [...hand].sort((a, b) => {
    const sa = suitOrder.indexOf(suitOf(a));
    const sb = suitOrder.indexOf(suitOf(b));
    if (sa !== sb) return sa - sb;
    return SEQUENCE_ORDER.indexOf(rankOf(a)) - SEQUENCE_ORDER.indexOf(rankOf(b));
  });
}

function groupComboTags(items: readonly AnnouncedComboSummary[]): string[] {
  const counts = new Map<ComboKind, number>();
  for (const item of items) {
    counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
  }
  const tags: string[] = [];
  for (const kind of COMBO_ORDER) {
    const n = counts.get(kind) ?? 0;
    if (n > 0) {
      const label = strings.combos[kind];
      tags.push(n > 1 ? `${n}× ${label}` : label);
    }
  }
  return tags;
}

function BidInline({ bid, large = false }: { bid: Bid; large?: boolean }) {
  const isRed = bid.strain === 'H' || bid.strain === 'D';
  const strainSymbol = bid.strain === 'BOY' ? 'Boy' : strings.suitSymbols[bid.strain];
  return (
    <span className="inline-flex items-center gap-[0.25em] font-bold text-[#18181b] tabular-nums">
      {bid.kaput && (
        <span className="rounded bg-felt-950 px-[0.3em] py-[0.05em] text-[0.6em] tracking-wider text-brass uppercase">
          {strings.bidding.kaput}
        </span>
      )}
      <span className={large ? 'text-[1.1em]' : ''}>{bid.value}</span>
      <span
        className={`${large ? 'text-[1.25em]' : 'text-[1.05em]'} leading-none ${
          isRed ? 'text-[#b91c1c]' : 'text-[#18181b]'
        }`}
      >
        {strainSymbol}
      </span>
    </span>
  );
}

function Tail({ dir, mobileDir, tone }: { dir: TailDir; mobileDir?: TailDir; tone: string }) {
  const posFor = (d: TailDir) =>
    d === 'up'
      ? '-top-[0.33em] left-1/2 -translate-x-1/2 border-t-2 border-l-2'
      : d === 'down'
        ? '-bottom-[0.33em] left-1/2 -translate-x-1/2 border-r-2 border-b-2'
        : d === 'down-left'
          ? '-bottom-[0.33em] left-[1.1em] border-r-2 border-b-2'
          : d === 'down-right'
            ? '-bottom-[0.33em] right-[1.1em] border-r-2 border-b-2'
            : d === 'left'
              ? 'top-1/2 -left-[0.33em] -translate-y-1/2 border-b-2 border-l-2'
              : 'top-1/2 -right-[0.33em] -translate-y-1/2 border-t-2 border-r-2';
  const shape = 'size-[0.66em] rotate-45';

  if (mobileDir && mobileDir !== dir) {
    return (
      <>
        <span
          aria-hidden="true"
          className={`absolute ${shape} sm:hidden ${posFor(mobileDir)} ${tone}`}
        />
        <span
          aria-hidden="true"
          className={`hidden ${shape} sm:absolute sm:block ${posFor(dir)} ${tone}`}
        />
      </>
    );
  }
  return <span aria-hidden="true" className={`absolute ${shape} ${posFor(dir)} ${tone}`} />;
}

function DealerChip({ vertical = false }: { vertical?: boolean }) {
  return (
    <span
      title={strings.table.dealer}
      className={`relative bg-brass/30 text-[0.8em] font-bold text-brass ${
        vertical ? 'rounded-[0.3em] px-[0.15em] py-[0.32em]' : 'rounded-full px-[0.42em] py-[0.1em]'
      }`}
    >
      D
    </span>
  );
}

function SeatContractMiniBubbles({
  calls,
  tail,
  mobileTail,
}: {
  calls: SeatPlayCalls | null;
  tail: TailDir;
  mobileTail?: TailDir;
}) {
  if (!calls || (!calls.bid && !calls.kontra && !calls.rekontra)) return null;
  return (
    <div style={{ fontSize: 'var(--ct-fs-name)' }} className="flex items-center gap-[0.35em]">
      {calls.bid && (
        <div
          data-testid="contract-bubble"
          className="relative flex items-center rounded-[0.65em] border-[1.5px] border-brass bg-[#faf6ee] px-[0.5em] py-[0.18em] whitespace-nowrap text-[#18181b] shadow-md"
        >
          <Tail dir={tail} mobileDir={mobileTail} tone="border-brass bg-[#faf6ee]" />
          <BidInline bid={calls.bid} />
        </div>
      )}
      {calls.kontra && (
        <div
          data-testid="kontra-bubble"
          title={strings.bidding.kontra}
          aria-label={strings.bidding.kontra}
          className="relative flex items-center rounded-[0.65em] border-[1.5px] border-[#fca5a5] bg-[#b91c1c] px-[0.52em] py-[0.18em] font-extrabold whitespace-nowrap text-white shadow-md"
        >
          {!calls.bid && (
            <Tail dir={tail} mobileDir={mobileTail} tone="border-[#fca5a5] bg-[#b91c1c]" />
          )}
          <span>K</span>
        </div>
      )}
      {calls.rekontra && (
        <div
          data-testid="rekontra-bubble"
          title={strings.bidding.rekontra}
          aria-label={strings.bidding.rekontra}
          className="relative flex items-center rounded-[0.65em] border-[1.5px] border-[#faf6ee] bg-brass px-[0.48em] py-[0.18em] font-extrabold whitespace-nowrap text-felt-950 shadow-md"
        >
          {!calls.bid && !calls.kontra && (
            <Tail dir={tail} mobileDir={mobileTail} tone="border-[#faf6ee] bg-brass" />
          )}
          <span>RK</span>
        </div>
      )}
    </div>
  );
}

function SeatThoughtBubble({
  playerName,
  tail,
  mobileTail,
  bidState,
  comboTags,
  revealedCombos,
  hasBlot,
}: {
  playerName: string;
  tail: TailDir;
  mobileTail?: TailDir;
  bidState?: SeatBidState;
  comboTags: readonly string[];
  revealedCombos: readonly Combo[];
  hasBlot: boolean;
}) {
  if (bidState) {
    const { lastCall, lastBid, isHigh } = bidState;

    if (lastCall.type === 'KONTRA') {
      return (
        <div
          data-testid="thought-bubble-bid"
          className="relative flex items-center rounded-[0.9em] border-2 border-[#fca5a5] bg-[#b91c1c] px-[0.8em] py-[0.35em] font-extrabold whitespace-nowrap text-white shadow-[0_10px_24px_rgba(185,28,28,0.5)]"
        >
          <Tail dir={tail} mobileDir={mobileTail} tone="border-[#fca5a5] bg-[#b91c1c]" />
          <span>{strings.bidding.kontra}!</span>
        </div>
      );
    }

    if (lastCall.type === 'REKONTRA') {
      return (
        <div
          data-testid="thought-bubble-bid"
          className="relative flex items-center rounded-[0.9em] border-2 border-[#faf6ee] bg-brass px-[0.8em] py-[0.35em] font-extrabold whitespace-nowrap text-felt-950 shadow-[0_10px_24px_rgba(201,162,74,0.55)]"
        >
          <Tail dir={tail} mobileDir={mobileTail} tone="border-[#faf6ee] bg-brass" />
          <span>{strings.bidding.rekontra}!</span>
        </div>
      );
    }

    if (lastCall.type === 'BID') {
      return (
        <div
          data-testid="thought-bubble-bid"
          className={`relative flex items-center gap-[0.4em] rounded-[0.9em] border-2 whitespace-nowrap ${
            isHigh
              ? 'border-brass bg-[#faf6ee] px-[0.9em] py-[0.4em] text-[1.2em] text-[#18181b] shadow-[0_10px_28px_rgba(0,0,0,0.55)] ring-2 ring-brass/70'
              : 'border-parchment/55 bg-[#faf6ee]/85 px-[0.7em] py-[0.3em] text-[#18181b]/85 opacity-85 shadow-md'
          }`}
        >
          <Tail
            dir={tail}
            mobileDir={mobileTail}
            tone={isHigh ? 'border-brass bg-[#faf6ee]' : 'border-parchment/55 bg-[#faf6ee]'}
          />
          <BidInline bid={lastCall.bid} large={isHigh} />
        </div>
      );
    }

    return (
      <div
        data-testid="thought-bubble-bid"
        className="relative flex items-center gap-[0.4em] rounded-[0.9em] border-2 border-parchment/35 bg-felt-950/92 px-[0.7em] py-[0.3em] font-semibold whitespace-nowrap text-parchment/85 shadow-md"
      >
        <Tail dir={tail} mobileDir={mobileTail} tone="border-parchment/35 bg-felt-950" />
        {lastBid && (
          <>
            <span className="rounded bg-[#faf6ee]/85 px-[0.4em] text-[0.9em] opacity-90">
              <BidInline bid={lastBid} />
            </span>
            <span className="text-parchment/40">·</span>
          </>
        )}
        <span>{strings.bidding.pass}</span>
      </div>
    );
  }

  if (revealedCombos.length > 0) {
    return (
      <div
        data-testid="thought-bubble-revealed"
        aria-label={`${playerName} ${strings.table.combosRevealed}`}
        className="relative flex flex-wrap items-center justify-center gap-[0.5em] rounded-[0.9em] border-2 border-brass bg-felt-950/92 px-[0.6em] py-[0.4em] shadow-[0_10px_24px_rgba(0,0,0,0.55)]"
      >
        <Tail dir={tail} mobileDir={mobileTail} tone="border-brass bg-felt-950" />
        {revealedCombos.map((c) => (
          <div key={c.id} className="flex">
            {c.cards.map((card, idx) => (
              <PlayingCard
                key={card}
                card={card}
                size="combo"
                className={idx > 0 ? '-ml-[calc(var(--blot-combo-w,2.5rem)*0.34)]' : ''}
              />
            ))}
          </div>
        ))}
        {hasBlot && (
          <span className="rounded-[0.5em] bg-brass px-[0.5em] py-[0.1em] text-[0.8em] font-bold text-felt-950">
            Blot
          </span>
        )}
      </div>
    );
  }

  if (comboTags.length > 0 || hasBlot) {
    return (
      <div
        data-testid="thought-bubble-bonus"
        aria-label={`${playerName} ${strings.table.combosRevealed}`}
        className="relative flex items-center gap-[0.5em] rounded-[0.9em] border-2 border-brass bg-[#faf6ee] px-[0.8em] py-[0.35em] font-extrabold whitespace-nowrap text-[#18181b] shadow-[0_10px_24px_rgba(0,0,0,0.5)]"
      >
        <Tail dir={tail} mobileDir={mobileTail} tone="border-brass bg-[#faf6ee]" />
        {comboTags.map((tag, i) => (
          <span key={tag} className={i > 0 ? 'border-l border-black/20 pl-[0.5em]' : ''}>
            {tag}
          </span>
        ))}
        {hasBlot && (
          <span className="rounded bg-brass px-[0.4em] py-[0.05em] text-[0.82em] font-bold text-felt-950">
            Blot
          </span>
        )}
      </div>
    );
  }

  return null;
}

function SeatBadge({
  player,
  handCount,
  isDealer,
  isCurrent,
  clock,
  online,
  orientation = 'horizontal',
  bidState,
  playCalls,
  comboTags,
  revealedCombos,
  hasBlot,
}: {
  player: PlayerView;
  handCount: number;
  isDealer: boolean;
  isCurrent: boolean;
  clock: TurnClock | null;
  online: boolean;
  orientation?: 'horizontal' | 'vertical-left' | 'vertical-right';
  bidState?: SeatBidState;
  playCalls: SeatPlayCalls | null;
  comboTags: readonly string[];
  revealedCombos: readonly Combo[];
  hasBlot: boolean;
}) {
  const isVertical = orientation !== 'horizontal';
  const fanOrientation = isVertical ? 'vertical' : 'horizontal';
  const bubblePos =
    orientation === 'vertical-left'
      ? 'bottom-full mb-3 left-0 items-start sm:bottom-auto sm:mb-0 sm:left-full sm:ml-3 sm:top-1/2 sm:-translate-y-1/2 sm:items-start'
      : orientation === 'vertical-right'
        ? 'bottom-full mb-3 right-0 items-end sm:bottom-auto sm:mb-0 sm:right-full sm:mr-3 sm:top-1/2 sm:-translate-y-1/2 sm:items-end'
        : 'top-full mt-2.5 left-1/2 -translate-x-1/2 items-center sm:top-1/2 sm:mt-0 sm:left-full sm:ml-4 sm:translate-x-0 sm:-translate-y-1/2 sm:items-start';
  const tailDir: TailDir =
    orientation === 'vertical-left' ? 'left' : orientation === 'vertical-right' ? 'right' : 'left';
  const mobileTailDir: TailDir =
    orientation === 'vertical-left'
      ? 'down-left'
      : orientation === 'vertical-right'
        ? 'down-right'
        : 'up';

  const miniPos =
    orientation === 'vertical-left'
      ? 'bottom-full mb-1.5 left-0 sm:left-1/2 sm:-translate-x-1/2'
      : orientation === 'vertical-right'
        ? 'bottom-full mb-1.5 right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2'
        : 'left-full ml-1.5 top-1/2 -translate-y-1/2';
  const miniTail: TailDir = isVertical ? 'down' : 'left';
  const miniMobileTail: TailDir =
    orientation === 'vertical-left'
      ? 'down-left'
      : orientation === 'vertical-right'
        ? 'down-right'
        : 'left';

  return (
    <div className="pointer-events-none relative flex items-center justify-center">
      {handCount > 0 ? (
        <CardBackFan
          count={handCount}
          maxShown={8}
          orientation={fanOrientation}
          backBgClass="bg-[#1a2b4c]"
          overlap={-0.52}
        />
      ) : (
        <div
          aria-hidden="true"
          className={
            isVertical
              ? 'h-[var(--ct-opp-h,4.8rem)] w-[var(--ct-opp-w,3.4rem)]'
              : 'h-[var(--ct-opp-w,3.4rem)] w-[var(--ct-opp-h,4.8rem)]'
          }
        />
      )}
      <div className="absolute">
        <div className="relative">
          <NamePlate
            name={player.name}
            online={online}
            isCurrent={isCurrent}
            clock={clock}
            orientation={orientation}
            meta={isDealer ? <DealerChip vertical={isVertical} /> : undefined}
          />
          {playCalls && (
            <div className={`absolute z-30 ${miniPos}`}>
              <SeatContractMiniBubbles
                calls={playCalls}
                tail={miniTail}
                mobileTail={miniMobileTail}
              />
            </div>
          )}
        </div>
      </div>
      <div
        style={{ fontSize: 'var(--ct-fs-bubble)' }}
        className={`absolute z-30 flex flex-col gap-[0.4em] ${bubblePos}`}
      >
        <SeatThoughtBubble
          playerName={player.name}
          tail={tailDir}
          mobileTail={mobileTailDir}
          {...(bidState === undefined ? {} : { bidState })}
          comboTags={comboTags}
          revealedCombos={revealedCombos}
          hasBlot={hasBlot}
        />
      </div>
    </div>
  );
}

export function BazarBlotTable({
  view,
  onIntent,
  presence,
  turnDeadline,
  clockOffset = 0,
  statusChip,
  side,
  onPlayAgain,
  endNote,
  onExit,
  exitCopy,
}: OnlineTableProps<GameView, ActionIntent>) {
  const [error, setError] = useState<string | null>(null);
  const [seenRound, setSeenRound] = useState(() => view.rounds.at(-1)?.roundNo ?? 0);
  const [sweptRoundNo, setSweptRoundNo] = useState(() => view.rounds.at(-1)?.roundNo ?? 0);

  const latestSummary = view.rounds.at(-1) ?? null;
  const latestRoundNo = latestSummary?.roundNo ?? 0;
  const effectiveSeenRound = latestRoundNo === 0 ? 0 : seenRound;
  const effectiveSweptRoundNo = latestRoundNo === 0 ? 0 : sweptRoundNo;
  const latestRedeal = Boolean(latestSummary?.redeal);
  const latestFinalTrick = latestSummary?.finalTrick ?? null;
  const hasFinalTrick = latestFinalTrick !== null;
  const latestContract = latestSummary?.contract ?? null;

  const roundEndSweep = useMemo(
    () =>
      latestRoundNo > effectiveSweptRoundNo && !latestRedeal && latestFinalTrick
        ? {
            roundNo: latestRoundNo,
            trick: latestFinalTrick,
            strain: latestContract?.strain,
            contract: latestContract,
          }
        : null,
    [latestRoundNo, effectiveSweptRoundNo, latestRedeal, latestFinalTrick, latestContract],
  );

  useEffect(() => {
    if (latestRoundNo === 0 && (seenRound !== 0 || sweptRoundNo !== 0)) {
      const id = setTimeout(() => {
        setSeenRound(0);
        setSweptRoundNo(0);
      }, 0);
      return () => clearTimeout(id);
    }
    if (latestRoundNo <= effectiveSweptRoundNo) return;
    if (latestRedeal || !hasFinalTrick) {
      const id = setTimeout(() => setSweptRoundNo(latestRoundNo), 0);
      return () => clearTimeout(id);
    }
    const timer = setTimeout(() => setSweptRoundNo(latestRoundNo), 1550);
    return () => clearTimeout(timer);
  }, [latestRoundNo, latestRedeal, hasFinalTrick, seenRound, sweptRoundNo, effectiveSweptRoundNo]);

  const baseSeat = view.viewerSeat ?? 0;
  const seatPositions: [number, number, number, number] = [
    baseSeat,
    (baseSeat + 1) % 4,
    (baseSeat + 2) % 4,
    (baseSeat + 3) % 4,
  ];
  const [bottomSeat, leftSeat, topSeat, rightSeat] = seatPositions;

  const sendIntent = async (intent: ActionIntent) => {
    setError(null);
    const err = await onIntent(intent);
    if (err) setError(err.message);
  };

  const myHand = useMemo(() => {
    if (view.viewerSeat === null || roundEndSweep !== null) return [];
    const raw = view.players[view.viewerSeat]?.hand ?? [];
    return sortHand(raw, view.contract?.strain);
  }, [view.viewerSeat, view.players, view.contract?.strain, roundEndSweep]);

  const legalSet = useMemo(() => new Set(view.legalCards), [view.legalCards]);
  const isMyTurn =
    roundEndSweep === null && view.viewerSeat !== null && view.viewerSeat === view.currentSeat;

  const showSummary =
    roundEndSweep === null &&
    view.status === 'playing' &&
    latestSummary !== null &&
    latestSummary.roundNo > effectiveSeenRound;

  const winningNames =
    view.result !== null
      ? `${view.players[view.result.winningTeam]?.name} & ${view.players[view.result.winningTeam + 2]?.name}`
      : '';

  const isOnline = (id: string) => (presence ? presence.get(id) !== false : true);
  const turnActive = roundEndSweep === null && view.status === 'playing';
  const clock = useTurnClock(turnDeadline, clockOffset, turnActive);
  const isSeatCurrent = (seat: number) => turnActive && seat === view.currentSeat;
  const clockFor = (seat: number) => (isSeatCurrent(seat) ? clock : null);

  const activeContract: Contract | null = roundEndSweep
    ? roundEndSweep.contract
    : view.phase === 'playing'
      ? view.contract
      : null;
  const playCallsFor = (seat: number): SeatPlayCalls | null => {
    if (!activeContract) return null;
    const bid =
      activeContract.seat === seat
        ? {
            value: activeContract.value,
            strain: activeContract.strain,
            kaput: activeContract.kaput,
          }
        : null;
    const kontra = activeContract.kontra >= 1 && activeContract.kontraBy === seat;
    const rekontra = activeContract.kontra === 2 && activeContract.rekontraBy === seat;
    if (!bid && !kontra && !rekontra) return null;
    return { bid, kontra, rekontra };
  };

  const bidStateBySeat = useMemo(() => {
    const map = new Map<number, SeatBidState>();
    if (view.phase === 'playing' || roundEndSweep !== null) return map;
    const high = view.bidding.high;
    const highSeat = high?.seat ?? -1;
    const lastBidMap = new Map<number, Bid>();
    const lastCallMap = new Map<number, BidCall>();
    for (const c of view.bidding.calls) {
      lastCallMap.set(c.seat, c);
      if (c.type === 'BID') lastBidMap.set(c.seat, c.bid);
    }
    for (const [seat, rawLastCall] of lastCallMap) {
      const lastCall: BidCall =
        seat === highSeat && high && rawLastCall.type === 'PASS'
          ? { seat, type: 'BID', bid: high.bid }
          : rawLastCall;
      map.set(seat, {
        lastCall,
        lastBid: lastBidMap.get(seat) ?? null,
        isHigh: seat === highSeat,
      });
    }
    return map;
  }, [view.phase, view.bidding.calls, view.bidding.high, roundEndSweep]);

  const comboTagsBySeat = useMemo(() => {
    const map = new Map<number, string[]>();
    if (
      view.phase !== 'playing' ||
      roundEndSweep !== null ||
      (view.combos.revealed && view.combos.revealed.length > 0)
    ) {
      return map;
    }
    for (let s = 0; s < 4; s++) {
      const list = view.combos.announced.filter((c) => c.seat === s);
      if (list.length > 0) map.set(s, groupComboTags(list));
    }
    return map;
  }, [view.phase, view.combos.announced, view.combos.revealed, roundEndSweep]);

  const revealedBySeat = useMemo(() => {
    const map = new Map<number, Combo[]>();
    if (view.phase !== 'playing' || roundEndSweep !== null || !view.combos.revealed) return map;
    for (const c of view.combos.revealed) {
      const prev = map.get(c.seat) ?? [];
      prev.push(c);
      map.set(c.seat, prev);
    }
    return map;
  }, [view.phase, view.combos.revealed, roundEndSweep]);

  const seatHandCount = (seat: number) =>
    roundEndSweep !== null ? 0 : (view.players[seat]?.handCount ?? 0);

  const blotSeat =
    view.phase === 'playing' && roundEndSweep === null && view.combos.blot
      ? view.combos.blot.seat
      : -1;

  const activeRoundDisplay = roundEndSweep ? roundEndSweep.roundNo : view.roundNo;
  const bottomPlayer = view.players[bottomSeat];

  const seatProps = (seat: number) => {
    const bidState = bidStateBySeat.get(seat);
    return {
      player: view.players[seat]!,
      handCount: seatHandCount(seat),
      isDealer: seat === view.dealer,
      isCurrent: isSeatCurrent(seat),
      clock: clockFor(seat),
      online: isOnline(view.players[seat]!.id),
      ...(bidState === undefined ? {} : { bidState }),
      playCalls: playCallsFor(seat),
      comboTags: comboTagsBySeat.get(seat) ?? [],
      revealedCombos: revealedBySeat.get(seat) ?? [],
      hasBlot: seat === blotSeat,
    };
  };

  return (
    <CardTableShell
      gameId="bazar-blot"
      version={view.version}
      isMyTurn={isMyTurn}
      turnAnnouncement={
        isMyTurn
          ? strings.table.yourTurn
          : strings.table.waitingTurn(view.players[view.currentSeat]?.name ?? '')
      }
      roundLabel={strings.table.round(activeRoundDisplay)}
      hudExtra={
        view.lastTrick && roundEndSweep === null ? (
          <div
            title={`${strings.table.lastTrick}: ${view.players[view.lastTrick.winner]?.name}`}
            className="hidden items-center gap-1 rounded-xl border border-parchment/15 bg-felt-900/80 px-2 py-1 backdrop-blur-xs 2xl:flex"
          >
            {view.lastTrick.plays.map((p) => (
              <PlayingCard key={p.card} card={p.card} size="xs" />
            ))}
          </div>
        ) : undefined
      }
      statusChip={statusChip}
      scoreboard={<ScoreBoard view={view} />}
      error={error}
      styleVars={BLOT_STYLE_VARS}
      arenaFrameClass="mt-[calc(var(--ct-opp-h)*0.5)] mb-[calc(var(--ct-hand-h)*0.46)] px-[calc(var(--ct-opp-h)*0.36)]"
      customRim={
        <>
          <div className="absolute -top-[calc(var(--ct-opp-h)*0.48)] left-1/2 z-20 -translate-x-1/2">
            <SeatBadge {...seatProps(topSeat)} />
          </div>
          <div className="absolute top-[42%] -left-[calc(var(--ct-opp-h)*0.46)] z-20 -translate-y-1/2 sm:top-1/2">
            <SeatBadge {...seatProps(leftSeat)} orientation="vertical-left" />
          </div>
          <div className="absolute top-[42%] -right-[calc(var(--ct-opp-h)*0.46)] z-20 -translate-y-1/2 sm:top-1/2">
            <SeatBadge {...seatProps(rightSeat)} orientation="vertical-right" />
          </div>
        </>
      }
      arenaOverlay={
        <>
          {bottomPlayer && view.viewerSeat !== null && (
            <div
              style={{ fontSize: 'var(--ct-fs-bubble)' }}
              className="absolute bottom-[calc(var(--ct-hand-h)*0.08)] left-[calc(50%+var(--ct-hand-w)*3.25)] z-20 flex flex-col items-start gap-[0.45em] max-sm:portrait:right-3 max-sm:portrait:bottom-[calc(var(--ct-hand-h)*0.54)] max-sm:portrait:left-auto max-sm:portrait:items-end"
            >
              <SeatThoughtBubble
                playerName={bottomPlayer.name}
                tail="down-left"
                mobileTail="down-right"
                {...(bidStateBySeat.get(bottomSeat) === undefined
                  ? {}
                  : { bidState: bidStateBySeat.get(bottomSeat)! })}
                comboTags={comboTagsBySeat.get(bottomSeat) ?? []}
                revealedCombos={revealedBySeat.get(bottomSeat) ?? []}
                hasBlot={bottomSeat === blotSeat}
              />
              <div className="flex flex-col items-start gap-1.5 max-sm:portrait:items-end">
                <SeatContractMiniBubbles calls={playCallsFor(bottomSeat)} tail="down" />
                <NamePlate
                  name={bottomPlayer.name}
                  online={isOnline(bottomPlayer.id)}
                  isCurrent={isSeatCurrent(bottomSeat)}
                  clock={clockFor(bottomSeat)}
                  meta={bottomSeat === view.dealer ? <DealerChip /> : undefined}
                />
              </div>
            </div>
          )}

          {roundEndSweep === null && view.combos.canDeclareBonus && (
            <div className="absolute bottom-[calc(var(--ct-hand-h)*0.66)] left-1/2 z-30 -translate-x-1/2">
              <button
                type="button"
                onClick={() => void sendIntent({ type: 'DECLARE_BONUS' })}
                style={{ fontSize: 'var(--ct-fs-bubble)' }}
                className="cursor-pointer rounded-full border-2 border-[#faf6ee] bg-brass px-[1em] py-[0.3em] font-extrabold text-felt-950 shadow-lg transition-transform hover:scale-105"
              >
                {strings.table.bonus}
              </button>
            </div>
          )}
        </>
      }
      hand={
        view.viewerSeat !== null && myHand.length > 0
          ? {
              cards: myHand,
              keyOf: (c) => c,
              overlapFactor: -0.31,
              degStep: 2.3,
              arcStep: 1.1,
              renderCard: (card) => {
                const canPlay = view.phase === 'playing' && isMyTurn && legalSet.has(card);
                return (
                  <PlayingCard
                    card={card}
                    isTrump={
                      view.contract !== null &&
                      view.contract.strain !== 'BOY' &&
                      card.endsWith(view.contract.strain)
                    }
                    playable={canPlay}
                    disabled={!canPlay}
                    onClick={() => void sendIntent({ type: 'PLAY', card })}
                  />
                );
              },
            }
          : undefined
      }
      side={side}
      chatOpenLabel={strings.table.chatOpen}
      chatCloseLabel={strings.table.chatClose}
      onExit={onExit}
      exitCopy={exitCopy}
      modals={
        <>
          <RoundSummaryDialog
            summary={showSummary ? latestSummary : null}
            viewerSeat={view.viewerSeat}
            onClose={() => {
              if (latestSummary) setSeenRound(latestSummary.roundNo);
            }}
          />

          <Dialog
            open={view.status === 'finished' && roundEndSweep === null}
            onClose={onExit}
            title={strings.matchEnd.title}
          >
            <div className="flex flex-col gap-3 text-sm">
              <p className="font-display text-xl text-brass">
                {strings.matchEnd.winner(winningNames)}
              </p>
              <p className="text-parchment/80">
                {view.result?.reason === 'reverseKaput'
                  ? strings.matchEnd.reverseKaput
                  : strings.matchEnd.targetReached}
              </p>
              <p className="tabular-nums">
                {view.viewerSeat !== null ? strings.table.us : strings.table.teamLabel(0)}:{' '}
                <strong>
                  {view.scores[view.viewerSeat !== null ? teamOf(view.viewerSeat) : 0]}
                </strong>{' '}
                · {view.viewerSeat !== null ? strings.table.them : strings.table.teamLabel(1)}:{' '}
                <strong>
                  {view.scores[view.viewerSeat !== null ? 1 - teamOf(view.viewerSeat) : 1]}
                </strong>
              </p>
              {endNote && <p className="text-xs text-parchment/65">{endNote}</p>}
              <div className="mt-2 flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={onExit}>
                  {strings.matchEnd.exit}
                </Button>
                {onPlayAgain && <Button onClick={onPlayAgain}>{strings.matchEnd.playAgain}</Button>}
              </div>
            </div>
          </Dialog>
        </>
      }
    >
      {view.phase === 'playing' || roundEndSweep !== null ? (
        <TrickArea view={view} seatPositions={seatPositions} roundEndSweep={roundEndSweep} />
      ) : (
        <BiddingPanel view={view} onIntent={(i) => void sendIntent(i)} />
      )}
    </CardTableShell>
  );
}
