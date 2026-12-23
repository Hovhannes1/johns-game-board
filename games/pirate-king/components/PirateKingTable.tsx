'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CardBackFan,
  CardTableShell,
  NamePlate,
  useTurnClock,
} from '@/components/platform/CardTableShell';
import type { TurnClock } from '@/components/platform/CardTableShell';
import { CARD_IDS } from '@/games/pirate-king/engine';
import type {
  ActionIntent,
  CardId,
  CompletedTrick,
  GameView,
  PlayerView,
  Suit,
} from '@/games/pirate-king/engine';
import { strings } from '@/games/pirate-king/lib/strings';
import type { OnlineTableProps } from '@/platform/games/table';
import { Button, Dialog } from '@/platform/ui/Dialog';
import { HandSummaryDialog } from './HandSummaryDialog';
import { NotepadScoreboard } from './NotepadScoreboard';
import { PlayingCard } from './PlayingCard';

const CARD_SORT_WEIGHT: Record<CardId, number> = (() => {
  const order: CardId[] = [
    'PK',
    'SM',
    'P1',
    'P2',
    'P3',
    'P4',
    'P5',
    'M1',
    'M2',
    'K13',
    'K12',
    'K11',
    'K10',
    'K9',
    'K8',
    'K7',
    'K6',
    'K5',
    'K4',
    'K3',
    'K2',
    'K1',
    'Y13',
    'Y12',
    'Y11',
    'Y10',
    'Y9',
    'Y8',
    'Y7',
    'Y6',
    'Y5',
    'Y4',
    'Y3',
    'Y2',
    'Y1',
    'B13',
    'B12',
    'B11',
    'B10',
    'B9',
    'B8',
    'B7',
    'B6',
    'B5',
    'B4',
    'B3',
    'B2',
    'B1',
    'R13',
    'R12',
    'R11',
    'R10',
    'R9',
    'R8',
    'R7',
    'R6',
    'R5',
    'R4',
    'R3',
    'R2',
    'R1',
    'E1',
    'E2',
    'E3',
    'E4',
    'E5',
  ];
  const out = {} as Record<CardId, number>;
  for (const c of CARD_IDS) out[c] = 999;
  order.forEach((c, idx) => {
    out[c] = idx;
  });
  return out;
})();

function sortHand(hand: readonly CardId[]): CardId[] {
  return [...hand].sort((a, b) => CARD_SORT_WEIGHT[a] - CARD_SORT_WEIGHT[b]);
}

function BidStatusPill({
  player,
  phase,
  overrideWon,
  overrideBid,
}: {
  player: PlayerView;
  phase: 'bidding' | 'playing';
  overrideWon?: number;
  overrideBid?: number;
}) {
  if (phase === 'bidding' && overrideBid === undefined) {
    if (player.bid !== null) {
      return (
        <span
          data-testid="seat-bid-pill"
          className="rounded-full border border-brass bg-[#faf6ee] px-[0.6em] py-[0.15em] text-[0.82em] font-extrabold text-[#18181b] shadow"
        >
          Bid {player.bid}
        </span>
      );
    }
    return (
      <span
        data-testid="seat-bid-pill"
        className={`rounded-full border px-[0.6em] py-[0.15em] text-[0.8em] font-bold shadow ${
          player.hasBid
            ? 'border-gem-emerald/70 bg-felt-950 text-gem-emerald'
            : 'border-parchment/25 bg-felt-950/90 text-parchment/60'
        }`}
      >
        {player.hasBid ? strings.bidding.ready : strings.bidding.thinking}
      </span>
    );
  }

  const bid = overrideBid ?? player.bid ?? 0;
  const won = overrideWon ?? player.tricksWon;
  const tone =
    won === bid
      ? 'border-gem-emerald bg-[#ecfdf5] text-[#065f46]'
      : won > bid
        ? 'border-[#ef4444] bg-[#fef2f2] text-[#991b1b]'
        : 'border-brass bg-[#faf6ee] text-[#18181b]';

  return (
    <span
      data-testid="seat-bid-pill"
      className={`inline-flex items-center gap-[0.35em] rounded-full border-[1.5px] px-[0.6em] py-[0.15em] text-[0.84em] font-extrabold whitespace-nowrap tabular-nums shadow ${tone}`}
    >
      <span>
        {won}/{bid}
      </span>
      {player.potentialBonus > 0 && overrideBid === undefined && (
        <span className="rounded bg-brass px-[0.32em] text-[0.82em] text-felt-950">
          +{player.potentialBonus}
        </span>
      )}
    </span>
  );
}

