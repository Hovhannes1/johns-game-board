'use client';

import type { CSSProperties } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { FloatingChat } from '@/components/online/FloatingChat';
import { FloatingRules } from '@/components/platform/GameRules';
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
import { CardBackFan, PlayingCard, cardAriaLabel } from './PlayingCard';
import { Scorepad } from './Scorepad';

const ARENA_VARS = {
  '--ar-u': 'min(1dvh, 0.955vw)',
  '--ar-hand-w': 'max(2.85rem, calc(var(--ar-u) * 14.2))',
  '--ar-hand-h': 'calc(var(--ar-hand-w) * 1.42)',
  '--ar-mid-w': 'max(2.55rem, calc(var(--ar-u) * 12.2))',
  '--ar-mid-h': 'calc(var(--ar-mid-w) * 1.42)',
  '--ar-opp-w': 'max(1.8rem, calc(var(--ar-u) * 7.2))',
  '--ar-opp-h': 'calc(var(--ar-opp-w) * 1.42)',
  '--ar-mini-w': 'max(1.6rem, calc(var(--ar-u) * 3.2))',
  '--ar-mini-h': 'calc(var(--ar-mini-w) * 1.42)',
  '--ar-fs-bubble': 'clamp(0.74rem, calc(var(--ar-u) * 1.8), 1.4rem)',
  '--ar-fs-name': 'clamp(0.7rem, calc(var(--ar-u) * 1.62), 1.3rem)',
  '--ar-fs-panel': 'clamp(0.76rem, calc(var(--ar-u) * 1.8), 1.42rem)',
  '--ar-fs-score': 'clamp(0.74rem, calc(var(--ar-u) * 1.55), 1.3rem)',
} as CSSProperties;

type SortMode = 'rank' | 'color';

function sortViewerHand(hand: readonly CardId[], mode: SortMode): CardId[] {
  return [...hand].sort((a, b) => {
    const colorDiff = COLORS.indexOf(colorOf(a)) - COLORS.indexOf(colorOf(b));
    const rankDiff = rankOf(b) - rankOf(a);
    return mode === 'rank' ? rankDiff || colorDiff : colorDiff || rankDiff;
  });
}

type RimSlot = 'left' | 'top-left' | 'top' | 'top-right' | 'right';

const RIM_SLOTS_BY_OPP_COUNT: Record<number, readonly RimSlot[]> = {
  1: ['top'],
  2: ['top-left', 'top-right'],
  3: ['left', 'top', 'right'],
  4: ['left', 'top-left', 'top-right', 'right'],
  5: ['left', 'top-left', 'top', 'top-right', 'right'],
};

const RIM_SLOT_CLASS: Record<RimSlot, string> = {
  top: 'absolute -top-[calc(var(--ar-opp-h)*0.44)] left-1/2 -translate-x-1/2 z-20',
  'top-left': 'absolute -top-[calc(var(--ar-opp-h)*0.44)] left-[26%] -translate-x-1/2 z-20',
  'top-right': 'absolute -top-[calc(var(--ar-opp-h)*0.44)] left-[74%] -translate-x-1/2 z-20',
  left: 'absolute top-[46%] -left-[calc(var(--ar-opp-w)*0.55)] -translate-y-1/2 z-20',
  right: 'absolute top-[46%] -right-[calc(var(--ar-opp-w)*0.55)] -translate-y-1/2 z-20',
};

interface TurnClock {
  fraction: number;
  seconds: number;
}

