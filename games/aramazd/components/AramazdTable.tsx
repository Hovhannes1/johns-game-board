'use client';

import { useMemo, useState } from 'react';
import {
  CardBackFan,
  CardTableShell,
  NamePlate,
  useTurnClock,
} from '@/components/platform/CardTableShell';
import type { TurnClock } from '@/components/platform/CardTableShell';
import {
  COLORS,
  colorOf,
  isUniformColorOrRank,
  rankOf,
  setValue,
  validatePlay,
} from '@/games/aramazd/engine';
import type { ActionIntent, CardId, GameView, PlayerView } from '@/games/aramazd/engine';
import { strings } from '@/games/aramazd/lib/strings';
import type { OnlineTableProps } from '@/platform/games/table';
import { Button, Dialog } from '@/platform/ui/Dialog';
import { HandSummaryDialog } from './HandSummaryDialog';
import { PlayingCard, cardAriaLabel } from './PlayingCard';
import { Scorepad } from './Scorepad';

type SortMode = 'rank' | 'color';

function sortViewerHand(hand: readonly CardId[], mode: SortMode): CardId[] {
  return [...hand].sort((a, b) => {
    const colorDiff = COLORS.indexOf(colorOf(a)) - COLORS.indexOf(colorOf(b));
    const rankDiff = rankOf(b) - rankOf(a);
    return mode === 'rank' ? rankDiff || colorDiff : colorDiff || rankDiff;
  });
}

function AramazdSeatMeta({
  score,
  handCount,
  isStarter,
  isRoundLeader,
}: {
  score: number;
  handCount?: number;
  isStarter: boolean;
  isRoundLeader: boolean;
}) {
  return (
    <>
      <span
        title="Total points (lowest wins)"
        className="relative text-[0.84em] font-bold text-brass tabular-nums [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]"
      >
        {score}pt
      </span>
      {handCount !== undefined && (
        <span className="relative rounded-full bg-parchment/15 px-[0.42em] py-[0.08em] text-[0.76em] font-bold text-parchment tabular-nums">
          {handCount}🂠
        </span>
      )}
      {isRoundLeader && (
        <span
          title="Holds current middle set"
          className="relative rounded-full bg-brass px-[0.42em] py-[0.08em] text-[0.74em] font-extrabold text-felt-950"
        >
          ★
        </span>
      )}
      {isStarter && !isRoundLeader && (
        <span
          title={strings.table.starter}
          className="relative rounded-full bg-brass/30 px-[0.38em] py-[0.08em] text-[0.74em] font-bold text-brass"
        >
          S
        </span>
      )}
    </>
  );
}

function OpponentSeat({
  player,
  isStarter,
  isRoundLeader,
  isCurrent,
  clock,
  online,
}: {
  player: PlayerView;
  isStarter: boolean;
  isRoundLeader: boolean;
  isCurrent: boolean;
  clock: TurnClock | null;
  online: boolean;
}) {
  return (
    <div
      style={{ fontSize: 'var(--ct-fs-bubble)' }}
      className="pointer-events-none relative flex flex-col items-center gap-[0.3em]"
    >
      {player.handCount > 0 && (
        <div className="-mb-[calc(var(--ct-opp-h)*0.32)]">
          <CardBackFan count={player.handCount} maxShown={9} backBgClass="bg-[#1b1635]" />
        </div>
      )}
      <div className="relative z-10 flex items-center">
        <NamePlate
          name={player.name}
          online={online}
          isCurrent={isCurrent}
          clock={clock}
          meta={
            <AramazdSeatMeta
              score={player.score}
              handCount={player.handCount}
              isStarter={isStarter}
              isRoundLeader={isRoundLeader}
            />
          }
        />
      </div>
    </div>
  );
}