function PirateSeatMeta({ score, isDealer }: { score: number; isDealer: boolean }) {
  return (
    <>
      <span className="relative text-[0.84em] font-bold text-brass tabular-nums [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]">
        {score}
      </span>
      {isDealer && (
        <span
          title={strings.table.dealer}
          className="relative rounded-full bg-brass/30 px-[0.38em] py-[0.08em] text-[0.76em] font-bold text-brass"
        >
          D
        </span>
      )}
    </>
  );
}

function OpponentSeat({
  player,
  handCount,
  phase,
  isDealer,
  isCurrent,
  clock,
  online,
  overrideWon,
  overrideBid,
}: {
  player: PlayerView;
  handCount: number;
  phase: 'bidding' | 'playing';
  isDealer: boolean;
  isCurrent: boolean;
  clock: TurnClock | null;
  online: boolean;
  overrideWon?: number;
  overrideBid?: number;
}) {
  return (
    <div
      style={{ fontSize: 'var(--ct-fs-bubble)' }}
      className="pointer-events-none relative flex flex-col items-center gap-[0.3em]"
    >
      {handCount > 0 && (
        <div className="-mb-[calc(var(--ct-opp-h)*0.32)]">
          <CardBackFan count={handCount} maxShown={10} backBgClass="bg-[#162238]" />
        </div>
      )}
      <div className="relative z-10 flex items-center gap-[0.35em]">
        <NamePlate
          name={player.name}
          online={online}
          isCurrent={isCurrent}
          clock={clock}
          meta={<PirateSeatMeta score={player.score} isDealer={isDealer} />}
        />
        <BidStatusPill
          player={player}
          phase={phase}
          {...(overrideWon === undefined ? {} : { overrideWon })}
          {...(overrideBid === undefined ? {} : { overrideBid })}
        />
      </div>
    </div>
  );
}

function ledSuitLabel(ledSuit: Suit | null): string {
  if (!ledSuit) return 'Open lead';
  return `${strings.suitSymbols[ledSuit]} ${strings.suits[ledSuit]}`;
}

function ledSuitTone(ledSuit: Suit | null): string {
  if (ledSuit === 'Y') return 'text-[#fde047]';
  if (ledSuit === 'B') return 'text-[#60a5fa]';
  if (ledSuit === 'R') return 'text-[#f87171]';
  if (ledSuit === 'K') return 'text-parchment';
  return 'text-brass';
}