function useTurnClock(
  deadline: number | null | undefined,
  clockOffset: number,
  active: boolean,
): TurnClock | null {
  const [now, setNow] = useState(() => Date.now());
  const [span, setSpan] = useState<{ deadline: number; total: number } | null>(null);
  const live = active && typeof deadline === 'number';

  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [live]);

  useEffect(() => {
    if (!live || typeof deadline !== 'number') return;
    const id = setTimeout(
      () =>
        setSpan((prev) =>
          prev?.deadline === deadline
            ? prev
            : { deadline, total: Math.max(1000, deadline - (Date.now() + clockOffset)) },
        ),
      0,
    );
    return () => clearTimeout(id);
  }, [live, deadline, clockOffset]);

  if (!live || typeof deadline !== 'number') return null;
  const remaining = Math.max(0, deadline - (now + clockOffset));
  const total = span?.deadline === deadline ? span.total : Math.max(remaining, 1000);
  return {
    fraction: Math.min(1, remaining / total),
    seconds: Math.ceil(remaining / 1000),
  };
}

function NamePlate({
  name,
  score,
  handCount,
  online,
  isStarter,
  isRoundLeader,
  isCurrent,
  clock,
}: {
  name: string;
  score: number;
  handCount?: number;
  online: boolean;
  isStarter: boolean;
  isRoundLeader: boolean;
  isCurrent: boolean;
  clock: TurnClock | null;
}) {
  const low = clock !== null && clock.seconds <= 10;
  const fraction = clock ? clock.fraction : 1;
  return (
    <div
      data-turn={isCurrent ? 'true' : undefined}
      style={{ fontSize: 'var(--ar-fs-name)' }}
      className={`relative flex items-center gap-[0.38em] overflow-hidden rounded-full border-2 px-[0.78em] py-[0.34em] leading-none shadow-lg backdrop-blur-xs ${
        isCurrent
          ? `blot-turn-glow ${low ? 'border-[#ef4444]' : 'border-brass'} bg-felt-950 text-parchment`
          : 'border-parchment/25 bg-felt-950/95 text-parchment'
      }`}
    >
      {isCurrent && (
        <span
          aria-hidden="true"
          data-testid="turn-bar"
          style={{
            transform: `scaleX(${fraction})`,
            transition: 'transform 260ms linear',
          }}
          className={`absolute inset-0 origin-left ${low ? 'bg-[#ef4444]/55' : 'bg-brass/55'}`}
        />
      )}
      <span
        aria-hidden="true"
        className={`relative size-[0.55em] shrink-0 rounded-full ${online ? 'bg-gem-emerald' : 'bg-[#f0a0a8]'}`}
      />
      <span className="relative max-w-[6.8em] truncate font-semibold [text-shadow:0_1px_2px_rgba(0,0,0,0.75)]">
        {name}
      </span>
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
      {clock && (
        <span
          className={`relative text-[0.82em] font-bold tabular-nums ${low ? 'text-[#fecaca]' : 'text-parchment'}`}
        >
          {clock.seconds}s
        </span>
      )}
    </div>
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
      style={{ fontSize: 'var(--ar-fs-bubble)' }}
      className="pointer-events-none relative flex flex-col items-center gap-[0.3em]"
    >
      {player.handCount > 0 && (
        <div className="-mb-[calc(var(--ar-opp-h)*0.32)]">
          <CardBackFan count={player.handCount} />
        </div>
      )}
      <div className="relative z-10 flex items-center">
        <NamePlate
          name={player.name}
          score={player.score}
          handCount={player.handCount}
          online={online}
          isStarter={isStarter}
          isRoundLeader={isRoundLeader}
          isCurrent={isCurrent}
          clock={clock}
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
  const [confirmExit, setConfirmExit] = useState(false);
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
  const rimSlots = RIM_SLOTS_BY_OPP_COUNT[oppSeats.length] ?? RIM_SLOTS_BY_OPP_COUNT[3]!;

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
  const cardOverlapFactor = myHand.length >= 8 ? -0.37 : -0.28;

  const winnerNames = useMemo(() => {
    if (!view.result) return '';
    return view.result.standings
      .filter((s) => s.winner)
      .map((s) => view.players[s.seat]?.name ?? '')
      .join(' & ');
  }, [view.result, view.players]);

  const arenaStyle = useMemo(
    () =>
      n >= 5
        ? ({
            ...ARENA_VARS,
            '--ar-mid-w': 'max(2.2rem, calc(var(--ar-u) * 10.6))',
            '--ar-opp-w': 'max(1.65rem, calc(var(--ar-u) * 6.5))',
          } as CSSProperties)
        : ARENA_VARS,
    [n],
  );

  const selectedSet = useMemo(() => new Set(selectedCards), [selectedCards]);
  const lastPlayName =
    view.lastPlaySeat !== null ? (view.players[view.lastPlaySeat]?.name ?? '') : '';

  return (
    <div
      data-version={view.version}
      data-my-turn={isMyTurn ? 'true' : 'false'}
      style={arenaStyle}
      className="relative flex h-dvh w-full flex-col justify-between overflow-clip bg-felt-950 select-none"
    >
      <span role="status" className="sr-only">
        {isMyTurn
          ? strings.table.yourTurn
          : strings.table.waitingTurn(view.players[view.currentSeat]?.name ?? '')}
      </span>

      {/* Top HUD */}
      <header className="pointer-events-none z-30 flex shrink-0 items-start justify-between gap-2 px-2.5 pt-2 landscape:absolute landscape:inset-x-3 landscape:top-2 landscape:px-0 landscape:pt-0">
        <div
          style={{ fontSize: 'var(--ar-fs-score)' }}
          className="pointer-events-auto flex flex-wrap items-center gap-[0.45em]"
        >
          <Button
            variant="ghost"
            className="border border-parchment/15 bg-felt-900/85 !px-[0.8em] !py-[0.35em] !text-[1em] backdrop-blur-xs"
            onClick={() => setConfirmExit(true)}
          >
            {exitCopy.confirm}
          </Button>
          <span className="rounded-full border border-parchment/15 bg-felt-900/85 px-[0.8em] py-[0.35em] font-semibold text-parchment/90 backdrop-blur-xs">
            {strings.table.handRoundLabel(view.handNo, view.roundNo)}
          </span>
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
          {statusChip && (
            <span className="inline-flex max-[760px]:landscape:hidden">{statusChip}</span>
          )}
        </div>

        <div className="pointer-events-auto">
          <Scorepad view={view} />
        </div>
      </header>

      {error && (
        <p
          role="alert"
          className="absolute top-14 left-1/2 z-40 -translate-x-1/2 rounded-lg border border-gem-ruby/60 bg-felt-950/95 px-3 py-1 text-xs text-parchment shadow-lg"
        >
          {error}
        </p>
      )}

      {/* Main Felt Arena */}
      <div className="relative mx-auto mt-[calc(var(--ar-opp-h)*0.55)] mb-[calc(var(--ar-hand-h)*0.52)] flex min-h-0 w-[min(93vw,calc(84dvh*2.1))] flex-1 items-center justify-center px-[calc(var(--ar-opp-w)*0.65)]">
        <div className="relative flex h-full w-full flex-col items-center justify-center rounded-[2.5rem] border-[7px] border-[#6b4423] bg-[radial-gradient(ellipse_at_center,#1b4d44_0%,#12352f_70%,#0b211d_100%)] px-4 py-5 shadow-[inset_0_0_64px_rgba(0,0,0,0.55),0_20px_50px_rgba(0,0,0,0.6)] ring-2 ring-brass/35 sm:rounded-[5rem] sm:border-[11px] lg:rounded-[6.5rem] lg:border-[14px]">
          {/* Opponent seats around the rim */}
          {oppSeats.map((seat, idx) => {
            const slot = rimSlots[idx]!;
            const p = view.players[seat]!;
            return (
              <div key={p.id} className={RIM_SLOT_CLASS[slot]}>
                <OpponentSeat
                  player={p}
                  isStarter={seat === view.handStarter}
                  isRoundLeader={seat === view.lastPlaySeat}
                  isCurrent={isSeatCurrent(seat)}
                  clock={clockFor(seat)}
                  online={isOnline(p.id)}
                />
              </div>
            );
          })}

          {/* Center Middle Set + Turn Controls */}
          <div className="z-20 flex w-full max-w-full flex-col items-center justify-center gap-[clamp(0.35rem,1.1vmin,0.85rem)] px-2">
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
                  <div className="flex h-[var(--ar-mid-h,6.6rem)] w-[var(--ar-mid-w,4.65rem)] items-center justify-center rounded-xl border border-dashed border-parchment/25 text-xs text-parchment/45">
                    Lead
                  </div>
                </>
              ) : (
                <>
                  <div className="relative z-30 flex flex-wrap items-center justify-center gap-2 rounded-full border border-parchment/15 bg-felt-950/90 px-3 py-0.5 text-[clamp(0.68rem,1.35vmin,0.92rem)] font-semibold text-parchment/85">
                    <span
                      data-testid="middle-value"
                      className="font-extrabold text-brass tabular-nums"
                    >
                      {strings.table.middleValueLabel(view.middleValue, view.middle.length)}
                    </span>
                    {lastPlayName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{strings.table.playedBy(lastPlayName)}</span>
                      </>
                    )}
                    {isMyTurn &&
                      view.middle.length >= 2 &&
                      selectedCards.length < myHand.length && (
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

            {/* Active Player Action Bar */}
            {isMyTurn && (
              <div
                role="group"
                aria-label="Turn actions"
                style={{ fontSize: 'var(--ar-fs-bubble)' }}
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

          {/* Viewer seat nameplate */}
          {bottomPlayer && view.viewerSeat !== null && (
            <div
              style={{ fontSize: 'var(--ar-fs-bubble)' }}
              className="absolute right-4 bottom-2.5 z-20 flex items-center gap-[0.4em] sm:right-6"
            >
              <NamePlate
                name={bottomPlayer.name}
                score={bottomPlayer.score}
                online={isOnline(bottomPlayer.id)}
                isStarter={bottomSeat === view.handStarter}
                isRoundLeader={bottomSeat === view.lastPlaySeat}
                isCurrent={isSeatCurrent(bottomSeat)}
                clock={clockFor(bottomSeat)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Hand anchored to viewport bottom with ~18% aesthetic bottom tuck */}
      {view.viewerSeat !== null && myHand.length > 0 && (
        <section
          aria-label="Your hand"
          className="pointer-events-none absolute bottom-[calc(var(--ar-hand-h)*-0.18)] left-1/2 z-30 flex max-w-full -translate-x-1/2 items-end justify-center pt-10"
        >
          <div className="pointer-events-auto flex items-end justify-center">
            {myHand.map((card, i) => {
              const isSelected = selectedSet.has(card);
              const offset = i - (myHand.length - 1) / 2;
              const deg = offset * (myHand.length >= 8 ? 1.6 : 2.1);
              const yPx = Math.round(offset * offset * (myHand.length >= 8 ? 0.65 : 0.95));
              return (
                <div
                  key={card}
                  style={{
                    transform: `translateY(${yPx}px) rotate(${deg}deg)`,
                    marginLeft: i > 0 ? `calc(var(--ar-hand-w) * ${cardOverlapFactor})` : undefined,
                  }}
                  className="transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:z-30"
                >
                  <PlayingCard
                    card={card}
                    selected={isSelected}
                    interactive={isMyTurn}
                    disabled={!isMyTurn}
                    ariaLabel={`Select ${cardAriaLabel(card)}`}
                    onClick={() => toggleHandCard(card)}
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}

      <FloatingRules gameId="aramazd" />
      <FloatingChat side={side} openLabel="Open chat" closeLabel="Close chat" />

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
            ☀ {winnerNames} {view.result && view.result.winners.length > 1 ? 'share' : 'claims'} the
            blessing of Aramazd!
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

      <Dialog open={confirmExit} onClose={() => setConfirmExit(false)} title={exitCopy.title}>
        <p className="text-sm text-parchment/85">{exitCopy.body}</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmExit(false)}>
            Cancel
          </Button>
          <Button onClick={onExit}>{exitCopy.confirm}</Button>
        </div>
      </Dialog>
    </div>
  );
}