export function AramazdTable({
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
  const [sortMode, setSortMode] = useState<SortMode>('rank');
  const [seenHandNo, setSeenHandNo] = useState(() => view.history.at(-1)?.handNo ?? 0);
  const [draft, setDraft] = useState<{
    version: number;
    cards: CardId[];
    pickup: CardId | null;
  }>({ version: -1, cards: [], pickup: null });

  const latestSummary = view.history.at(-1) ?? null;
  const latestHandNo = latestSummary?.handNo ?? 0;
  const effectiveSeenHandNo = latestHandNo === 0 ? 0 : seenHandNo;

  const selectedCards = useMemo(
    () => (draft.version === view.version ? draft.cards : []),
    [draft, view.version],
  );
  const selectedPickup = draft.version === view.version ? draft.pickup : null;

  const sendIntent = async (intent: ActionIntent) => {
    setError(null);
    const err = await onIntent(intent);
    if (err) setError(err.message);
  };

  const n = view.players.length;
  const bottomSeat = view.viewerSeat ?? 0;
  const oppSeats = useMemo(
    () => Array.from({ length: n - 1 }, (_, i) => (bottomSeat + 1 + i) % n),
    [bottomSeat, n],
  );

  const myHand = useMemo(() => {
    if (view.viewerSeat === null) return [];
    const raw = view.players[view.viewerSeat]?.hand ?? [];
    return sortViewerHand(raw, sortMode);
  }, [view.viewerSeat, view.players, sortMode]);

  const isMyTurn =
    view.status === 'playing' && view.viewerSeat !== null && view.viewerSeat === view.currentSeat;

  const showSummary =
    view.status === 'playing' &&
    latestSummary !== null &&
    latestSummary.handNo > effectiveSeenHandNo;

  const needsPickupChoice =
    isMyTurn &&
    view.middle.length >= 2 &&
    selectedCards.length > 0 &&
    selectedCards.length < myHand.length;

  const effectivePickup: CardId | undefined = useMemo(() => {
    if (view.middle.length === 0 || selectedCards.length === myHand.length) return undefined;
    if (view.middle.length === 1) return view.middle[0]!;
    return selectedPickup ?? undefined;
  }, [view.middle, selectedCards.length, myHand.length, selectedPickup]);

  const validation = useMemo(
    () =>
      isMyTurn && selectedCards.length > 0
        ? validatePlay(myHand, view.middle, selectedCards, effectivePickup)
        : null,
    [isMyTurn, selectedCards, myHand, view.middle, effectivePickup],
  );

  const selectedSetValue = useMemo(
    () =>
      selectedCards.length > 0 && isUniformColorOrRank(selectedCards)
        ? setValue(selectedCards)
        : null,
    [selectedCards],
  );

  const toggleHandCard = (card: CardId) => {
    if (!isMyTurn) return;
    setError(null);
    setDraft((prev) => {
      const baseCards = prev.version === view.version ? prev.cards : [];
      const basePickup = prev.version === view.version ? prev.pickup : null;
      const exists = baseCards.includes(card);
      const nextCards = exists ? baseCards.filter((c) => c !== card) : [...baseCards, card];
      return { version: view.version, cards: nextCards, pickup: basePickup };
    });
  };

  const choosePickup = (card: CardId) => {
    if (!isMyTurn || view.middle.length < 2) return;
    setError(null);
    setDraft((prev) => {
      const baseCards = prev.version === view.version ? prev.cards : [];
      const basePickup = prev.version === view.version ? prev.pickup : null;
      return {
        version: view.version,
        cards: baseCards,
        pickup: basePickup === card ? null : card,
      };
    });
  };

  const clearSelection = () => {
    setError(null);
    setDraft({ version: view.version, cards: [], pickup: null });
  };

  const submitPlay = () => {
    if (!validation || !validation.ok) return;
    void sendIntent(
      effectivePickup
        ? { type: 'PLAY', cards: selectedCards, pickup: effectivePickup }
        : { type: 'PLAY', cards: selectedCards },
    );
  };

  const isOnline = (id: string) => (presence ? presence.get(id) !== false : true);
  const turnActive = view.status === 'playing';
  const clock = useTurnClock(turnDeadline, clockOffset, turnActive);
  const isSeatCurrent = (seat: number) => turnActive && seat === view.currentSeat;
  const clockFor = (seat: number) => (isSeatCurrent(seat) ? clock : null);

  const bottomPlayer = view.players[bottomSeat];
  const selectedSet = useMemo(() => new Set(selectedCards), [selectedCards]);
  const lastPlayName =
    view.lastPlaySeat !== null ? (view.players[view.lastPlaySeat]?.name ?? '') : '';

  const winnerNames = useMemo(() => {
    if (!view.result) return '';
    return view.result.standings
      .filter((s) => s.winner)
      .map((s) => view.players[s.seat]?.name ?? '')
      .join(' & ');
  }, [view.result, view.players]);

  return (
    <CardTableShell
      gameId="aramazd"
      version={view.version}
      isMyTurn={isMyTurn}
      turnAnnouncement={
        isMyTurn
          ? strings.table.yourTurn
          : strings.table.waitingTurn(view.players[view.currentSeat]?.name ?? '')
      }
      roundLabel={strings.table.handRoundLabel(view.handNo, view.roundNo)}
      hudExtra={
        <>
          <span className="rounded-full border border-brass/35 bg-felt-900/85 px-[0.75em] py-[0.35em] font-semibold text-brass backdrop-blur-xs max-[520px]:hidden">
            {strings.goalBadge[view.gameLength]}
          </span>
          {view.viewerSeat !== null && (
            <button
              type="button"
              onClick={() => setSortMode((m) => (m === 'rank' ? 'color' : 'rank'))}
              className="cursor-pointer rounded-full border border-parchment/20 bg-felt-900/85 px-[0.75em] py-[0.35em] font-semibold text-parchment/85 backdrop-blur-xs hover:border-brass hover:text-brass"
            >
              {sortMode === 'rank' ? strings.table.sortRank : strings.table.sortColor}
            </button>
          )}
        </>
      }
      statusChip={statusChip}
      scoreboard={<Scorepad view={view} />}
      error={error}
      compactRim={n >= 5}
      feltBgClass="bg-[radial-gradient(ellipse_at_center,#1b4d44_0%,#12352f_70%,#0b211d_100%)]"
      opponents={oppSeats.map((seat) => {
        const p = view.players[seat]!;
        return (
          <OpponentSeat
            key={p.id}
            player={p}
            isStarter={seat === view.handStarter}
            isRoundLeader={seat === view.lastPlaySeat}
            isCurrent={isSeatCurrent(seat)}
            clock={clockFor(seat)}
            online={isOnline(p.id)}
          />
        );
      })}
      arenaOverlay={
        bottomPlayer && view.viewerSeat !== null ? (
          <div
            style={{ fontSize: 'var(--ct-fs-bubble)' }}
            className="absolute right-4 bottom-2.5 z-20 flex items-center gap-[0.4em] sm:right-6"
          >
            <NamePlate
              name={bottomPlayer.name}
              online={isOnline(bottomPlayer.id)}
              isCurrent={isSeatCurrent(bottomSeat)}
              clock={clockFor(bottomSeat)}
              meta={
                <AramazdSeatMeta
                  score={bottomPlayer.score}
                  isStarter={bottomSeat === view.handStarter}
                  isRoundLeader={bottomSeat === view.lastPlaySeat}
                />
              }
            />
          </div>
        ) : undefined
      }
      hand={
        view.viewerSeat !== null && myHand.length > 0
          ? {
              cards: myHand,
              keyOf: (c) => c,
              overlapFactor: myHand.length >= 8 ? -0.37 : -0.28,
              degStep: myHand.length >= 8 ? 1.6 : 2.1,
              arcStep: myHand.length >= 8 ? 0.65 : 0.95,
              renderCard: (card) => (
                <PlayingCard
                  card={card}
                  selected={selectedSet.has(card)}
                  interactive={isMyTurn}
                  disabled={!isMyTurn}
                  ariaLabel={`Select ${cardAriaLabel(card)}`}
                  onClick={() => toggleHandCard(card)}
                />
              ),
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
            open={view.status === 'finished'}
            onClose={onExit}
            title={strings.table.matchOverTitle}
          >
            <div className="flex flex-col gap-3 text-sm">
              <p className="font-display text-xl text-brass">
                ☀ {winnerNames} {view.result && view.result.winners.length > 1 ? 'share' : 'claims'}{' '}
                the blessing of Aramazd!
              </p>
              <p className="text-xs text-parchment/70">Fewest total points wins.</p>
              <table className="w-full text-left tabular-nums">
                <thead className="text-xs text-parchment/60 uppercase">
                  <tr>
                    <th className="py-1">Rank</th>
                    <th className="py-1">Player</th>
                    <th className="py-1 text-right">Points</th>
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
      <div className="flex w-full max-w-full flex-col items-center justify-center gap-[clamp(0.35rem,1.1vmin,0.85rem)]">
        <section
          aria-label="Middle of the table"
          className="flex max-w-full flex-col items-center gap-[clamp(0.5rem,1.25vmin,0.85rem)]"
        >
          {view.middle.length === 0 ? (
            <>
              <span className="rounded-full border border-brass/35 bg-felt-950/80 px-3 py-0.5 text-[clamp(0.68rem,1.35vmin,0.9rem)] font-semibold text-brass">
                {view.canPlayMatchingHand
                  ? strings.table.matchingHandReady
                  : strings.table.emptyMiddle}
              </span>
              <div className="flex h-[var(--ct-center-h,6.6rem)] w-[var(--ct-center-w,4.65rem)] items-center justify-center rounded-xl border border-dashed border-parchment/25 text-xs text-parchment/45">
                Lead
              </div>
            </>
          ) : (
            <>
              <div className="relative z-30 flex flex-wrap items-center justify-center gap-2 rounded-full border border-parchment/15 bg-felt-950/90 px-3 py-0.5 text-[clamp(0.68rem,1.35vmin,0.92rem)] font-semibold text-parchment/85">
                <span data-testid="middle-value" className="font-extrabold text-brass tabular-nums">
                  {strings.table.middleValueLabel(view.middleValue, view.middle.length)}
                </span>
                {lastPlayName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{strings.table.playedBy(lastPlayName)}</span>
                  </>
                )}
                {isMyTurn && view.middle.length >= 2 && selectedCards.length < myHand.length && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-gem-emerald">{strings.table.tapPickupHint}</span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-[clamp(0.28rem,1vmin,0.75rem)]">
                {view.middle.map((card) => {
                  const canPick =
                    isMyTurn && view.middle.length >= 2 && selectedCards.length < myHand.length;
                  const isKept =
                    (view.middle.length === 1 &&
                      isMyTurn &&
                      selectedCards.length > 0 &&
                      selectedCards.length < myHand.length) ||
                    selectedPickup === card;
                  return (
                    <PlayingCard
                      key={card}
                      card={card}
                      size="middle"
                      pickupSelectable={canPick}
                      pickupSelected={isKept}
                      interactive={canPick}
                      ariaLabel={`Keep ${cardAriaLabel(card)} from middle`}
                      {...(canPick ? { onClick: () => choosePickup(card) } : {})}
                    />
                  );
                })}
              </div>
            </>
          )}
        </section>

        {isMyTurn && (
          <div
            role="group"
            aria-label="Turn actions"
            style={{ fontSize: 'var(--ct-fs-bubble)' }}
            className="flex flex-wrap items-center justify-center gap-[0.42em] rounded-full border border-brass/50 bg-felt-950/92 px-[0.8em] py-[0.34em] shadow-xl backdrop-blur-xs"
          >
            {view.canPlayMatchingHand && (
              <button
                type="button"
                onClick={() => void sendIntent({ type: 'PLAY', cards: myHand })}
                className="cursor-pointer rounded-full bg-gem-emerald px-[0.85em] py-[0.26em] font-extrabold text-felt-950 shadow hover:brightness-110"
              >
                {strings.table.playAllMatching}
              </button>
            )}

            <button
              type="button"
              disabled={!validation || !validation.ok}
              onClick={submitPlay}
              className="cursor-pointer rounded-full bg-brass px-[0.9em] py-[0.26em] font-extrabold text-felt-950 tabular-nums shadow transition-opacity hover:bg-[#d9b45c] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {selectedSetValue !== null
                ? `${strings.table.play} ${selectedSetValue}`
                : strings.table.play}
            </button>

            {(selectedCards.length > 0 || selectedPickup !== null) && (
              <button
                type="button"
                onClick={clearSelection}
                className="cursor-pointer rounded-full border border-parchment/25 px-[0.7em] py-[0.24em] font-semibold text-parchment/80 hover:border-parchment/50 hover:text-parchment"
              >
                {strings.table.clear}
              </button>
            )}

            {view.middle.length > 0 && (
              <button
                type="button"
                onClick={() => void sendIntent({ type: 'PASS' })}
                className="cursor-pointer rounded-full border border-brass/50 bg-felt-900 px-[0.85em] py-[0.24em] font-bold text-brass hover:bg-brass/15"
              >
                {strings.table.pass}
              </button>
            )}

            {validation && !validation.ok && (
              <span className="px-[0.35em] text-[0.82em] text-[#fde68a]">
                {needsPickupChoice && validation.error.code === 'PICKUP_REQUIRED'
                  ? strings.table.tapPickupHint
                  : validation.error.message}
              </span>
            )}
            {validation && validation.ok && selectedCards.length === myHand.length && (
              <span className="px-[0.35em] text-[0.82em] font-bold text-gem-emerald">
                {strings.table.emptiesHandHint}
              </span>
            )}
          </div>
        )}
      </div>
    </CardTableShell>
  );
}