export function PirateKingTable({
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
  const [scaryMaryPrompt, setScaryMaryPrompt] = useState(false);
  const [seenHandNo, setSeenHandNo] = useState(() => view.history.at(-1)?.handNo ?? 0);
  const [sweptHandNo, setSweptHandNo] = useState(() => view.history.at(-1)?.handNo ?? 0);
  const [midSweep, setMidSweep] = useState<{ key: string; trick: CompletedTrick } | null>(null);
  const lastMidKeyRef = useRef<string | null>(null);

  const latestSummary = view.history.at(-1) ?? null;
  const latestHandNo = latestSummary?.handNo ?? 0;
  const effectiveSeenHandNo = latestHandNo === 0 ? 0 : seenHandNo;
  const effectiveSweptHandNo = latestHandNo === 0 ? 0 : sweptHandNo;

  // Keep the final trick of a completed hand visible for 1.5s before opening HandSummaryDialog!
  const handEndSweep = useMemo(
    () => (latestHandNo > effectiveSweptHandNo && latestSummary ? latestSummary : null),
    [latestHandNo, effectiveSweptHandNo, latestSummary],
  );

  useEffect(() => {
    if (latestHandNo === 0 && (seenHandNo !== 0 || sweptHandNo !== 0)) {
      const id = setTimeout(() => {
        setSeenHandNo(0);
        setSweptHandNo(0);
      }, 0);
      return () => clearTimeout(id);
    }
    if (latestHandNo <= effectiveSweptHandNo) return;
    const timer = setTimeout(() => setSweptHandNo(latestHandNo), 1500);
    return () => clearTimeout(timer);
  }, [latestHandNo, seenHandNo, sweptHandNo, effectiveSweptHandNo]);

  // Mid-hand completed trick hold (1.2s) when nobody has played onto the next trick yet
  const midTrickKey =
    !handEndSweep &&
    view.phase === 'playing' &&
    view.trickNo > 1 &&
    view.trick.plays.length === 0 &&
    view.lastTrick
      ? `${view.handNo}:${view.lastTrick.trickNo}:${view.lastTrick.plays.map((p) => p.card).join(',')}`
      : null;

  const lastTrickRef = useRef(view.lastTrick);
  useEffect(() => {
    lastTrickRef.current = view.lastTrick;
  });

  useEffect(() => {
    if (!midTrickKey) {
      const clearId = setTimeout(() => setMidSweep(null), 0);
      return () => clearTimeout(clearId);
    }
    const trick = lastTrickRef.current;
    if (trick && midTrickKey !== lastMidKeyRef.current) {
      lastMidKeyRef.current = midTrickKey;
      const showId = setTimeout(() => setMidSweep({ key: midTrickKey, trick }), 0);
      const hideId = setTimeout(() => setMidSweep(null), 1200);
      return () => {
        clearTimeout(showId);
        clearTimeout(hideId);
      };
    }
  }, [midTrickKey]);

  const sendIntent = async (intent: ActionIntent) => {
    setError(null);
    setScaryMaryPrompt(false);
    let err = await onIntent(intent);
    // Simultaneous bids can cross on the wire; retry once after the host pushes the fresh view.
    if (err?.code === 'STALE_VERSION' && intent.type === 'BID') {
      await new Promise((r) => setTimeout(r, 30));
      err = await onIntent(intent);
    }
    if (err) setError(err.message);
  };

  const n = view.players.length;
  const bottomSeat = view.viewerSeat ?? 0;
  const oppSeats = useMemo(
    () => Array.from({ length: n - 1 }, (_, i) => (bottomSeat + 1 + i) % n),
    [bottomSeat, n],
  );

  const myHand = useMemo(() => {
    if (view.viewerSeat === null || handEndSweep !== null) return [];
    const raw = view.players[view.viewerSeat]?.hand ?? [];
    return sortHand(raw);
  }, [view.viewerSeat, view.players, handEndSweep]);

  const legalSet = useMemo(() => new Set(view.legalCards), [view.legalCards]);
  const isMyPlayTurn =
    handEndSweep === null &&
    view.status === 'playing' &&
    view.phase === 'playing' &&
    view.viewerSeat !== null &&
    view.viewerSeat === view.currentSeat;

  const isMyActionNeeded =
    handEndSweep === null &&
    view.status === 'playing' &&
    ((view.phase === 'bidding' && view.canBid) || isMyPlayTurn);

  const showSummary =
    handEndSweep === null &&
    view.status === 'playing' &&
    latestSummary !== null &&
    latestSummary.handNo > effectiveSeenHandNo;

  const isOnline = (id: string) => (presence ? presence.get(id) !== false : true);
  const turnActive = handEndSweep === null && view.status === 'playing';
  const clock = useTurnClock(turnDeadline, clockOffset, turnActive);
  const isSeatCurrent = (seat: number) => turnActive && seat === view.currentSeat;
  const clockFor = (seat: number) => (isSeatCurrent(seat) ? clock : null);

  const activeHandNo = handEndSweep ? handEndSweep.handNo : view.handNo;
  const activePhase = handEndSweep ? 'playing' : view.phase;
  const activeCompletedTrick: CompletedTrick | null = handEndSweep
    ? handEndSweep.finalTrick
    : view.trick.plays.length === 0
      ? (midSweep?.trick ?? null)
      : null;

  const displayedPlays = activeCompletedTrick ? activeCompletedTrick.plays : view.trick.plays;
  const displayedTrickNo = activeCompletedTrick ? activeCompletedTrick.trickNo : view.trickNo;
  const displayedWinner = activeCompletedTrick ? activeCompletedTrick.winner : null;
  const bottomPlayer = view.players[bottomSeat];

  const winnerNames = useMemo(() => {
    if (!view.result) return '';
    return view.result.standings
      .filter((s) => s.winner)
      .map((s) => view.players[s.seat]?.name ?? '')
      .join(' & ');
  }, [view.result, view.players]);

  const turnAnnouncement = isMyActionNeeded
    ? strings.table.yourTurn
    : view.phase === 'bidding'
      ? strings.table.waitingBids
      : strings.table.waitingTurn(view.players[view.currentSeat]?.name ?? '');

  return (
    <CardTableShell
      gameId="pirate-king"
      version={view.version}
      isMyTurn={isMyActionNeeded}
      turnAnnouncement={turnAnnouncement}
      roundLabel={strings.table.handLabel(activeHandNo)}
      statusChip={statusChip}
      scoreboard={<NotepadScoreboard view={view} />}
      error={error}
      compactRim={n >= 5}
      feltBgClass="bg-[radial-gradient(ellipse_at_center,#184e42_0%,#11352d_70%,#0b231e_100%)]"
      opponents={oppSeats.map((seat) => {
        const p = view.players[seat]!;
        return (
          <OpponentSeat
            key={p.id}
            player={p}
            handCount={handEndSweep ? 0 : p.handCount}
            phase={activePhase}
            isDealer={seat === (handEndSweep ? handEndSweep.dealer : view.dealer)}
            isCurrent={isSeatCurrent(seat)}
            clock={clockFor(seat)}
            online={isOnline(p.id)}
            {...(handEndSweep
              ? {
                  overrideWon: handEndSweep.tricksWon[seat],
                  overrideBid: handEndSweep.bids[seat],
                }
              : {})}
          />
        );
      })}
      arenaOverlay={
        <>
          {scaryMaryPrompt && isMyPlayTurn && (
            <div
              role="group"
              aria-label={strings.scaryMary.prompt}
              style={{ fontSize: 'var(--ct-fs-bubble)' }}
              className="absolute bottom-[calc(var(--ct-hand-h)*0.56)] left-1/2 z-30 flex -translate-x-1/2 items-center gap-[0.45em] rounded-full border-2 border-brass bg-felt-950/95 px-[0.85em] py-[0.38em] whitespace-nowrap shadow-xl"
            >
              <span className="font-semibold text-parchment">{strings.scaryMary.prompt}</span>
              <button
                type="button"
                onClick={() => void sendIntent({ type: 'PLAY', card: 'SM', scaryMaryAs: 'pirate' })}
                className="cursor-pointer rounded-full bg-[#7f1d1d] px-[0.75em] py-[0.2em] font-bold text-[#fde68a] hover:bg-[#991b1b]"
              >
                {strings.scaryMary.asPirate}
              </button>
              <button
                type="button"
                onClick={() => void sendIntent({ type: 'PLAY', card: 'SM', scaryMaryAs: 'escape' })}
                className="cursor-pointer rounded-full bg-[#334155] px-[0.75em] py-[0.2em] font-bold text-white hover:bg-[#475569]"
              >
                {strings.scaryMary.asEscape}
              </button>
              <button
                type="button"
                onClick={() => setScaryMaryPrompt(false)}
                className="cursor-pointer px-[0.35em] text-[0.85em] text-parchment/65 hover:text-parchment"
              >
                {strings.scaryMary.cancel}
              </button>
            </div>
          )}

          {bottomPlayer && view.viewerSeat !== null && (
            <div
              style={{ fontSize: 'var(--ct-fs-bubble)' }}
              className="absolute right-4 bottom-2.5 z-20 flex items-center gap-[0.4em] sm:right-6"
            >
              <BidStatusPill
                player={bottomPlayer}
                phase={activePhase}
                {...(handEndSweep
                  ? {
                      overrideWon: handEndSweep.tricksWon[bottomSeat],
                      overrideBid: handEndSweep.bids[bottomSeat],
                    }
                  : {})}
              />
              <NamePlate
                name={bottomPlayer.name}
                online={isOnline(bottomPlayer.id)}
                isCurrent={isSeatCurrent(bottomSeat)}
                clock={clockFor(bottomSeat)}
                meta={
                  <PirateSeatMeta
                    score={bottomPlayer.score}
                    isDealer={bottomSeat === (handEndSweep ? handEndSweep.dealer : view.dealer)}
                  />
                }
              />
            </div>
          )}
        </>
      }
      hand={
        view.viewerSeat !== null && myHand.length > 0
          ? {
              cards: myHand,
              keyOf: (c) => c,
              overlapFactor: myHand.length >= 8 ? -0.4 : -0.3,
              degStep: myHand.length >= 8 ? 1.8 : 2.3,
              arcStep: myHand.length >= 8 ? 0.75 : 1.05,
              renderCard: (card) => {
                const canPlay = isMyPlayTurn && legalSet.has(card);
                return (
                  <PlayingCard
                    card={card}
                    playable={canPlay}
                    disabled={!canPlay}
                    dimmed={isMyPlayTurn && !canPlay}
                    onClick={() => {
                      if (card === 'SM') {
                        setScaryMaryPrompt((v) => !v);
                      } else {
                        void sendIntent({ type: 'PLAY', card });
                      }
                    }}
                  />
                );
              },
            }
          : undefined
      }
      side={side}
      onExit={onExit}
      exitCopy={exitCopy}
      modals={
        <>
          <HandSummaryDialog
            summary={showSummary ? latestSummary : null}
            players={view.players}
            onClose={() => {
              if (latestSummary) setSeenHandNo(latestSummary.handNo);
            }}
          />

          <Dialog
            open={view.status === 'finished' && handEndSweep === null}
            onClose={onExit}
            title={strings.table.matchOverTitle}
          >
            <div className="flex flex-col gap-3 text-sm">
              <p className="font-display text-xl text-brass">
                🏴‍☠️ {winnerNames} wins the Pirate King crown!
              </p>
              <table className="w-full text-left tabular-nums">
                <thead className="text-xs text-parchment/60 uppercase">
                  <tr>
                    <th className="py-1">Rank</th>
                    <th className="py-1">Pirate</th>
                    <th className="py-1 text-right">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {view.result?.standings.map((s) => (
                    <tr key={s.playerId} className="border-t border-parchment/10">
                      <td className="py-1.5 font-semibold">
                        {s.winner ? '★ ' : ''}#{s.rank}
                      </td>
                      <td className="py-1.5 font-semibold">{view.players[s.seat]?.name}</td>
                      <td className="py-1.5 text-right font-bold text-brass">{s.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {endNote && <p className="text-xs text-parchment/65">{endNote}</p>}
              <div className="mt-2 flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={onExit}>
                  Leave table
                </Button>
                {onPlayAgain && <Button onClick={onPlayAgain}>Play again</Button>}
              </div>
            </div>
          </Dialog>
        </>
      }
    >
      {activePhase === 'bidding' ? (
        <section
          aria-label={strings.bidding.region}
          style={{ fontSize: 'var(--ct-fs-panel)' }}
          className="flex max-w-[min(84%,23em)] flex-col items-center gap-[0.55em] rounded-2xl border border-brass/50 bg-felt-950/92 px-[1.1em] py-[0.8em] text-center shadow-[0_14px_34px_rgba(0,0,0,0.55)] backdrop-blur-xs"
        >
          {view.viewerSeat === null ? (
            <p className="font-display text-[1.05em] font-semibold text-brass">
              {strings.table.waitingBids}
            </p>
          ) : view.canBid ? (
            <>
              <p className="font-display text-[1.05em] font-semibold text-brass">
                {strings.bidding.prompt(view.handNo)}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-[0.35em]">
                {Array.from({ length: view.handNo + 1 }, (_, b) => (
                  <button
                    key={b}
                    type="button"
                    aria-label={`Bid ${b}`}
                    onClick={() => void sendIntent({ type: 'BID', bid: b })}
                    className="min-w-[2.2em] cursor-pointer rounded-lg border border-brass/55 bg-felt-900 px-[0.55em] py-[0.3em] font-extrabold text-parchment tabular-nums shadow transition-colors hover:border-brass hover:bg-brass hover:text-felt-950"
                  >
                    {b}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="font-semibold text-gem-emerald">
              {strings.bidding.locked(bottomPlayer?.bid ?? 0)}
            </p>
          )}
        </section>
      ) : (
        <section
          aria-label="Current trick"
          className="flex max-w-full flex-col items-center gap-[clamp(0.3rem,0.9vmin,0.75rem)]"
        >
          <div className="flex items-center gap-2 rounded-full border border-parchment/15 bg-felt-950/75 px-3 py-0.5 text-[clamp(0.68rem,1.35vmin,0.92rem)] font-semibold tracking-wider text-parchment/75 uppercase">
            <span>{strings.table.trickLabel(displayedTrickNo, activeHandNo)}</span>
            <span aria-hidden="true">·</span>
            <span className={activeCompletedTrick ? 'text-brass' : ledSuitTone(view.ledSuit)}>
              {activeCompletedTrick
                ? `Won by ${view.players[activeCompletedTrick.winner]?.name}${
                    activeCompletedTrick.bonus > 0 ? ` (+${activeCompletedTrick.bonus})` : ''
                  }`
                : ledSuitLabel(view.ledSuit)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-[clamp(0.3rem,1.1vmin,0.85rem)]">
            {displayedPlays.length === 0 ? (
              <div className="flex h-[var(--ct-center-h,6.8rem)] w-[var(--ct-center-w,4.8rem)] items-center justify-center rounded-xl border border-dashed border-parchment/20 text-xs text-parchment/40">
                Lead
              </div>
            ) : (
              displayedPlays.map((play) => {
                const p = view.players[play.seat];
                const isWinner = displayedWinner === play.seat;
                return (
                  <div
                    key={`${play.seat}-${play.card}`}
                    className="flex flex-col items-center gap-1"
                  >
                    <PlayingCard
                      card={play.card}
                      size="trick"
                      {...(play.scaryMaryAs ? { scaryMaryAs: play.scaryMaryAs } : {})}
                      className={isWinner ? 'scale-105 ring-3 ring-brass' : ''}
                    />
                    <span
                      className={`max-w-[5.5rem] truncate rounded-full px-2 py-0.5 text-[clamp(0.64rem,1.2vmin,0.82rem)] font-semibold ${
                        isWinner ? 'bg-brass text-felt-950' : 'bg-felt-950/80 text-parchment/80'
                      }`}
                    >
                      {isWinner ? '★ ' : ''}
                      {p?.name}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}
    </CardTableShell>
  );
}
